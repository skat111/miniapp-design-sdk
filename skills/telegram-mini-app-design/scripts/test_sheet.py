"""Exercise persistent and modal sheets in a self-contained offline viewport."""

import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    p = browser.new_page(
        viewport={"width": 390, "height": 766},
        is_mobile=True,
        has_touch=True,
        offline=True,
        color_scheme="light",
    )
    p.set_default_timeout(3700)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    # An offset viewport and insets exercise local rather than window geometry.
    p.set_content("""<!doctype html>
      <meta name=viewport content="width=device-width,initial-scale=1">
      <style>
        body { margin:0 }
        main { position:absolute; inset:18px 14px }
        #base { --sheet-top:22px; --sheet-bottom:8px }
        [data-sheet-under] { background:#134372 }
        #launch { position:absolute; left:45px; top:54px; width:95px; height:48px }
        [data-sheet-body] p { height:1300px; margin:0 }
      </style>
      <template>
        <div data-sheet-track>
          <div data-sheet-card>
            <button type=button data-sheet-grip></button>
            <div data-sheet-body><p>First line</p><button>Last action</button></div>
          </div>
        </div>
      </template>
      <main>
        <section id=base data-sheet>
          <div data-sheet-under><button id=launch>Choose</button></div>
        </section>
      </main>
      <dialog id=picker data-sheet aria-label="Choose a time"></dialog>""")
    p.add_style_tag(content=(ASSETS / "sheet.css").read_text("utf8"))
    p.add_script_tag(
        type="module",
        content=(ASSETS / "sheet.mjs").read_text("utf8")
        + """
        const stage=document.querySelector('#base'), picker=document.querySelector('#picker');
        for (const root of [stage, picker])
          root.append(document.querySelector('template').content.cloneNode(true));
        const events=[], checks=[], swipes=[], launch=document.querySelector('#launch');
        window.remount = () => bindSheet(stage)
        const base=bindSheet(stage,{
          onChange:s=>events.push(s),
          holdSwipes:()=>{swipes.push('hold'); return ()=>swipes.push('release')}
        });
        const modal=bindSheet(picker,{
          canDismiss:()=>{checks.push(window.allowed);return window.allowed}
        });
        launch.onclick=e=>modal.open('mid', e.currentTarget);
        document.addEventListener('pointerdown',e=>window.pid=e.pointerId,true);
        const box=el=>el.getBoundingClientRect();
        // Wait for both the public state and the actual snap location.
        function reached(root,controller,state) {
          if (controller.state!==state) return false;
          if (state==='closed') return !picker.open;
          const track=box(root.querySelector('[data-sheet-track]'));
          const card=box(root.querySelector('[data-sheet-card]'));
          const height=state==='low' ? 184 : track.height*(state==='mid' ? .52 : 1);
          return Math.abs(track.bottom-card.top-height)<2 &&
            !root.hasAttribute('data-sheet-drag');
        }
        Object.assign(window,{base,modal,events,checks,swipes,stage,picker,launch,reached,
          allowed:true,bodyEl:stage.querySelector('[data-sheet-body]'),
          track:stage.querySelector('[data-sheet-track]'),
          preference:matchMedia('(prefers-reduced-motion: reduce)')});
        """,
    )
    p.wait_for_function("!!window.modal")
    grip = p.locator("#base [data-sheet-grip]")

    def wait(state, dialog=False):
        target = "picker,modal" if dialog else "stage,base"
        p.wait_for_function(f"s=>reached({target},s)", arg=state)
        assert not errors, errors

    def pull(dy, dialog=False):
        handle = p.locator("#picker [data-sheet-grip]") if dialog else grip
        box = handle.bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + 15
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(x, y + dy, steps=6)
        # Release after a pause so the final stop depends on distance.
        p.wait_for_timeout(130)

    def launch_dialog():
        p.locator("#launch").press("Enter")
        wait("mid", True)
        assert p.evaluate("picker.open && picker.contains(document.activeElement)")

    def dismissed():
        wait("closed", True)
        p.wait_for_function("document.activeElement===launch")

    wait("low")
    assert p.evaluate("""!events.length && modal.state==='closed' &&
        getComputedStyle(track).scrollSnapType.includes('mandatory') &&
        getComputedStyle(bodyEl).overflowY!=='auto' && !base.back()""")
    assert grip.get_attribute("aria-label") and grip.bounding_box()["height"] >= 44

    # Compare pixels at the gap and inside the surface. The same side pixel
    # must be covered by opaque paper when fully expanded.
    def sample():
        image = Image.open(BytesIO(p.screenshot())).convert("RGB")
        return [image.getpixel((x, 675))[0] for x in (17, 150)]

    left, inside = sample()
    assert left < 75 and inside > 145, (left, inside)
    pull(-165)
    assert p.evaluate("""() => {
        const t=Number(getComputedStyle(stage).getPropertyValue('--sheet-open'));
        return t>.1 && t<.7 && getComputedStyle(bodyEl).overflowY!=='auto';
    }""")
    p.mouse.up()
    wait("mid")
    assert p.evaluate("events") == ["mid"], "Drag also triggered a grip click"
    p.set_viewport_size({"width": 345, "height": 650})
    wait("mid")
    pull(112)
    p.evaluate("""() => {
        const owner=[...document.querySelectorAll('*')].find(el=>el.hasPointerCapture(pid));
        (owner || stage.querySelector('[data-sheet-grip]')).dispatchEvent(
          new PointerEvent('pointercancel',{bubbles:true,pointerType:'mouse',pointerId:pid}));
    }""")
    p.mouse.up()
    wait("mid")
    assert p.evaluate("events") == ["mid"]
    p.set_viewport_size({"width": 390, "height": 766})
    wait("mid")
    grip.press("Enter")
    wait("full")
    p.wait_for_function("getComputedStyle(bodyEl).overflowY==='auto'")
    assert min(sample()) > 242
    if engine == "webkit":
        # Playwright's mobile WebKit driver has no mouse wheel.
        p.evaluate("bodyEl.scrollBy(0,192)")
    else:
        p.mouse.move(150, 286)
        p.mouse.wheel(0, 192)
    p.wait_for_function("bodyEl.scrollTop>40")
    wait("full")
    assert p.evaluate("base.back()")
    wait("mid")
    assert p.evaluate("bodyEl.scrollTop===0 && base.back()")
    wait("low")
    assert p.evaluate("events") == ["mid", "full", "mid", "low"]

    if engine == "chromium":
        touch = p.context.new_cdp_session(p)

        def swipe(y, dy, cancel=False):
            initial = p.evaluate("base.state")
            for step in range(13):
                touch.send(
                    "Input.dispatchTouchEvent",
                    {
                        "type": "touchMove" if step else "touchStart",
                        "touchPoints": [{"x": 160, "y": round(y + dy * step / 12)}],
                    },
                )
            # A paused finger must not commit the new stop before release.
            p.wait_for_timeout(225)
            assert p.evaluate("base.state") == initial
            touch.send(
                "Input.dispatchTouchEvent",
                {"type": "touchCancel" if cancel else "touchEnd", "touchPoints": []},
            )

        swipe(635, -188, cancel=True)
        wait("low")
        swipe(635, -200)
        wait("mid")
        swipe(440, -355)
        wait("full")
        swipe(465, -206)
        p.wait_for_function("bodyEl.scrollTop>90")
        wait("full")
        p.evaluate("bodyEl.scrollTop=0")
        swipe(270, 365)
        wait("mid")
        assert p.evaluate("swipes") == ["hold", "release"] * 5
        touch.detach()
        p.evaluate("base.back()")
        wait("low")

    # A tap above the collapsed sheet must reach the map button.
    p.touchscreen.tap(99, 91)
    wait("mid", True)
    p.evaluate("window.allowed=false")
    p.keyboard.press("Escape")
    p.wait_for_function("checks.includes(false)")
    wait("mid", True)
    p.evaluate("window.allowed=true")
    p.keyboard.press("Escape")
    dismissed()
    launch_dialog()
    assert p.evaluate("modal.back()")
    dismissed()
    launch_dialog()
    p.mouse.click(230, 120)
    dismissed()
    launch_dialog()
    pull(342, True)
    p.mouse.up()
    dismissed()

    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("preference.matches")
    p.evaluate("base.to('full')")
    p.evaluate(
        "() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"
    )
    assert p.evaluate("reached(stage,base,'full') && !document.getAnimations().length")
    grip.tap()
    wait("low")
    assert p.evaluate("swipes.slice(-2)") == ["hold", "release"]
    launch_dialog()
    p.locator("#picker [data-sheet-grip]").tap()
    dismissed()
    count = p.evaluate("events.length")
    p.evaluate("modal.destroy();base.destroy()")
    grip.click()
    assert p.evaluate(
        """n=>events.length===n && !picker.open &&
      !document.querySelector('[data-sheet-drag]') && !document.getAnimations().length""",
        count,
    )
    # Author-supplied markers survive disposal and replace the default midpoint.
    p.evaluate("""() => {
        track.insertAdjacentHTML('afterbegin',
          '<i data-sheet-stop="half" style="--at:55%"></i>' +
          '<i data-sheet-stop="more" style="--at:76%"></i>')
        window.extra = window.remount()
        extra.to('more')
    }""")
    p.wait_for_function("extra.state==='more'")
    assert p.evaluate("""() => {
        const area=track.getBoundingClientRect()
        const top=track.querySelector('[data-sheet-card]').getBoundingClientRect().top
        return Math.abs(area.bottom-top-area.height*.76)<2 && extra.back()
    }""")
    p.wait_for_function("extra.state==='half'")
    p.evaluate("extra.destroy()")
    assert p.locator("#base [data-sheet-stop]").count() == 2
    assert not errors, errors
    p.close()
    print(
        "PASS",
        engine,
        "sheet stops, glass, cancel, resize, scrolling, modal, Back, veto, focus and teardown",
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
