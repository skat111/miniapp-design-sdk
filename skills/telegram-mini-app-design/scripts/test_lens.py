"""Offline checks for glass switches and sliders. Requires Python Playwright."""

import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    p = browser.new_page(
        viewport={"width": 360, "height": 620},
        offline=True,
        is_mobile=True,
        has_touch=True,
    )
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(3000)
    p.set_content("""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
 <style>body{padding:42px 32px}label{display:flex;align-items:center;justify-content:space-between}</style>
 <form hidden><label><span id="label">Bold</span><span data-lens id="switch"><input type="checkbox" role="switch"></span></label>
 <span data-lens id="size"><input aria-label="Size" type="range" min="14" max="24" step="0.5" value="19"></span></form>""")
    p.add_style_tag(content=(ASSETS / "lens.css").read_text("utf8"))
    p.add_script_tag(
        type="module",
        content=(ASSETS / "lens.mjs").read_text("utf8")
        + """
   window.changes=[];
   document.addEventListener("change",e=>changes.push(e.target.type));
   window.mount=()=>window.lenses=Array.from(document.querySelectorAll("[data-lens]"),el=>new GlassControl(el));
   window.mount();
 """,
    )
    p.wait_for_function("!!window.lenses")
    p.evaluate("document.querySelector('form').hidden=false")
    sw = p.locator("#switch")
    size = p.locator("#size")
    check = p.get_by_role("switch", name="Bold")
    slider = p.get_by_role("slider", name="Size")

    def idle():
        p.wait_for_function("lenses.every(c=>!c.frameId)")

    def box(el):
        return el.locator("[data-lens-thumb]").bounding_box()

    def position(el):
        r = el.bounding_box()
        return r["x"] + r["width"] / 2, r["y"] + r["height"] / 2

    def hold(el):
        p.mouse.move(*position(el))
        p.mouse.down()
        idle()

    def commits():
        return p.evaluate("changes.slice()")

    p.wait_for_function("lenses.every(c=>c.width>0)")
    for root in (sw, size):
        assert abs(box(root)["width"] - 36) < 1
    hold(sw)
    assert box(sw)["width"] > 50 and box(sw)["height"] > 34
    assert (
        sw.locator("[data-lens-art]").evaluate(
            "el=>Number(el.style.getPropertyValue('--clear'))"
        )
        > 0.95
    )
    p.mouse.up()
    expect(check).to_be_checked()
    assert commits() == ["checkbox"]
    sw.tap()
    expect(check).not_to_be_checked()
    p.locator("#label").tap()
    expect(check).to_be_checked()
    assert commits() == ["checkbox"] * 3
    check.focus()
    p.keyboard.press("Space")
    expect(check).not_to_be_checked()
    idle()
    # A quick flick must follow the finger, even when the spring is still catching up.
    x, y = position(sw)
    p.mouse.move(x - 12, y)
    p.mouse.down()
    p.mouse.move(x + 12, y)
    p.mouse.up()
    expect(check).to_be_checked()
    idle()
    hold(sw)
    p.mouse.move(x - 24, y)
    p.keyboard.press("Escape")
    p.mouse.up()
    expect(check).to_be_checked()
    assert commits() == ["checkbox"] * 5
    idle()
    # Respect the native min, max and step while the visible track stretches.
    x, y = position(size)
    hold(size)
    assert box(size)["height"] > 34
    track = size.locator("[data-lens-track]")
    normal = track.bounding_box()
    p.mouse.move(358, y)
    idle()
    expect(slider).to_have_value("24")
    stretched = track.bounding_box()
    assert (
        0 < stretched["width"] - normal["width"] < 13
        and stretched["height"] < normal["height"]
    )
    p.keyboard.press("Escape")
    p.mouse.up()
    idle()
    expect(slider).to_have_value("19")
    assert "range" not in commits()
    assert abs(track.bounding_box()["width"] - normal["width"]) < 0.2
    hold(size)
    p.mouse.move(x + 70, y, steps=5)
    p.mouse.up()
    assert float(slider.input_value()) > 19 and commits().count("range") == 1
    slider.focus()
    p.keyboard.press("Home")
    p.keyboard.press("ArrowRight")
    expect(slider).to_have_value("14.5")
    p.keyboard.press("End")
    expect(slider).to_have_value("24")
    p.evaluate("document.querySelector('form').reset()")
    idle()
    expect(slider).to_have_value("19")
    expect(check).not_to_be_checked()
    assert abs(position(size)[0] - position(size.locator("[data-lens-thumb]"))[0]) < 1
    if engine == "chromium":
        touch = p.context.new_cdp_session(p)
        before = commits()
        for name, points in [
            ("Start", [{"x": x, "y": y}]),
            ("Move", [{"x": x - 65, "y": y}]),
            ("Cancel", []),
        ]:
            touch.send(
                "Input.dispatchTouchEvent",
                {"type": "touch" + name, "touchPoints": points},
            )
            if name == "Move":
                assert float(slider.input_value()) < 19
        expect(slider).to_have_value("19")
        assert before == commits()
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    sw.tap()
    expect(check).to_be_checked()
    assert p.evaluate("lenses.every(c=>!c.frameId)")
    check.evaluate("el=>el.disabled=true")
    p.touchscreen.tap(*position(sw))
    expect(check).to_be_checked()
    p.evaluate("lenses.forEach(c=>c.destroy())")
    expect(p.locator("[data-lens-art]")).to_have_count(0)
    expect(slider).to_be_visible()
    p.evaluate("mount()")
    expect(p.locator("[data-lens-art]")).to_have_count(2)
    # Magnetic targets are optional and must preserve real step and cancel semantics.
    p.evaluate("""()=>{
        lenses[1].destroy();
        const el=document.querySelector('#size');
        const input=el.querySelector('input');
        Object.assign(input,{min:0,max:100,step:1,value:20});
        el.dataset.lensStops="25 50 75";
        lenses[1]=new lenses[1].constructor(el);
    }""")
    before = commits().count("range")
    x, y = position(size)
    p.mouse.move(x + 5, y)
    p.mouse.down()
    expect(slider).to_have_value("50")
    p.mouse.move(x + 22, y)
    assert float(slider.input_value()) > 53
    p.mouse.move(x - 4, y)
    expect(slider).to_have_value("50")
    p.mouse.up()
    assert commits().count("range") == before + 1
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x + 65, y)
    expect(slider).to_have_value("75")
    p.keyboard.press("Escape")
    p.mouse.up()
    expect(slider).to_have_value("50")
    assert commits().count("range") == before + 1
    slider.focus()
    p.keyboard.press("ArrowRight")
    expect(slider).to_have_value("51")
    assert not errors, errors
    p.close()
    print(
        "PASS",
        engine,
        "switch, range, press, flick, tap, label, keys, cancel, magnetic stops, elastic limits, idle, reset and remount",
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
