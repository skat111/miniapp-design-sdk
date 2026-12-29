"""Offline regression cases for the design skill. Run with Python Playwright + Chromium."""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / "assets"
INSPECT = (HERE / "inspect.js").read_text("utf-8-sig")
HEAD = """<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">
<style>body{margin:0;color:#101012;background:white;font:16px system-ui}
button{min-width:48px;min-height:44px;color:inherit;background:inherit}
@media(prefers-color-scheme:dark){body{background:#101012;color:white}}</style>"""


def check(test, why):
    if not test:
        raise AssertionError(why)


def cli_test(folder):
    def invoke(*args, expected):
        p = subprocess.run(
            [sys.executable, str(HERE / "audit.py"), *map(str, args)],
            check=False,
            text=True,
            capture_output=True,
            encoding="utf-8",
            errors="replace",
        )
        check(p.returncode == expected, (p.stdout, p.stderr))
        return p.stdout + p.stderr

    def audit(name, source, flows, expected):
        file = folder / (name + ".html")
        file.write_text(source, "utf8")
        config = folder / (name + ".json")
        config.write_text(json.dumps(flows), "utf8")
        out = folder / name
        invoke(
            file,
            "--quick",
            "--timeout",
            "1400",
            "--flows",
            config,
            "--out",
            out,
            expected=expected,
        )
        return json.loads((out / "results.json").read_text("utf8"))

    dead = "<style>body{background:white;color:#bbb}</style><p>Price</p><button>Continue</button>"
    red = audit("red", HEAD + dead, {"dead": [{"tap": "button"}]}, 1)
    for row in red.values():
        codes = {v.partition(":")[0] for v in row["failures"]}
        check({"no-response", "low-contrast", "identical-themes"} <= codes, row)
    check(
        "Unresolved automated"
        in invoke("--score", folder / "red/review.json", expected=1),
        "red score",
    )
    broken_copy = audit(
        "separator",
        HEAD + "<p>Today &middot; 10</p>",
        {"start": []},
        1,
    )
    for row in broken_copy.values():
        check(row["failures"] == ["forbidden-middle-dot"], row)
    live = """<button onclick="document.querySelector('output').textContent='42'">Calculate</button><output>0</output>"""

    def calc(value):
        return [{"tap": "button"}, {"expect": {"selector": "output", "text": value}}]

    wrong = audit("wrong", HEAD + live, {"price": calc("43")}, 1)
    check(
        all(
            any(f.startswith("assertion-failed") for f in r["failures"])
            for r in wrong.values()
        ),
        wrong,
    )
    green = audit("green", HEAD + live, {"price": calc("42")}, 0)
    check(
        all(
            r["assertions"] == 1 and not r["errors"] and not r["failures"]
            for r in green.values()
        ),
        green,
    )
    review = folder / "green/review.json"
    data = json.loads(review.read_text("utf8"))
    data.update(visual="test", interaction="test", triage="test")
    for item in data.values():
        if isinstance(item, dict) and "max" in item:
            item.update(points=item["max"], evidence="test")
    review.write_text(json.dumps(data), "utf8")
    check("realClient" in invoke("--score", review, expected=1), "Telegram evidence")
    data["telegram"]["points"] = 4
    review.write_text(json.dumps(data), "utf8")
    check("99/100" in invoke("--score", review, expected=0), "score")
    data["run"] = "old"
    review.write_text(json.dumps(data), "utf8")
    check("matching run" in invoke("--score", review, expected=1), "stale score")


def visual_tests(page):
    def inspect(body):
        page.set_content(HEAD + body)
        return page.evaluate(INSPECT, None)

    copy = inspect(
        r"""<title>Test &#183; Demo</title>
        <style>.count::before{content:'\00b7'}</style>
        <p>One <b>two</b> &#xb7; three</p>
        <button aria-label="Time &middot; Place">Open</button>
        <span aria-hidden="true" class="count">10</span>
        <input aria-label="Search" placeholder="Search &#183; filter">
        <script>document.querySelector("p").title=String.fromCharCode(183)</script>"""
    )
    check(
        {hit["source"] for hit in copy["middleDots"]}
        == {"text", "document.title", "aria-label", "placeholder", "::before", "title"},
        copy,
    )
    clean = inspect("""<span>All notes</span> <span>10</span>
        <button aria-label="More">…</button><script>const example=String.fromCodePoint(183)</script>""")
    check(not clean["middleDots"], clean)
    dock = """<nav role="tablist" style="position:fixed;bottom:0">
        <button role="tab" aria-selected="true">Мои номера</button></nav>"""
    repeat = inspect("<header><h1>МОИ  номера</h1></header>" + dock)
    check(
        any(h["code"] == "duplicate-tab-heading" for h in repeat["designHints"]), repeat
    )
    detail = inspect("<main><h1>+888 0123 4567</h1></main>" + dock)
    check(not detail["designHints"], detail)
    flags = inspect("""<main><header><h1>Привет, Иван</h1></header>
    <div class=promo style="height:100px"><h2><svg width=18 height=18 class=crown aria-hidden=true></svg>Номер дня</h2><img alt="SIM карта"></div>
    <div class=price><svg height="12" width="12"></svg>0,12</div>
    <div class=sheet style="padding-top:18px"><div data-sheet-bar aria-hidden=true style="height:4px;width:36px"></div><button aria-label="Закрыть">×</button></div>
    <button style="position:fixed;bottom:5px">Continue</button>
    <nav style="position:fixed;inset:auto 0 0;height:68px;background:#888"></nav></main>""")
    codes = {item["code"] for item in flags["designHints"]}
    check(
        {
            "merchandising",
            "illustrated-promotion",
            "decorative-mark",
            "brand-source",
            "duplicate-close",
            "grip-inset",
            "greeting",
        }
        <= codes,
        codes,
    )
    check(flags["covered"], "obscured dock button")
    good = inspect("""<div class=sheet><button style="position:relative" aria-label="Закрыть"><i style="position:absolute;top:6px;left:5px;width:36px;height:4px" data-sheet-bar></i></button></div>
      <span class=price><svg data-brand="verified" width=14 height=14></svg> 12</span>""")
    check(not good["designHints"], good)
    bad = inspect("""<main class=tma-empty-area style="height:700px"><div class=tma-empty-group>
      <div class=tma-empty-sticker style="width:104px;height:104px"></div><h2>Пока пусто</h2></div></main>""")
    check(len(bad["emptyState"]["warnings"]) == 2, bad)
    css = (ASSETS / "empty-state.css").read_text("utf-8-sig")
    good = inspect(
        "<style>"
        + css
        + '</style><main class=tma-empty-area style="height:700px"><div class=tma-empty-group><div class=tma-empty-sticker></div><h2>Пока пусто</h2></div></main>'
    )
    check(not good["emptyState"]["warnings"], good)
    short = inspect(
        '<main class=tma-empty-area style="height:200px"><div class=tma-empty-group><div class=tma-empty-sticker hidden></div><h2>Пока пусто</h2></div></main>'
    )
    check(short["emptyState"].get("stickerHidden"), short)
    mixed = inspect("""<div style="position:relative"><i style="position:absolute;inset:0;background:#111;pointer-events:none"></i>
        <span style="position:relative;color:white">28</span></div>
        <p style="background:linear-gradient(white,black)">Gradient</p>
        <p style="opacity:.2">Faint</p>""")["contrast"]
    check(mixed["uncertain"] == 2 and len(mixed["failed"]) == 1, mixed)


def runtime_tests(page):
    page.set_content(
        HEAD
        + """<button id=press><span class=tma-face>OK</span></button>
        <div id=panel style="height:80px;overflow:auto"><div style="height:410px"></div></div>
        <section style="height:330px"><button id=grip>Close</button></section>"""
    )
    js = "\n".join(
        (ASSETS / file).read_text("utf-8-sig")
        for file in ("performance.mjs", "interaction.mjs")
    )
    # Load trusted bundled modules without adding a server or a bundler dependency.
    page.add_script_tag(
        type="module",
        content=js
        + """
      const assert=(test,why)=>{if(!test)throw Error(why)}
      globalThis.idleTest=async ()=>{
        const original=globalThis.requestAnimationFrame
        const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
        let requests=0
        globalThis.requestAnimationFrame=callback=>{requests++;return original(callback)}
        const watch=observePerformance(document.documentElement)
        try{
          await wait(50)
          assert(requests===0,'idle launch')
          watch.wake()
          await wait(800)
          const prev=requests
          await wait(180)
          assert(prev>0 && requests===prev,'idle stop')
        }finally{
          watch.destroy()
          globalThis.requestAnimationFrame=original
        }
      }
      globalThis.runChecks=()=>{
        let q=qualityMonitor(), feed=(dt,n)=>{for(let i=0;i<n;i++)q.frame(dt)}
        feed(40,24);feed(16,24);assert(q.value.level===0,'one spike')
        for(let i=1;i<=4;i++){feed(40,48);assert(q.value.level===i,'degrade '+i)}
        assert(!q.value.secondary && q.value.blurLayers===2 && q.value.sampleEvery===2 && q.value.renderScale<1,'degraded')
        feed(16,119);assert(q.value.level===4,'hysteresis')
        feed(16,361);assert(q.value.level===0,'restore')
        const canvas=document.createElement('canvas')
        assert(setBackingSize(canvas,100,50,quality(2),2)&&canvas.width===150&&canvas.height===75,'render resolution')
        assert(!setBackingSize(canvas,100,50,quality(2),2),'skip duplicate resize')
        const root=document.body, p=document.querySelector('#panel'),s=scrollPositions()
        p.scrollTop=117;s.save('a',p);s.restore('b',p);assert(p.scrollTop===0,'new view')
        s.restore('a',p);assert(p.scrollTop===117,'return')
        let count=0;const bridge={selectionChanged(){count++}}
        selectionFeedback(0,0,bridge,true);selectionFeedback(0,1,bridge,false)
        selectionFeedback(0,1,bridge,true);assert(count===1,'one haptic')
        const watch=observePerformance(root)
        assert(root.dataset.tmaQuality==='0','initial');watch.wake();watch.destroy()
        assert(!root.hasAttribute('data-tma-quality'),'cleanup')
        const button=document.querySelector('#press')
        const off=attachPress(button)
        globalThis.closes=0
        const grip=document.querySelector('#grip')
        const end=attachSheetDrag(grip,grip.parentElement,()=>{globalThis.closes++;return false})
        globalThis.dispose=()=>{off();end()}
      }
    """,
    )
    page.wait_for_function('typeof runChecks==="function"', timeout=3000)
    page.evaluate("idleTest()")
    page.evaluate("runChecks()")
    button = page.locator("#press")
    button.hover()
    page.mouse.down()
    page.wait_for_function(
        "document.querySelector('#press').style.getPropertyValue('--press-x')!==''",
        timeout=2000,
    )
    page.mouse.up()
    check(button.get_attribute("data-tma-press") is None, "release")
    grip = page.locator("#grip")
    rect = grip.bounding_box()
    for distance, expected in [(15, 0), (110, 1)]:
        grip.hover()
        page.mouse.down()
        page.mouse.move(rect["x"] + 8, rect["y"] + 22 + distance, steps=4)
        page.mouse.up()
        page.wait_for_timeout(225)
        check(page.evaluate("globalThis.closes") == expected, "swipe")
    # A short flick followed by a pause must settle back. A cancellation
    # after crossing the distance threshold must not commit, either.
    grip.hover()
    page.mouse.down()
    page.mouse.move(rect["x"] + 8, rect["y"] + 67)
    page.wait_for_timeout(145)
    page.mouse.up()
    page.wait_for_timeout(225)
    check(page.evaluate("globalThis.closes") == 1, "release after pause")
    grip.hover()
    page.mouse.down()
    page.mouse.move(rect["x"] + 8, rect["y"] + 150)
    page.evaluate(
        """() => document.querySelector('#grip').dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true}))"""
    )
    page.mouse.up()
    page.wait_for_timeout(225)
    check(page.evaluate("globalThis.closes") == 1, "pointer cancellation")
    page.emulate_media(reduced_motion="reduce")
    button.hover()
    page.mouse.down()
    check(button.get_attribute("data-tma-press") is None, "reduced press")
    page.mouse.up()
    page.evaluate("dispose()")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, offline=True)
        visual_tests(page)
        runtime_tests(page)
        browser.close()
    with tempfile.TemporaryDirectory() as name:
        cli_test(Path(name))
    print(
        "PASS layout, design prompts, glass, gestures, contrast, themes, action outcomes and evidence"
    )
