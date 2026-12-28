"""Capture local entry screens at phone widths with Python Playwright and Chromium."""
import argparse
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path, help="Local, self-contained HTML preview")
    parser.add_argument("--out", type=Path, required=True, help="Directory for PNG captures")
    args = parser.parse_args()
    if not args.html.is_file() or args.html.suffix.lower() not in {".htm", ".html"}:
        parser.error("Pass a local HTML file")
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        parser.error("Python Playwright is unavailable. Use the project's browser workflow.")
    args.out.mkdir(parents=True, exist_ok=True)
    failures = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for width, height in [(320, 568), (390, 844), (430, 932)]:
            for scheme in ("light", "dark"):
                name = f"{width}-{scheme}"
                page = browser.new_page(
                    viewport={"width": width, "height": height},
                    color_scheme=scheme, has_touch=True, offline=True,
                )
                page.on("pageerror", lambda e, n=name: failures.append(f"{n}: {e}"))
                page.goto(args.html.resolve().as_uri())
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(650)
                result = page.evaluate("""() => {
                    const root = document.documentElement;
                    const visible = [...document.querySelectorAll('button,input,select,a[href],[role=tab]')]
                        .map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
                    return {
                        overflow: Math.max(0, root.scrollWidth - innerWidth),
                        outside: visible.filter(r => r.left < -1 || r.right > innerWidth + 1).length,
                        font: getComputedStyle(document.querySelector('h1') || document.body).fontFamily,
                        background: getComputedStyle(document.querySelector('main') || document.body).backgroundColor
                    };
                }""")
                page.screenshot(path=args.out / f"{name}.png")
                print(name, result)
                if result["overflow"] or result["outside"]:
                    failures.append(f"{name}: inspect horizontal overflow and offscreen controls")
                page.close()
        browser.close()
    if failures:
        raise SystemExit("\n".join(failures))


if __name__ == "__main__":
    main()
