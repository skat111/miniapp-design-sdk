"""Offline checks for a button growing into a measured dialog."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    page = browser.new_page(
        viewport={"width": 390, "height": 844},
        is_mobile=True,
        has_touch=True,
        offline=True,
    )
    page.set_default_timeout(3400)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_content("""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{margin:0;display:grid;place-items:end center;height:100dvh}
    [data-grow]{margin-bottom:40px}#summary{height:148px}</style>
    <div data-grow><dialog aria-label="Review">
     <button type="button" data-grow-key>Continue</button>
     <div data-grow-window inert><div data-grow-content>
      <div id="summary">Order</div><input hidden id="field" aria-label="Label">
     </div><button type="button" data-grow-action>Confirm</button></div>
    </dialog></div>""")
    page.add_style_tag(content=(ASSETS / "grow.css").read_text("utf8"))
    page.add_script_tag(
        type="module",
        content=(ASSETS / "grow.mjs").read_text("utf8")
        + """
    const root=document.querySelector('[data-grow]');
    window.events=[];
    window.source=root.firstElementChild;
    window.grow=new Grow(root,{
      onAction(){events.push('action'); return new Promise(resolve=>window.complete=resolve)},
      onBack(){
        if (!document.querySelector('#field').value) return false;
        events.push('kept');
        return true;
      },
      onClose(done){events.push(done?'done':'cancel')}
    });
    """,
    )
    page.wait_for_function("!!window.grow")
    page.clock.install()
    page.clock.pause_at(page.evaluate("Date.now()+1400") / 1000)
    frame = page.clock.run_for
    key = page.locator("[data-grow-key]")
    action = page.locator("[data-grow-action]")
    surface = page.locator("dialog")

    def center(loc):
        r = loc.bounding_box()
        return r["x"] + r["width"] / 2, r["y"] + r["height"] / 2

    def settled():
        frame(1300)
        assert page.evaluate("!grow.frameId && grow.shell===source")

    def events():
        return page.evaluate("window.events")

    def aligned():
        assert max(abs(a - b) for a, b in zip(pt, center(action))) < 1

    pt = center(key)
    assert page.get_by_role("button", name="Continue").count() == 1
    page.mouse.move(*pt)
    page.mouse.down()
    frame(140)
    assert surface.bounding_box()["width"] > 148
    page.mouse.up()
    frame(32)
    assert page.evaluate(
        "([x,y])=>!document.elementFromPoint(x,y).closest('[data-grow-window]')", pt
    )
    frame(56)
    assert page.evaluate("grow.wide.x>grow.tall.x && grow.tall.x>0")
    assert page.evaluate(
        "source.open && document.querySelectorAll('dialog').length===1"
    )
    frame(210)
    page.mouse.click(*pt)
    assert events() == []
    # A press begun before the gate opens remains invalid on late release.
    page.mouse.down()
    frame(320)
    page.mouse.up()
    assert events() == []
    settled()
    aligned()
    r = surface.bounding_box()
    assert abs(r["width"] - 366) < 1 and abs(r["height"] - 222) < 1, r
    # Change the actual form and re-arm the guard without replacing the shell.
    page.evaluate("""()=>{document.querySelector('#summary').style.height='240px';
        const field=document.querySelector('#field');field.hidden=false;
        grow.update({label:'Save',focus:field});grow.commit()}""")
    assert events() == []
    settled()
    aligned()
    assert surface.bounding_box()["height"] > 320
    assert page.evaluate("document.activeElement.id==='field'")
    # Test the action itself on subsequent steps, after the opening mask is gone.
    page.evaluate("grow.update({label:'Next'})")
    frame(300)
    page.mouse.move(*pt)
    page.mouse.down()
    frame(300)
    page.mouse.up()
    assert events() == []

    page.set_viewport_size({"width": 320, "height": 274})
    page.evaluate("grow.measure()")
    settled()
    r = surface.bounding_box()
    assert (
        r["x"] >= 11
        and r["y"] >= 11
        and r["y"] + r["height"] <= 263
        and r["width"] <= 297
    ), r
    assert page.evaluate("grow.shell.hasAttribute('data-grow-short')")
    page.mouse.click(*center(action))
    page.mouse.click(*center(action))
    page.keyboard.press("Escape")
    assert events() == ["action"] and page.evaluate("grow.busy && grow.open")
    page.evaluate("complete(true)")
    settled()
    assert events() == ["action", "done"] and page.evaluate(
        "document.activeElement===grow.key && !source.open"
    )
    # Interrupt the opening before it settles, then verify reduced motion.
    page.keyboard.press("Enter")
    frame(90)
    page.keyboard.press("Escape")
    settled()
    assert events()[-1] == "cancel"
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("grow.show()")
    frame(16)
    assert page.evaluate("grow.open && grow.wide.x===1 && !grow.frameId")
    page.mouse.click(*center(action))
    assert events().count("action") == 1
    page.evaluate("grow.back()")
    assert page.evaluate("!source.open && !grow.frameId")
    # A backdrop tap must honor the same draft guard as Back and Escape.
    page.touchscreen.tap(*center(key))
    frame(550)
    field = page.locator("#field")
    field.fill("Unfinished")
    before = len(events())
    page.keyboard.press("Escape")
    page.wait_for_function("n => events.length > n", arg=before)
    assert events()[before:] == ["kept"] and page.evaluate("source.open"), events()
    page.evaluate("grow.back()")
    page.touchscreen.tap(6, 6)
    assert events()[before:] == ["kept"] * 3, events()
    assert page.evaluate("source.open")
    assert field.input_value() == "Unfinished"
    field.fill("")
    page.touchscreen.tap(6, 6)
    assert events()[before:] == ["kept"] * 3 + ["cancel"]
    assert page.evaluate("!source.open && document.activeElement===grow.key")
    page.evaluate("grow.destroy()")
    page.mouse.click(*center(key))
    assert not page.evaluate("source.open")
    assert not errors, errors
    page.close()
    print(
        "PASS",
        engine,
        "single surface, spring order, position, delay, resize, busy state, focus, draft guard on Escape, Back and backdrop, reduced motion",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    engine = parser.parse_args().engine
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        try:
            run(browser, engine)
        finally:
            browser.close()
