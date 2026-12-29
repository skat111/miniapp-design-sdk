"""Build the offline reader demo using only the standard library."""

import re
from base64 import b64encode
from pathlib import Path

base = Path(__file__).resolve().parent
assets = base.parents[1] / "skills" / "telegram-mini-app-design" / "assets"


def read(path):
    return path.read_text("utf-8-sig")


page = read(base / "template.html")
style, script = [], []
# Isolate module-local bindings so this demo works directly over file://.
for source, names in (
    ("telegram/bridge", "telegramUI"),
    ("performance", "observePerformance"),
    ("theme", "themeMotion"),
    ("lens", "GlassControl"),
    ("viewport", "scrollHeader,keyboardLayout"),
    ("navigation", "bindDock,bindEdgeBack"),
    ("detail", "bindDetail"),
    ("context", "ContextMenu"),
    ("feedback", "haptics,actionButton,undoToast,delayedSkeleton,animateIcon"),
):
    css = assets / (source + ".css")
    if css.exists():
        style.append(read(css))
    js = re.sub(
        r"(?m)^export (?=(?:function|class|const) )",
        "",
        read(assets / (source + ".mjs")),
    )
    js = re.sub(r"(?m)^export *\{[^}]*\};?", "", js)
    script.append(
        "const {" + names + "}=(()=>{\n" + js + "\nreturn {" + names + "};})();"
    )
style.append(read(base / "style.css"))
script.extend([read(base / "stories.js"), read(base / "app.js")])
icons = []
for kind, prefix in (("outline", ""), ("solid", "s")):
    svg = read(assets / "heroicons" / (kind + ".svg"))
    names = ["BookOpen", "Heart", "Cog6Tooth"]
    if not prefix:
        names += [
            "Sun",
            "Moon",
            "MagnifyingGlass",
            "ChevronLeft",
            "ChevronDown",
            "EllipsisHorizontal",
        ]
    for name in names:
        key = name + "Icon"
        part = re.search('<symbol id="' + key + '".*?</symbol>', svg).group()
        icons.append(part.replace('id="' + key + '"', 'id="' + prefix + key + '"'))
page = (
    page.replace("/*CSS*/", "\n".join(style))
    .replace("/*SCRIPT*/", "\n".join(script))
    .replace("<!--ICONS-->", "\n".join(icons))
)
page = page.replace(
    "FONT_DATA", b64encode((assets / "fonts/Onest.woff2").read_bytes()).decode()
)
notices = read(assets / "fonts/OFL.txt") + "\n" + read(assets / "heroicons/LICENSE")
page = page.replace("</body>", "<!--" + notices.replace("--", "—") + "-->\n</body>")
assert chr(183) not in page
Path("reader-demo.html").write_bytes(page.encode())
print("reader-demo.html", len(page.encode()), "bytes")
