"""Check the offline list-to-detail transition and interrupted returns."""

import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    page = browser.new_page(
        viewport={"width": 390, "height": 720},
        is_mobile=True,
        has_touch=True,
        offline=True,
    )
    page.set_default_timeout(3400)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    # An offset viewport catches accidental use of screen coordinates for insets.
    page.set_content("""<!doctype html>
      <meta name=viewport content="width=device-width,initial-scale=1">
      <style>
        main{position:absolute;inset:30px 26px;overflow:hidden}
        section,article{position:absolute;inset:0;overflow:auto}
        section{background:#aaa}article{background:white}
        section:after,article:after{display:block;content:'';height:1200px}
        button{position:absolute;inset-inline:16px;top:200px;height:76px;
               padding:0 12px;border:0;background:#eee;border-radius:18px}
        i{display:block;background:#e11;width:36px;height:48px}
        article i{width:108px;height:144px;margin:98px auto 16px}
        p{margin:8px 20px}
      </style>
      <main>
        <section><input value=draft><button><i></i></button></section>
        <article hidden><i></i><p data-detail-reveal>About this book</p></article>
      </main>""")
    page.add_style_tag(content=(ASSETS / "detail.css").read_text("utf8"))
    page.add_script_tag(
        type="module",
        content=(ASSETS / "detail.mjs").read_text("utf8")
        + """
        const row=document.querySelector("button");
        const list=document.querySelector("section");
        const panel=document.querySelector("article");
        const from=row.querySelector("i"), to=panel.querySelector("i");
        const backs=[];
        window.preference=matchMedia("(prefers-reduced-motion: reduce)");
        window.flat=matchMedia("(prefers-reduced-transparency: reduce), (forced-colors: active)");
        const transition=bindDetail(panel,{onBack(){backs.push(panel.hidden)}});
        list.scrollTop=180;
        function start(top=200, scrollTop=0) {
          row.style.top=top+'px';
          transition.open(row,{from,to,scrollTop});
        }
        Object.assign(window,{row,list,panel,from,to,backs,transition,start});
        """,
    )
    page.wait_for_function("!!window.transition")

    def settled(hidden, calls):
        page.wait_for_function(
            """hidden=>panel.hidden===hidden && !panel.hasAttribute('data-detail-moving')
            && !document.getAnimations().length""",
            arg=hidden,
        )
        assert page.evaluate("backs") == [True] * calls
        assert page.evaluate("""() => list.scrollTop===180 &&
            list.querySelector('input').value==='draft' &&
            [row,from,to,panel,panel.querySelector('p')].every(el=>
              !el.style.transform && !el.style.clipPath && !el.style.opacity &&
              !el.style.filter && !el.style.willChange && !el.style.visibility)""")
        assert not errors, errors

    def seek(progress):
        page.evaluate(
            """async t=>{
              transition.seek(t);
              await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            }""",
            progress,
        )

    for i, top in enumerate([200, 685]):
        page.evaluate("top=>start(top)", top)
        settled(False, i)
        source = page.locator("section i").bounding_box()
        target = page.locator("article i").bounding_box()
        seek(0.5)
        assert page.evaluate("""() => panel.hasAttribute('data-detail-moving') &&
          getComputedStyle(panel).clipPath.startsWith('inset(') &&
          (getComputedStyle(from).opacity<.01 || getComputedStyle(from).visibility==='hidden') &&
          (flat.matches || parseFloat(getComputedStyle(panel.querySelector('p')).filter.split('(')[1])>0) &&
          getComputedStyle(to).filter==='none'""")
        mid = page.locator("article i").bounding_box()
        caption = page.locator("article p").bounding_box()
        assert caption["y"] >= mid["y"] + mid["height"], "Text crossed the cover"
        for key in ("x", "y", "width", "height"):
            center = (source[key] + target[key]) / 2
            assert abs(mid[key] - center) < 3, (key, source, mid, target)

        # Only the traveling cover should be red. A second red copy, an
        # unclipped source or a clipped-off destination changes this box.
        image = Image.open(BytesIO(page.screenshot())).convert("RGB")
        # The panel must not paint an opaque full-screen rectangle.
        assert image.getpixel((195, 650 if i == 0 else 55))[0] < 190
        red, green, _ = image.split()
        box = (
            ImageChops.subtract(red, green)
            .point(lambda n: 255 if n > 90 else 0)
            .getbbox()
        )
        expected = [
            mid["x"],
            mid["y"],
            mid["x"] + mid["width"],
            mid["y"] + mid["height"],
        ]
        assert box and all(abs(x - y) < 3 for x, y in zip(expected, box)), (
            box,
            expected,
        )
        page.evaluate("transition.settle(false)")
        settled(False, i)
        seek(0.65)
        page.evaluate("transition.settle(true)")
        settled(True, i + 1)

    # Back while still opening must reverse once, even with repeated commands.
    assert page.evaluate("""()=>{start(); const moving=panel.hasAttribute('data-detail-moving');
        transition.close(); transition.close(); return moving}""")
    settled(True, 3)
    page.evaluate("start(685, 230)")
    page.set_viewport_size({"width": 360, "height": 640})
    settled(False, 3)
    assert page.evaluate("panel.scrollTop") == 230
    page.evaluate("row.remove();transition.close()")
    settled(True, 4)
    page.evaluate("list.append(row);document.body.dataset.tmaQuality='2';start()")
    settled(False, 4)
    seek(0.5)
    assert page.evaluate("getComputedStyle(panel.querySelector('p')).filter==='none'")
    page.evaluate("transition.close()")
    settled(True, 5)
    for count, quality in [(6, "4"), (7, "0")]:
        if quality == "0":
            page.emulate_media(reduced_motion="reduce")
            # WebKit updates existing media query lists on the next rendering step.
            page.wait_for_function("preference.matches")
        assert page.evaluate(
            """level=>{
          document.body.dataset.tmaQuality=level;
          start();
          const direct=!panel.hidden && !panel.hasAttribute('data-detail-moving');
          transition.close();
          return direct && panel.hidden && !document.getAnimations().length;
        }""",
            quality,
        )
        settled(True, count)
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_function("!preference.matches")
    # A full-width heading must track the actual text, even when its alignment
    # and font size differ from the compact row label.
    page.evaluate("""()=>{
        for(const node of [from,to]) {
          node.textContent='+888 0123';
          node.style.cssText='font:16px sans-serif;background:none;width:auto;height:auto';
        }
        from.style.textAlign='left';
        to.style.textAlign='center';
        to.style.fontSize='30px';
        window.ink=node=>{
          const r=document.createRange();
          r.selectNodeContents(node);
          const b=r.getBoundingClientRect();
          return [b.x+b.width/2,b.y+b.height/2];
        };
        start();
    }""")
    settled(False, 7)
    centers = page.evaluate("[ink(from),ink(to)]")
    seek(0.5)
    middle = page.evaluate("ink(to)")
    for a, b, observed in zip(*centers, middle):
        assert abs(observed - (a + b) / 2) < 3, (centers, middle)
    page.evaluate("transition.settle(true)")
    settled(True, 8)
    page.evaluate("start();transition.destroy()")
    assert page.evaluate(
        "backs.length===8 && !panel.hasAttribute('data-detail-moving') && !document.getAnimations().length"
    )
    assert not errors, errors
    page.close()
    print(
        "PASS",
        engine,
        "detail geometry, one cover, reversal, edge cancel, resize, removed source, motion settings and teardown",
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
