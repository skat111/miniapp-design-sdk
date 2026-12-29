"""Offline tests for dock gestures, state recovery and host-gated back navigation."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    p = browser.new_page(
        viewport={"width": 360, "height": 680},
        has_touch=True,
        is_mobile=True,
        offline=True,
    )
    p.set_default_timeout(3200)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_content("""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{margin:0}section{height:550px;overflow:auto}article{height:1550px}
    nav{position:fixed;bottom:15px;left:8px;right:8px}
    aside{position:fixed;inset:0;background:#eee}aside div{height:200px}</style>
    <main>
     <section role=tabpanel id=p1 aria-labelledby=a><input value=Hi><article></article></section>
     <section role=tabpanel id=p2 aria-labelledby=b hidden><input type=checkbox><article></article></section>
     <section role=tabpanel id=p3 aria-labelledby=c hidden></section>
     <nav role=tablist aria-label="Destinations"><i data-dock-lens aria-hidden=true></i>
      <button role=tab aria-controls=p1 aria-selected=true id=a>Browse</button>
      <button role=tab aria-controls=p2 id=b>Saved</button>
      <button role=tab aria-controls=p3 id=c>Activity</button>
     </nav>
    </main>
    <aside hidden data-edge-zone><div>Details</div><button>Close</button></aside>""")
    p.add_style_tag(content=(ASSETS / "navigation.css").read_text("utf8"))
    p.add_script_tag(
        type="module",
        content=(ASSETS / "navigation.mjs").read_text("utf8")
        + """
       window.calls=[];
       window.dock=bindDock(document.querySelector('nav'),{
         onChange:(next,prev)=>calls.push([next,prev]),
         onRepeat:index=>calls.push(index)
       });
       window.allowed=false;
       window.layer=document.querySelector('aside');
       window.edge=bindEdgeBack(layer,{under:document.querySelector("main"),
          enabled:()=>allowed,onBack(){calls.push('back');layer.hidden=true}});
       layer.querySelector('button').onclick=()=>edge.close()
    """,
    )
    p.wait_for_function("!!window.edge")

    def idle():
        p.wait_for_function(
            "!document.getAnimations().some(a=>a.playState==='running')"
        )

    def drag(x, y, end, dy=0):
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(end, y + dy, steps=6)
        p.wait_for_timeout(105)

    def cancel():
        p.evaluate(
            """()=>{document.querySelector('[data-pointer]').dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:window.pid}))}"""
        )
        p.mouse.up()
        idle()

    p.evaluate("""()=>document.addEventListener('pointerdown',e=>{
       window.pid=e.pointerId;
       document.querySelector('[data-pointer]')?.removeAttribute('data-pointer');
       e.target.dataset.pointer=''
    },true)""")
    p.locator("#p1 input").fill("0123")
    p.evaluate("p1.scrollTop=370")
    p.locator("#b").tap()
    p.locator("#p2 input").check()
    p.evaluate("p2.scrollTop=200")
    p.locator("#a").tap()
    assert p.evaluate(
        "dock.index===0 && p1.scrollTop===370 && p1.firstElementChild.value==='0123'"
    )
    p.locator("#a").tap()
    p.wait_for_function("p1.scrollTop===0")
    assert p.evaluate("calls") == [[1, 0], [0, 1], 0]
    idle()
    box = p.locator("#a").bounding_box()
    y = box["y"] + box["height"] / 2
    drag(64, y, 166)
    assert p.evaluate(
        "document.querySelector('[data-dock-lens]').getBoundingClientRect().left>85 && dock.index===0"
    )
    cancel()
    assert p.evaluate("dock.index===0 && calls.length===3")
    drag(64, y, 189)
    p.mouse.up()
    assert p.evaluate(
        "dock.index===1 && p2.scrollTop===200 && p2.firstElementChild.checked && calls.length===4"
    )
    p.locator("#b").press("ArrowRight")
    assert p.evaluate("dock.index===2 && document.activeElement===c")
    p.locator("#c").press("Home")
    assert p.evaluate("dock.index===0 && a.tabIndex===0 && c.tabIndex===-1")
    p.evaluate("layer.hidden=false")
    drag(9, 65, 215)
    p.mouse.up()
    assert p.evaluate("!layer.hidden && !layer.style.translate")
    p.evaluate("window.allowed=true")
    drag(9, 65, 215)
    assert p.evaluate(
        "layer.getBoundingClientRect().left>150 && document.querySelector('main').getBoundingClientRect().left<0"
    )
    cancel()
    assert p.evaluate(
        "!layer.hidden && !layer.style.translate && !document.querySelector('main').style.translate"
    )
    drag(9, 65, 50)
    p.mouse.up()
    idle()
    assert p.evaluate("!layer.hidden")
    drag(9, 65, 230)
    p.mouse.up()
    p.wait_for_function("layer.hidden")
    if engine == "chromium":
        touch = p.context.new_cdp_session(p)

        def swipe(x, y):
            for i in range(10):
                touch.send(
                    "Input.dispatchTouchEvent",
                    {
                        "type": "touchMove" if i else "touchStart",
                        "touchPoints": [{"x": x + 22 * i, "y": y}],
                    },
                )
            touch.send(
                "Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}
            )

        swipe(64, y)
        p.wait_for_function("dock.index===2")
        p.evaluate("layer.hidden=false")
        swipe(9, 65)
        p.wait_for_function("layer.hidden")
        idle()
    p.evaluate("layer.hidden=false")
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    p.wait_for_timeout(80)
    p.locator("aside button").press("Enter")
    assert p.evaluate(
        "expected=>layer.hidden && calls.filter(c=>c==='back').length===expected && !document.getAnimations().length",
        3 if engine == "chromium" else 2,
    )
    p.evaluate("edge.destroy();dock.destroy()")
    p.locator("#b").tap()
    assert p.evaluate("dock.index!==1 && !document.querySelector('[data-live-dock]')")
    assert not errors, errors
    if engine == "chromium":
        touch.detach()
    p.close()
    print(
        "PASS",
        engine,
        "dock, drag, cancellation, keyboard, memory, repeat tap, host guard, edge back, reduced motion and teardown",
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
