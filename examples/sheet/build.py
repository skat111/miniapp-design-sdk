"""Build the offline court map with bundled assets and no third-party packages."""

import re
from base64 import b64encode
from pathlib import Path

base = Path(__file__).resolve().parent
assets = base.parents[1] / "skills" / "telegram-mini-app-design" / "assets"


def read(path):
    return path.read_text("utf-8-sig")


css, modules = [], []
for source, name in (
    ("telegram/bridge", "telegramUI"),
    ("performance", "observePerformance"),
    ("theme", "themeMotion"),
    ("sheet", "bindSheet"),
):
    style = assets / (source + ".css")
    if style.exists():
        css.append(read(style))
    code = read(assets / (source + ".mjs"))
    code = re.sub(r"(?m)^export (?=(?:function|class|const) )", "", code)
    modules.append(f"const {name} = (()=>{{\n{code}\nreturn {name};}})();")

symbols = read(assets / "heroicons/outline.svg")
icons = []
for name in ("Moon", "Sun", "Check"):
    icons.append(re.search(f'<symbol id="{name}Icon".*?</symbol>', symbols).group())
page = (
    read(base / "template.html")
    .replace("/*SDK*/", read(assets / "telegram/telegram-web-app.js"))
    .replace("/*STYLE*/", "\n".join(css + [read(base / "style.css")]))
    .replace("/*SCRIPT*/", "\n".join(modules + [read(base / "app.js")]))
    .replace("<!--ICONS-->", "\n".join(icons))
    .replace("<!--MAP-->", read(base / "map.svg"))
    .replace(
        "FONT_DATA", b64encode((assets / "fonts/Onest.woff2").read_bytes()).decode()
    )
)
notices = read(assets / "fonts/OFL.txt") + "\n" + read(assets / "heroicons/LICENSE")
page = page.replace("</body>", "<!--" + notices.replace("--", "—") + "-->\n</body>")
assert chr(183) not in page
Path("sheet-demo.html").write_bytes(page.encode())
print("sheet-demo.html", len(page.encode()), "bytes")
