"""Exercise context hold, drag, scroll, keyboard, fallback and teardown offline."""

import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    p = browser.new_page(
        viewport={"width": 360, "height": 620},
        is_mobile=True,
        has_touch=True,
        offline=True,
    )
    p.set_default_timeout(2200)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_content("""<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
    <style>body{margin:0}main{height:620px;overflow:auto}article{display:flex;padding:16px;justify-content:space-between}button{height:48px}</style>
    <main><article data-context-row><button data-context-main>More about item</button>
    <button data-context-key aria-label="Actions">...</button></article><div style="height:1200px"></div></main>""")
    p.add_style_tag(content=(ASSETS / "context.css").read_text("utf8"))
    p.add_script_tag(
        type="module",
        content=(ASSETS / "context.mjs").read_text("utf8")
        + """
    window.log=[];
    const list=document.querySelector("main");
    list.querySelector('[data-context-main]').onclick=()=>log.push("primary");
    window.openStates=[];window.cm=new ContextMenu(list,{delay:300,onOpenChange:open=>openStates.push(open),items:[{id:'one',label:'Save'},{id:'two',label:'Share'},{id:'three',label:'Delete',confirm:true}],onSelect:id=>log.push(id)});
    """,
    )
    p.wait_for_function("!!window.cm")
    key = p.locator("[data-context-key]").first
    dialog = p.locator("dialog")
    save = p.get_by_role("button", name="Save")

    def log():
        return p.evaluate("log.slice()")

    def hold():
        p.mouse.move(60, 40)
        p.mouse.down()
        expect(dialog).to_be_visible()
        p.wait_for_timeout(225)

    def point(b):
        box = b.bounding_box()
        return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

    p.touchscreen.tap(60, 40)
    assert log() == ["primary"]
    key.tap()
    expect(save).to_be_focused()
    p.keyboard.press("ArrowDown")
    p.keyboard.press("Enter")
    assert log() == ["primary", "two"]
    expect(key).to_be_focused()
    p.keyboard.press("Shift+F10")
    expect(dialog).to_be_visible()
    p.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    p.mouse.move(60, 40)
    p.mouse.down()
    p.mouse.move(80, 100)
    p.wait_for_timeout(355)
    expect(dialog).to_have_count(0)
    p.mouse.up()
    hold()
    p.mouse.move(*point(save))
    expect(save).to_have_attribute("data-hot", "")
    p.mouse.up()
    expect(dialog).to_have_count(0)
    assert log() == ["primary", "two", "one"]
    hold()
    p.mouse.move(*point(p.get_by_role("button", name="Delete")))
    p.mouse.up()
    expect(dialog).to_be_visible()
    p.touchscreen.tap(325, 560)
    expect(dialog).to_have_count(0)
    assert log() == ["primary", "two", "one"]
    if engine == "chromium":
        session = p.context.new_cdp_session(p)

        def touch(kind, x=0, y=0):
            session.send(
                "Input.dispatchTouchEvent",
                {
                    "type": "touch" + kind,
                    "touchPoints": []
                    if kind in ["End", "Cancel"]
                    else [{"x": x, "y": y}],
                },
            )

        touch("Start", 60, 40)
        p.wait_for_timeout(550)
        touch("Move", *point(save))
        touch("End")
        expect(dialog).to_have_count(0)
        assert log() == ["primary", "two", "one", "one"], log()
        touch("Start", 60, 40)
        p.wait_for_timeout(550)
        touch("Cancel")
        expect(dialog).to_have_count(0)
        touch("Start", 60, 65)
        touch("Move", 60, 25)
        touch("End")
        p.wait_for_timeout(360)
        expect(dialog).to_have_count(0)
        assert p.evaluate("document.querySelector('main').scrollTop>0")
        p.evaluate("document.querySelector('main').scrollTop=0")
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("matchMedia('(prefers-reduced-motion:reduce)').matches")
    key.press("Enter")
    assert dialog.evaluate("d=>!d.getAnimations({subtree:true}).length")
    p.evaluate("cm.destroy()")
    expect(dialog).to_have_count(0)
    key.tap()
    expect(dialog).to_have_count(0)
    assert p.evaluate(
        "openStates.length > 0 && openStates.length % 2===0 && openStates.every((v,i)=>v===(i%2===0))"
    )
    assert not errors, errors
    p.close()
    print(
        "PASS",
        engine,
        "context hold, drag, release, cancellation, keyboard and reduced motion",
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
