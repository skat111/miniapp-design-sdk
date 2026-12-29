"""Capture local entry screens at phone widths with Python Playwright and Chromium."""

import argparse
import json
import sys
from hashlib import sha256
from pathlib import Path

SIZES = [(320, 568), (390, 844), (430, 932)]
SCHEMES = ("light", "dark")


def check_output(folder):
    """Check all six files before replacing any previous preview."""
    manifest = folder / ".preview-files.json"
    names = {f"{width}-{mode}.png" for width, _ in SIZES for mode in SCHEMES}

    def conflict(path):
        raise SystemExit(
            f"Refusing to overwrite {path}. Choose a fresh --out directory."
        )

    for path in [manifest, *(folder / name for name in names)]:
        if path.is_symlink() or (
            path.exists() and (not path.is_file() or path.stat().st_nlink != 1)
        ):
            conflict(path)
    previous = {}
    if manifest.exists():
        try:
            previous = json.loads(manifest.read_text("utf8"))
        except (ValueError, OSError):
            conflict(manifest)
        if not isinstance(previous, dict) or set(previous) != names:
            conflict(manifest)
    for name in names:
        path = folder / name
        if path.exists() and sha256(path.read_bytes()).hexdigest() != previous.get(
            name
        ):
            conflict(path)
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path, help="Local, self-contained HTML preview")
    parser.add_argument(
        "--out", type=Path, required=True, help="Directory for PNG captures"
    )
    args = parser.parse_args()
    if not args.html.is_file() or args.html.suffix.lower() not in {".htm", ".html"}:
        parser.error("Pass a local HTML file")
    try:
        from playwright.sync_api import Error as BrowserError
        from playwright.sync_api import sync_playwright
    except ImportError:
        parser.error(
            "Python Playwright is unavailable. Use the project's browser workflow."
        )
    args.out.mkdir(parents=True, exist_ok=True)
    manifest = check_output(args.out)
    hashes = {}
    failures = []
    with sync_playwright() as pw:
        try:
            browser = pw.chromium.launch()
        except BrowserError as exc:
            raise SystemExit(
                f"Cannot launch Chromium: {str(exc).splitlines()[0]}\n"
                "Check the installation with python -m playwright install chromium"
            ) from None
        for width, height in SIZES:
            for scheme in SCHEMES:
                name = f"{width}-{scheme}"
                page = browser.new_page(
                    viewport={"width": width, "height": height},
                    color_scheme=scheme,
                    is_mobile=True,
                    has_touch=True,
                    offline=True,
                )
                page.on("pageerror", lambda e, n=name: failures.append(f"{n}: {e}"))
                page.goto(args.html.resolve().as_uri())
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(650)
                result = page.evaluate("""() => {
                    const root = document.documentElement;
                    const layout = document.compatMode === 'BackCompat' ? document.body : root;
                    const width = layout.clientWidth || innerWidth;
                    const visible = [...document.querySelectorAll('button,input,select,a[href],[role=tab]')]
                        .map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
                    return {
                        overflow: Math.max(0, root.scrollWidth - width),
                        outside: visible.filter(r => r.left < -1 || r.right > width + 1).length,
                        font: getComputedStyle(document.querySelector('h1') || document.body).fontFamily,
                        background: getComputedStyle(document.querySelector('main') || document.body).backgroundColor
                    };
                }""")
                png = page.screenshot(path=args.out / f"{name}.png")
                hashes[f"{name}.png"] = sha256(png).hexdigest()
                print(name, result)
                if result["overflow"] or result["outside"]:
                    failures.append(
                        f"{name}: inspect horizontal overflow and offscreen controls"
                    )
                page.close()
        browser.close()
    manifest.write_text(json.dumps(hashes, indent=2), encoding="utf8")
    if failures:
        raise SystemExit("\n".join(failures))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    main()
