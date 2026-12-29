"""Exercise scroll direction and keyboard occlusion without a device SDK."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

assets = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    page = browser.new_page(
        viewport={"width": 390, "height": 800},
        is_mobile=True,
        has_touch=True,
        offline=True,
    )
    page.set_default_timeout(3000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_content("""<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
    <style>body{margin:0}main{height:100dvh;position:relative}section{position:absolute;inset:0;overflow:auto}
    header{position:absolute;top:0;width:100%;height:64px;z-index:2}input{font-size:16px}</style>
    <main><header data-tma-header><input type=search value="Белая ночь"></header>
    <section data-tma-key-panel><div style="height:2800px"></div></section><nav data-tma-hide-keyboard>Tabs</nav>
    <button data-tma-key-action>Done</button></main>""")
    page.add_style_tag(content=(assets / "viewport.css").read_text("utf8"))
    page.add_script_tag(
        type="module",
        content=(assets / "viewport.mjs").read_text("utf8")
        + """
    window.shell=document.querySelector('main')
    window.field=document.querySelector('input')
    window.list=document.querySelector('section')
    window.bar=document.querySelector('header')
    window.vv=Object.assign(new EventTarget(),{height:800,offsetTop:0,scale:1})
    window.resize=(height,top=0,scale=1)=>{
        Object.assign(vv,{height,offsetTop:top,scale})
        vv.dispatchEvent(new Event('resize'))
    }
    window.layout=keyboardLayout(shell,{viewport:vv})
    window.head=scrollHeader(list,bar)
    """,
    )
    page.wait_for_function("!!window.head")

    def tick(js):
        page.evaluate(js)
        page.evaluate(
            "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))"
        )

    tick("void 0")  # Let the initial viewport resize settle.
    tick("list.scrollTop=186")
    page.wait_for_function("bar.hasAttribute('data-tma-compact')")
    tick("list.scrollTop=181")
    assert page.evaluate("bar.hasAttribute('data-tma-compact')")
    tick("list.scrollTop=150")
    assert page.evaluate(
        "!bar.hasAttribute('data-tma-compact') && bar.hasAttribute('data-tma-scrolled')"
    )
    tick("resize(460)")
    assert not page.locator("button").is_visible()
    tick("resize(800)")
    tick("field.focus();field.setSelectionRange(2,4);list.scrollTop=220;resize(480,20)")
    assert page.locator("button").is_visible() and not page.locator("nav").is_visible()
    assert page.evaluate(
        "!bar.hasAttribute('data-tma-compact') && list.getBoundingClientRect().bottom===500"
    )
    assert page.evaluate(
        "field.selectionStart===2&&field.selectionEnd===4&&list.scrollTop===220"
    )
    tick("resize(460,0,1.5)")
    assert not page.locator("button").is_visible()
    tick("shell.style.height='460px';resize(460)")
    assert page.evaluate("list.getBoundingClientRect().bottom===460")
    tick("field.blur();shell.style.height='';resize(800);list.scrollTop=0")
    assert page.locator("nav").is_visible()
    assert page.evaluate(
        "!bar.hasAttribute('data-tma-scrolled') && field.value==='Белая ночь'"
    )
    page.emulate_media(reduced_motion="reduce")
    tick("list.scrollTop=220")
    assert page.evaluate("getComputedStyle(bar).transitionDuration==='0s'")
    tick("head.destroy();layout.destroy();field.focus();resize(450);list.scrollTop=350")
    assert page.locator("nav").is_visible() and not page.locator("button").is_visible()
    assert page.evaluate(
        "!bar.hasAttribute('data-tma-compact') && !shell.style.getPropertyValue('--tma-keyboard-bottom')"
    )
    assert not errors, errors
    page.close()
    print(
        "PASS",
        engine,
        "scroll direction, focus, layout and overlay keyboards, zoom, caret and cleanup",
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
