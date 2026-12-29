"""Offline button-to-panel interaction checks. Requires Python Playwright."""

import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def fixture():
    # Build small independent examples to catch regressions in public assets.
    return """<!doctype html><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{margin:0}main{position:relative;height:100dvh}
    main>[data-flow]{position:absolute}#more{top:12px;right:12px}#query{bottom:12px;right:12px}
    #size{bottom:12px;left:12px}input{width:90%}</style>
    <main data-flow-bounds>
    <div data-flow id="more"><button data-flow-key aria-label="More">…</button>
    <div data-flow-panel>
    <button id="first" data-flow-choice>First</button>
    <button id="second" data-flow-choice>Second</button>
    <button id="remove" data-flow-confirm>Remove</button>
    </div></div>
    <div data-flow id="query"><button data-flow-key>Find</button>
    <div data-flow-panel><input id="input" data-flow-focus aria-label="Find"></div></div>
    <div data-flow id="size"><button data-flow-key>Size</button>
    <div data-flow-panel><input data-flow-range type="range" min="0" max="100" value="50" aria-label="Size"></div></div>
    </main>"""


def center(locator):
    r = locator.bounding_box()
    return r["x"] + r["width"] / 2, r["y"] + r["height"] / 2


def run(browser, engine):
    page = browser.new_page(
        viewport={"width": 320, "height": 568},
        offline=True,
        is_mobile=True,
        has_touch=True,
    )
    page.set_default_timeout(2200)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_content(fixture())
    page.add_style_tag(content=(ASSETS / "flow.css").read_text("utf-8-sig"))
    page.add_script_tag(
        type="module",
        content=(ASSETS / "flow.mjs").read_text("utf-8-sig")
        + """
      window.choices=[]
      for(const b of document.querySelectorAll('#more [data-flow-panel] button'))
        b.onclick=()=>window.choices.push(b.id)
      window.instances=Array.from(document.querySelectorAll('[data-flow]'),node=>new Flow(node))
      window.closeActive=closeActiveFlow
    """,
    )
    page.wait_for_function("!!window.instances")
    key = page.locator("#more [data-flow-key]")
    panel = page.locator("#more [data-flow-panel]")

    def ready(name="more"):
        expect(page.locator("#" + name)).to_have_attribute("data-flow-state", "open")

    def closed():
        expect(page.locator("[data-flow-state]")).to_have_count(0)

    def events():
        return page.evaluate("window.choices")

    def activate():
        page.mouse.move(*center(key))
        page.mouse.down()
        ready()
        expect(key).to_have_attribute("aria-expanded", "true")

    # Tap should open without selecting a retargeted row.
    key.tap()
    ready()
    assert not events()
    page.locator("#second").tap()
    closed()
    assert events() == ["second"]
    # Select by sliding continuously from the trigger.
    activate()
    page.mouse.move(*center(page.locator("#first")), steps=8)
    expect(page.locator("#first")).to_have_attribute("data-flow-hot", "")
    page.mouse.up()
    closed()
    assert events() == ["second", "first"]
    # A destructive action always needs a deliberate second press.
    activate()
    page.mouse.move(*center(page.locator("#remove")), steps=6)
    page.mouse.up()
    ready()
    assert len(events()) == 2
    page.locator("#remove").tap()
    closed()
    assert events()[-1] == "remove" and len(events()) == 3
    # Keyboard, focus restoration and exclusivity.
    key.focus()
    page.keyboard.press("Enter")
    ready()
    expect(page.locator("#first")).to_be_focused()
    page.keyboard.press("ArrowDown")
    expect(page.locator("#second")).to_be_focused()
    page.keyboard.press("Escape")
    closed()
    expect(key).to_be_focused()
    key.tap()
    page.locator("#query [data-flow-key]").tap()
    ready("query")
    expect(page.locator("#input")).to_be_focused()
    expect(key).to_have_attribute("aria-expanded", "false")
    page.keyboard.type("55")
    expect(page.locator("#input")).to_have_value("55")
    assert page.evaluate("window.closeActive()")
    closed()
    assert not page.evaluate("window.closeActive()")
    # A continuous range commits once on release.
    slider = page.locator("[data-flow-range]")
    x, y = center(page.locator("#size [data-flow-key]"))
    page.mouse.move(x, y)
    page.mouse.down()
    ready("size")
    page.mouse.move(x + 55, y, steps=6)
    page.mouse.up()
    closed()
    assert int(slider.input_value()) > 50
    # Interrupt the return spring and verify settled geometry after rotation.
    page.evaluate("instances[0].turn(true)")
    page.wait_for_function(
        "document.querySelector('[data-flow-skin] i').style.clipPath.includes('path')"
    )
    page.evaluate("instances[0].turn(false);instances[0].turn(true)")
    ready()
    page.set_viewport_size({"width": 568, "height": 320})
    page.wait_for_function(
        """()=>{const r=document.querySelector('#more [data-flow-panel]').getBoundingClientRect();return Math.abs(r.right-(innerWidth-12))<2 && r.top>=0 && r.bottom<=innerHeight}"""
    )
    page.mouse.click(10, 260)
    closed()
    if engine == "chromium":
        touch = page.context.new_cdp_session(page)

        def send(kind, pt=None):
            touch.send(
                "Input.dispatchTouchEvent",
                {
                    "type": "touch" + kind,
                    "touchPoints": [] if pt is None else [{"x": pt[0], "y": pt[1]}],
                },
            )

        for end in ("Cancel", "End"):
            send("Start", center(key))
            ready()
            send("Move", center(page.locator("#second")))
            send(end)
            closed()
        assert events() == ["second", "first", "remove", "second"]
        before = slider.input_value()
        x, y = center(page.locator("#size [data-flow-key]"))
        send("Start", (x, y))
        ready("size")
        send("Move", (x - 40, y))
        send("Cancel")
        closed()
        assert slider.input_value() == before
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    key.tap()
    ready()
    assert page.evaluate(
        "document.querySelector('#more [data-flow-skin] i').style.clipPath===''"
    )
    page.evaluate("instances.forEach(i=>i.destroy())")
    expect(page.locator("[data-flow-skin]")).to_have_count(0)
    expect(panel).not_to_be_visible()
    assert not errors, errors
    page.close()
    print(
        "PASS",
        engine,
        "tap, drag, safeguards, range, focus, interruption, resize, reduced motion and teardown",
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
