"""Offline tests for merging controls, hit areas and native activation."""

import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def fixture():
    return """<!doctype html><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
    body{margin:0;background:white}
    button{padding:0}
    </style>
    <form><div data-drops style="gap:14px;padding:32px">
      <button id="save" type="submit" style="--drop-color:#34c759;width:70px;height:70px"><span>Да</span></button>
      <button id="skip" type="button" style="--drop-color:#0a84ff;width:70px;height:70px"><span>Нет</span></button>
    </div></form>
    <script>
    window.row = document.querySelector('[data-drops]');
    window.actions = [];
    row.addEventListener('pointerdown', e => window.pointer = e.pointerId, true);
    row.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (button) actions.push(button.id);
    });
    document.querySelector('form').onsubmit = e => {
      e.preventDefault();
      actions.push('submit');
    };
    // Measure outstanding callbacks without relying on private spring fields.
    const request = requestAnimationFrame.bind(window);
    const cancel = cancelAnimationFrame.bind(window);
    window.pending = new Set();
    window.requestAnimationFrame = fn => {
      const id = request(t => { pending.delete(id); fn(t); });
      pending.add(id);
      return id;
    };
    window.cancelAnimationFrame = id => { pending.delete(id); cancel(id); };
    </script>"""


def run(browser, engine):
    p = browser.new_page(
        viewport={"width": 390, "height": 520},
        device_scale_factor=1,
        has_touch=True,
        offline=True,
    )
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(3400)
    p.set_content(fixture())
    p.add_style_tag(content=(ASSETS / "drops.css").read_text("utf8"))
    p.add_script_tag(
        type="module",
        content=(ASSETS / "drops.mjs").read_text("utf8")
        + """
        window.mount = () => window.drops = bindDrops(row, {blur:8, sharpness:20});
        mount();
        """,
    )
    p.wait_for_function("!!window.drops")
    save = p.get_by_role("button", name="Да")
    skip = p.get_by_role("button", name="Нет")
    layer = p.locator("[data-drops-layer]")

    def idle():
        p.wait_for_function("pending.size === 0", polling=40)
        p.wait_for_timeout(70)
        assert p.evaluate("pending.size === 0"), "Frames restarted at rest"

    def center(button):
        r = button.bounding_box()
        return r["x"] + r["width"] / 2, r["y"] + r["height"] / 2

    def offset(button):
        return center(button.locator("span"))[0] - center(button)[0]

    def drag(button, distance):
        x, y = center(button)
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(x + distance, y, steps=3)

    def events(*expected):
        actual = p.evaluate("actions.splice(0)")
        assert actual == list(expected), actual

    def bridge(joined):
        # The white canvas must show through the gap only in the resting state.
        a, b = save.bounding_box(), skip.bounding_box()
        y = round(a["y"] + a["height"] / 2)
        start = round(a["x"] + a["width"])
        end = round(b["x"])
        assert end - start == 14, (a, b)
        with Image.open(BytesIO(p.screenshot())) as shot:
            band = [shot.getpixel((x, y)) for x in range(start, end)]
            if joined:
                assert max(pixel[0] for pixel in band) < 160, band
                # The bridge must blend green into blue, including in WebKit.
                assert band[0][1] > band[-1][1] + 10, band
                assert band[0][2] < band[-1][2] - 10, band
            else:
                assert min(band[len(band) // 2][:3]) > 232, band

    idle()
    bridge(False)
    assert layer.count() == 1
    bounds = save.bounding_box()
    x, y = center(save)
    p.mouse.move(x, y)
    p.mouse.down()
    idle()
    bridge(True)  # At rest under pressure the raw circles are still apart.
    p.mouse.move(x + 110, y, steps=3)
    idle()
    assert save.bounding_box() == bounds, "The hit target moved"
    assert 2 < offset(save) < 20 and abs(offset(skip)) < 0.5
    bridge(True)
    p.mouse.up()
    events()

    # Regrab before the return has finished, then reverse to the start.
    drag(save, 12)
    p.mouse.move(*center(save))
    p.mouse.up()
    events()
    idle()
    bridge(False)
    assert abs(offset(save)) < 0.5
    save.press("Space")
    events("save", "submit")
    skip.press("Enter")
    events("skip")
    save.tap()
    events("save", "submit")

    if engine == "chromium":
        touch = p.context.new_cdp_session(p)
        for event, points in [
            ("Start", [{"x": x, "y": y}]),
            ("Move", [{"x": x + 104, "y": y}]),
            ("Cancel", []),
        ]:
            touch.send(
                "Input.dispatchTouchEvent",
                {"type": "touch" + event, "touchPoints": points},
            )
            if event == "Move":
                p.wait_for_timeout(200)
                assert offset(save) > 1
                bridge(True)
        idle()
        assert abs(offset(save)) < 0.5
        events()
        # A vertical swipe starting on a control must still scroll the page.
        p.evaluate("document.body.style.minHeight = '1600px'")
        for event, points in [
            ("Start", [{"x": x, "y": y + 20}]),
            ("Move", [{"x": x, "y": y - 16}]),
            ("Move", [{"x": x, "y": y - 44}]),
            ("End", []),
        ]:
            touch.send(
                "Input.dispatchTouchEvent",
                {"type": "touch" + event, "touchPoints": points},
            )
        p.wait_for_function("window.scrollY > 0")
        idle()
        events()
        p.evaluate("document.body.style.minHeight = ''; window.scrollTo(0, 0)")
        p.wait_for_function("window.scrollY === 0")

    drag(skip, -100)
    p.wait_for_timeout(170)
    assert offset(skip) < -1
    skip.evaluate("""button => button.dispatchEvent(new PointerEvent(
        'pointercancel', {pointerId:window.pointer, pointerType:'mouse', bubbles:true}
    ))""")
    idle()
    assert abs(offset(skip)) < 0.5
    p.mouse.up()
    events()

    skip.evaluate("button => button.disabled = true")
    drag(skip, -96)
    p.wait_for_timeout(180)
    assert abs(offset(skip)) < 0.5
    p.mouse.up()
    events()
    skip.evaluate("button => button.disabled = false")
    p.set_viewport_size({"width": 320, "height": 568})
    p.evaluate("drops.configure({blur:8, sharpness:20}); drops.refresh()")
    idle()
    bridge(False)
    drag(save, 100)
    idle()
    bridge(True)
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    idle()
    assert abs(offset(save)) < 0.5
    p.mouse.up()
    events()
    save.tap()
    events("save", "submit")

    p.emulate_media(reduced_motion="no-preference")
    p.wait_for_function("!matchMedia('(prefers-reduced-motion: reduce)').matches")
    p.evaluate("document.documentElement.dataset.tmaQuality='4'; drops.refresh()")
    drag(save, 96)
    p.wait_for_timeout(150)
    assert abs(offset(save)) < 0.5
    p.mouse.up()
    events()
    p.evaluate("delete document.documentElement.dataset.tmaQuality; drops.refresh()")
    drag(save, 100)
    p.wait_for_timeout(180)
    assert offset(save) > 1
    p.evaluate("drops.destroy()")
    p.mouse.move(2, 2)
    p.mouse.up()
    idle()
    assert layer.count() == 0 and abs(offset(save)) < 0.5
    events()

    # A lingering suppression listener would swallow this native mouse click.
    drag(save, 12)
    p.mouse.move(*center(save))
    p.mouse.up()
    events("save", "submit")
    p.evaluate("mount()")
    idle()
    assert layer.count() == 1
    save.click()
    events("save", "submit")
    p.evaluate("drops.destroy()")
    assert not errors, errors
    p.close()
    print(
        "PASS",
        engine,
        "drops bridge, drag, regrab, cancel, activation, resize, motion, idle and teardown",
    )


def run_glass(browser, engine):
    p = browser.new_page(viewport={"width": 320, "height": 150}, offline=True)
    p.set_default_timeout(5000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_content(fixture())
    p.add_style_tag(content=(ASSETS / "drops.css").read_text("utf8"))
    p.add_script_tag(
        type="module",
        content=(ASSETS / "drops.mjs").read_text("utf8")
        + "\n"
        + (ASSETS / "drops-glass.mjs").read_text("utf8")
        + """
        row.innerHTML = '<div data-drop-fixed style="width:70px;height:70px"></div>'
          + '<button data-drop-blue type="button" style="width:70px;height:70px"></button>';
        const image = new Image(320,134);
        image.style.cssText = "position:absolute;object-fit:cover";
        image.src = 'data:image/svg+xml,' + encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="134">'
          + '<path fill="#112244" d="M0 0h180v134H0z"/>'
          + '<path fill="#dfccaa" d="M180 0h140v134H180z"/></svg>');
        row.before(image);
        await image.decode();
        window.mount = (mode, quality=0, photo=false) => {
          window.drops?.destroy();
          row.dataset.drops = mode;
          row.dataset.tmaQuality = quality;
          image.hidden = !photo;
          window.drops = bindDrops(row, {image:photo ? image : null, createGlass:createDropGlass});
          return row.dataset.dropsRenderer;
        };
        """,
    )
    p.wait_for_function("!!window.mount")
    assert p.evaluate("mount('glass')") == "svg"
    assert p.evaluate("mount('glass',3,true)") == "svg"
    has_gl = p.evaluate("!!document.createElement('canvas').getContext('webgl2')")

    def pixels():
        p.wait_for_function("pending.size === 0", polling=40)
        p.evaluate(
            "new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"
        )
        with Image.open(BytesIO(p.screenshot())) as shot:
            return [shot.getpixel((x, 67))[:3] for x in range(320)]

    if has_gl:
        # The two 70px controls span x=83..153 and x=167..237.
        for mode in ("glass", "story"):
            assert p.evaluate("m => mount(m,0,m === 'glass')", mode) == "glass"
            rest = pixels()
            assert rest[160] == rest[5], rest[160]
            if mode == "glass":
                # The right lens bends the light stripe at x=180 into its left rim.
                assert rest[5] == (17, 34, 68) and rest[172][0] > 140, rest[172]
            else:
                assert rest[5] == (255, 255, 255)
                assert rest[118] == (37, 37, 39) and rest[202] == (0, 136, 252)
            p.mouse.move(202, 67)
            p.mouse.down()
            p.mouse.move(92, 67, steps=3)
            held = pixels()
            assert held[5] == rest[5] and all(c != held[5] for c in held[153:167])
            if mode == "story":
                # The pulled key starts near x=150. Blue reaches into the fixed panel.
                assert held[130] == rest[130] and held[146][2] > 150, held[146]
            p.mouse.up()
            # A WebKit buffer resize once left the visible layer blank even
            # while readPixels() on the GPU still returned the expected colors.
            p.evaluate("row.style.boxSizing='border-box'; row.style.width='300px'")
            resized = pixels()
            assert resized[108] == rest[118], (mode, resized[108])
            assert resized[192] == rest[202], (mode, resized[192])
            p.evaluate("row.style.width = ''")
            p.evaluate("row.dataset.tmaQuality = '3'; drops.refresh()")
            assert p.evaluate("row.dataset.dropsRenderer") == "svg"
            assert p.locator("canvas:visible").count() == 0
    else:
        print("SKIP", engine, "WebGL 2 unavailable, skipping only GPU pixel checks")

    p.evaluate("""() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
            return type === 'webgl2' ? null : get.call(this, type, ...args);
        };
    }""")
    assert p.evaluate("mount('story')") == "svg"
    assert p.locator("[data-drops-layer]:visible").count() == 1
    p.evaluate("drops.destroy()")
    assert not errors, errors
    p.close()
    checks = "fallbacks, refraction and bleed" if has_gl else "fallbacks"
    print("PASS", engine, "glass and story", checks)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    engine = parser.parse_args().engine
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        try:
            run(browser, engine)
            run_glass(browser, engine)
        finally:
            browser.close()
