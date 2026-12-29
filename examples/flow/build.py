"""Build the standalone demonstration using the skill's local assets."""

import re
from base64 import b64encode
from pathlib import Path

base = Path(__file__).resolve().parent
assets = base.parents[1] / "skills" / "telegram-mini-app-design" / "assets"


def read(file):
    return file.read_text(encoding="utf-8-sig")


page = read(base / "template.html")
icons = read(assets / "heroicons/outline.svg")
wanted = set(re.findall(r"#(\w+Icon)", page + read(base / "demo.js")))
symbols = {
    name: re.search('<symbol id="' + name + '".*?</symbol>', icons).group()
    for name in sorted(wanted)
}
font = b64encode((assets / "fonts/Onest.woff2").read_bytes()).decode("ascii")
page = page.replace("/*FLOW*/", read(assets / "flow.css")).replace(
    "/*MODULE*/", read(assets / "flow.mjs")
)
page = page.replace("/*LENS_CSS*/", read(assets / "lens.css")).replace(
    "/*LENS_JS*/", read(assets / "lens.mjs")
)
page = page.replace("/*BRIDGE*/", read(assets / "telegram/bridge.mjs"))
page = page.replace("/*THEME_CSS*/", read(assets / "theme.css")).replace(
    "/*THEME_JS*/", read(assets / "theme.mjs")
)
page = page.replace("/*APP*/", read(base / "demo.js")).replace(
    "<!--SYMBOLS-->", "\n".join(symbols.values())
)
page = page.replace("FONT_DATA", font)
notices = read(assets / "fonts/OFL.txt") + "\n" + read(assets / "heroicons/LICENSE")
page = page.replace("</body>", "<!--" + notices.replace("--", "—") + "-->\n</body>")
Path("flow-demo.html").write_bytes(page.encode())
