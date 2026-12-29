"""Check a theme reveal, repeated taps and the triggerless fallback offline."""

import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    page = browser.new_page(
        viewport={"width": 390, "height": 700},
        has_touch=True,
        is_mobile=True,
        offline=True,
    )
    page.set_default_timeout(3400)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_content("""<!doctype html><meta name=viewport content="width=device-width, initial-scale=1">
      <style>html{background:white}html.dark{background:black}body{margin:0;height:1500px}main{overflow:auto;height:100dvh}section{height:1700px}
      button{position:fixed;right:10px;top:10px;width:50px;height:50px;touch-action:manipulation}</style>
      <main><section><input value="draft"></section></main><button aria-label="Theme"><svg width="20" height="20"><circle cx="10" cy="10" r="8"/></svg></button>""")
    page.add_style_tag(content=(ASSETS / "theme.css").read_text("utf8"))
    page.add_script_tag(
        type="module",
        content=(ASSETS / "theme.mjs").read_text("utf8")
        + """
      const root=document.documentElement;
      window.key=document.querySelector('button');
      window.palette=themeMotion(dark=>root.classList.toggle('dark',dark));
      key.onclick=()=>palette.toggle(key);
      document.querySelector('main').scrollTop=320;
    """,
    )
    page.wait_for_function(
        "!!window.palette && document.querySelector('main').scrollTop===320"
    )

    def settled(dark):
        page.wait_for_function(
            "val=>document.documentElement.classList.contains('dark')===val && !document.documentElement.hasAttribute('data-tma-theme-motion')",
            arg=dark,
        )
        assert page.evaluate("""()=>document.querySelector('main').scrollTop===320 && document.querySelector('input').value==='draft' &&
          !document.querySelector('[data-tma-theme-icon]') && !document.documentElement.style.getPropertyValue('--tma-size')""")

    settled(False)
    supported = page.evaluate("typeof document.startViewTransition === 'function'")
    if supported:
        for dark in (True, False):
            page.evaluate("""()=>{window.wave=null;
              function freeze(){
                window.wave=document.getAnimations().find(a=>a.animationName==='tma-iris');
                if(!wave)return requestAnimationFrame(freeze);
                wave.pause();wave.currentTime=125;
              }
              requestAnimationFrame(freeze);
            }""")
            page.touchscreen.tap(355, 35)
            page.wait_for_function("window.wave?.playState==='paused'")
            page.wait_for_timeout(65)
            frame = Image.open(BytesIO(page.screenshot())).convert("RGB")
            near, far = frame.getpixel((300, 100))[0], frame.getpixel((45, 640))[0]
            assert (near < 30 and far > 225) if dark else (near > 225 and far < 30), (
                dark,
                near,
                far,
            )
            page.evaluate("wave.play()")
            settled(dark)
        page.touchscreen.tap(355, 35)
        page.wait_for_function(
            "document.getAnimations().some(a=>a.animationName==='tma-iris' && a.currentTime>65)"
        )
        page.touchscreen.tap(355, 35)
        settled(False)
    page.evaluate("()=>{palette.toggle(key);palette.toggle(key)}")
    settled(False)
    assert (
        page.evaluate(
            """()=>{palette.set(true);return document.documentElement.dataset.tmaThemeMotion}"""
        )
        == "fade"
    )
    settled(True)
    page.evaluate("document.body.dataset.tmaQuality='3'")
    assert (
        page.evaluate(
            """()=>{key.click();return document.documentElement.dataset.tmaThemeMotion}"""
        )
        == "fade"
    )
    settled(False)
    page.evaluate("delete document.body.dataset.tmaQuality")
    page.evaluate("window.scrollTo(0,180)")
    page.wait_for_function("scrollY===180")
    assert (
        page.evaluate(
            "()=>{key.click();return document.documentElement.dataset.tmaThemeMotion}"
        )
        == "fade"
    )
    settled(True)
    page.evaluate("palette.set(false)")
    settled(False)
    page.evaluate("window.scrollTo(0,0)")
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_function(
        "scrollY===0 && matchMedia('(prefers-reduced-motion: reduce)').matches"
    )
    page.wait_for_timeout(80)
    assert page.evaluate(
        """()=>{key.click();return document.documentElement.classList.contains('dark') && !document.documentElement.dataset.tmaThemeMotion}"""
    )
    settled(True)
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_function("!matchMedia('(prefers-reduced-motion: reduce)').matches")
    page.wait_for_timeout(80)
    assert (
        page.evaluate(
            """()=>{document.startViewTransition=undefined;key.click();return document.documentElement.dataset.tmaThemeMotion}"""
        )
        == "fade"
    )
    settled(False)
    page.evaluate("()=>{palette.destroy();key.click()}")
    settled(False)
    assert not errors, errors
    page.close()
    print(
        "PASS",
        engine,
        "reveal and reversal" if supported else "no reveal support",
        "rapid clicks, scroll, draft, host, low quality, reduced motion and cleanup",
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
