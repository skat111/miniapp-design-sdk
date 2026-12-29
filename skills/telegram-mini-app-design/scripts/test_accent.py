"""Check scoped color roles and contrast on opaque surfaces offline."""

import argparse
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def luminance(color):
    assert re.fullmatch(r"#[a-f0-9]{6}", color)
    linear = []
    for i in (1, 3, 5):
        c = int(color[i : i + 2], 16) / 255
        linear.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return sum(c * w for c, w in zip(linear, (0.2126, 0.7152, 0.0722)))


def contrast(a, b):
    lo, hi = sorted((luminance(a), luminance(b)))
    return (hi + 0.05) / (lo + 0.05)


def run(browser, engine):
    page = browser.new_page(offline=True, viewport={"width": 320, "height": 568})
    page.set_default_timeout(3000)
    page.set_content("""<!doctype html>
        <style>body{color:#222}button{height:44px}</style>
        <main>
          <span data-accent-role=ink>Active</span>
          <mark data-accent-role=soft>42</mark>
          <button data-accent-role=fill>Save</button>
          <span>Neutral</span>
        </main>
        <span data-accent-role=ink>Outside</span>""")
    page.add_style_tag(content=(ASSETS / "accent.css").read_text("utf8"))
    page.add_script_tag(
        type="module",
        content=(ASSETS / "accent.mjs").read_text("utf8")
        + "\nwindow.colors = {accentPalette, applyAccent}",
    )
    page.wait_for_function("!!window.colors")
    values = page.evaluate("""() => {
        const results = [];
        for (const dark of [true, false]) {
          for (const canvas of [undefined, '#f6f7fa', '#777777', '#757575', '#00796b']) {
            for (const seed of ['#FFFFFF','#000000','#ffef00','#ff2300','#46ff96',
              '#2158df','#8db6ff','#271125','#888888','#cacaca','#2e006a']) {
              const c=colors.accentPalette(seed, {dark, canvas});
              results.push([canvas ?? (dark ? '#09090b' : '#ffffff'), c]);
            }
          }
        }
        return results;
    }""")
    for bg, c in values:
        assert contrast(bg, c["ink"]) >= 4.5, (bg, c)
        assert contrast(c["soft"], c["ink"]) >= 4.5, (bg, c)
        assert contrast(c["fill"], c["onFill"]) >= 4.5, (bg, c)
        assert contrast(bg, c["fill"]) >= 3, (bg, c)

    for dark, seed in [(False, "#2158df"), (True, "#8db6ff")]:
        result = page.evaluate(
            """([dark,seed]) => {
          const scope=document.querySelector('main');
          const palette=colors.applyAccent(scope,seed,{dark});
          const styles=[...document.querySelectorAll('span,mark,button')].map(getComputed);
          function getComputed(el){
            const s=getComputedStyle(el);
            return [s.color,s.backgroundColor]
          }
          return [palette, styles];
        }""",
            [dark, seed],
        )
        palette, (ink, soft, fill, neutral, outside) = result
        assert palette["fill"] == seed

        def rgb(key, palette=palette):
            r, g, b = bytes.fromhex(palette[key][1:])
            return f"rgb({r}, {g}, {b})"

        assert ink[0] == soft[0] == rgb("ink")
        assert soft[1] == rgb("soft")
        assert fill == [rgb("onFill"), rgb("fill")]
        assert neutral[0] == outside[0] == "rgb(34, 34, 34)"

    assert page.evaluate("""() => {
        const el=document.querySelector('main'), before=el.style.cssText;
        for(const seed of ['#123','#12345678','red','url(x)',null,32]){
          try{colors.applyAccent(el,seed);return false}
          catch(e){if(!(e instanceof TypeError))return false}
        }
        return el.style.cssText===before;
    }""")
    if engine == "chromium":
        page.emulate_media(forced_colors="active")
        assert page.evaluate("""() => {
            const c=getComputedStyle(document.querySelector('button'));
            return matchMedia('(forced-colors: active)').matches &&
              c.color !== c.backgroundColor && c.forcedColorAdjust === 'auto'
        }""")
    page.close()
    print(
        "PASS", engine, len(values), "accent palettes, scoped roles and invalid seeds"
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
