"""Verify the installed skill offline. Run from any working directory."""

import argparse
import importlib.util
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
NAME = "telegram-mini-app-design"
TESTS = (
    "accent",
    "checklist",
    "context",
    "detail",
    "drops",
    "feedback",
    "flow",
    "grow",
    "lens",
    "match",
    "navigation",
    "sheet",
    "theme",
    "viewport",
    "web",
)


def validate():
    problems = []

    def check(ok, label):
        if not ok:
            problems.append(label)

    text = (ROOT / "SKILL.md").read_text("utf8")
    fields = text.split("---\n", 2)
    if len(fields) != 3 or fields[0]:
        raise ValueError("Invalid SKILL.md front matter")
    meta = dict(line.split(": ", 1) for line in fields[1].splitlines() if ": " in line)
    check(meta.get("name") == NAME, "Unexpected skill name")
    check(0 < len(meta.get("description", "")) <= 1024, "Missing or long description")
    ui = (ROOT / "agents/openai.yaml").read_text("utf8")
    check(
        any(
            "default_prompt:" in line and "$" + NAME in line for line in ui.splitlines()
        ),
        "Skill invocation missing in default prompt",
    )

    # Check case as well as existence, including on case-insensitive filesystems.
    files = {p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*") if p.is_file()}
    for guide in ("mini-app", "website"):
        check(f"](references/{guide}.md)" in text, "Missing mode entry " + guide)
    for key in (
        "scripts/website.py",
        "scripts/inspect_site.js",
        "scripts/test_website.py",
        "references/website-checks.md",
    ):
        check(key in files, "Missing website file " + key)
    for test in TESTS:
        for key in (
            f"scripts/test_{test}.py",
            f"assets/{test}.mjs",
            f"assets/{test}.css",
            f"references/{test}.md",
        ):
            check(key in files, "Missing component file " + key)
    # Check that all relative imports still resolve after copying the React kit.
    kit = "assets/liquid-glass/"
    for key in files:
        if not (key.startswith(kit) and key.endswith((".ts", ".tsx"))):
            continue
        for rel in re.findall(
            r"""(?:from\s+|import\s*\()\s*['"](\.{1,2}/[^'"]+)['"]""",
            (ROOT / key).read_text("utf8"),
        ):
            stem = ((ROOT / key).parent / rel).resolve().relative_to(ROOT).as_posix()
            check(
                any(
                    stem + ext in files
                    for ext in (".ts", ".tsx", "/index.ts", "/index.tsx")
                ),
                key + " missing import " + rel,
            )
    docs = {
        "SKILL.md": text,
        **{
            k: (ROOT / k).read_text("utf8")
            for k in files
            if k.startswith("references/") and k.endswith(".md")
        },
    }
    modules = {
        Path(k).name: (ROOT / k).read_text("utf8") for k in files if k.endswith(".mjs")
    }
    links = imports = 0
    for name, body in docs.items():
        check(chr(183) not in body, name + " contains a middle dot")
        for link in re.findall(r"\]\(([^)]+)\)", body):
            if link.startswith(("https://", "http://")):
                continue
            path, _, section = unquote(link).partition("#")
            file = ((ROOT / name).parent / path).resolve() if path else ROOT / name
            if not file.is_relative_to(ROOT):
                problems.append(name + " points outside the skill")
                continue
            key = file.relative_to(ROOT).as_posix()
            check(key in files, name + " missing local target " + key)
            if section and key in docs:
                titles = re.findall(r"^#+ (.+)$", docs[key], re.MULTILINE)
                anchors = {
                    re.sub(r"[^\w -]", "", title.lower()).replace(" ", "-")
                    for title in titles
                }
                check(section in anchors, name + " missing heading " + link)
            links += 1
        for items, module in re.findall(
            r"""import\s*\{([^}]+)\}\s*from\s*['"]\./([^'"]+\.mjs)['"]""", body
        ):
            source = modules.get(module, "")
            for part in items.split(","):
                symbol = part.strip().split(" as ")[0]
                if not symbol:
                    continue
                check(
                    re.search(
                        r"(?m)^export\s+(?:async\s+)?(?:function|class|const)\s+"
                        + re.escape(symbol)
                        + r"\b",
                        source,
                    ),
                    name + " missing export " + module + " " + symbol,
                )
                imports += 1
    for key in sorted(files):
        if key.startswith("scripts/") and key.endswith(".py"):
            compile((ROOT / key).read_bytes(), key, "exec")
    icons = []
    for kind in ("outline", "solid"):
        tree = ET.parse(ROOT / ("assets/heroicons/" + kind + ".svg"))
        ids = [el.get("id") for el in tree.iter("{http://www.w3.org/2000/svg}symbol")]
        check(len(ids) == len(set(ids)) and "HomeIcon" in ids, kind + " sprite")
        icons.append(set(ids))
    check(icons[0] == icons[1], "Mismatched outline and solid symbols")
    for font in ["GolosText", "Onest", "Manrope"]:
        check(
            (ROOT / ("assets/fonts/" + font + ".woff2"))
            .read_bytes()
            .startswith(b"wOF2"),
            font + " font",
        )
    check(
        "window.Telegram.WebApp = WebApp"
        in (ROOT / "assets/telegram/telegram-web-app.js").read_text("utf8"),
        "Missing WebApp SDK",
    )
    if problems:
        raise ValueError("\n".join(sorted(problems)))
    print(
        f"PASS {NAME} metadata, {links} local links, {imports} imported symbols, {len(icons[0])} icon pairs, fonts, SDK and Python syntax",
        flush=True,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--browser",
        choices=("chromium", "webkit"),
        help="Also run the offline browser checks. Chromium includes selftest.py.",
    )
    args = parser.parse_args()
    try:
        validate()
    except (OSError, ValueError, SyntaxError, ET.ParseError) as exc:
        raise SystemExit(f"Skill check failed. {exc}") from exc
    if not args.browser:
        return
    if importlib.util.find_spec("PIL") is None:
        raise SystemExit("Install Pillow with python -m pip install pillow")
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        raise SystemExit(
            "Install Playwright with python -m pip install playwright pillow"
        ) from None
    with sync_playwright() as pw:
        engine = getattr(pw, args.browser)
        if not Path(engine.executable_path).is_file():
            raise SystemExit(f"Run python -m playwright install {args.browser}")
    for test in (*TESTS, "website"):
        path = ROOT / "scripts" / f"test_{test}.py"
        result = subprocess.run(
            [sys.executable, "-B", str(path), "--engine", args.browser], check=False
        )
        if result.returncode:
            raise SystemExit(f"{path.name} failed in {args.browser}")
    if args.browser == "chromium":
        raise SystemExit(
            subprocess.call([sys.executable, "-B", str(ROOT / "scripts/selftest.py")])
        )


if __name__ == "__main__":
    main()
