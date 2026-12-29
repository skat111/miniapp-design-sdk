"""Build the offline button-to-dialog example from the public skill."""

import re
from base64 import b64encode
from pathlib import Path

base = Path(__file__).resolve().parent
assets = base.parents[1] / "skills" / "telegram-mini-app-design" / "assets"


def read(file):
    return file.read_text(encoding="utf-8-sig")


page = read(base / "template.html")
icons = read(assets / "heroicons/outline.svg")
app = read(base / "demo.js")
wanted = sorted(set(re.findall(r"#(\w+Icon)", page + app)))
symbols = [
    re.search('<symbol id="' + key + '".*?</symbol>', icons).group() for key in wanted
]
page = page.replace("<!--SYMBOLS-->", "\n".join(symbols))
page = page.replace("/*GROW*/", read(assets / "grow.css")).replace(
    "/*MODULE*/", read(assets / "grow.mjs")
)
page = page.replace("/*BRIDGE*/", read(assets / "telegram/bridge.mjs"))
page = page.replace("/*THEME_CSS*/", read(assets / "theme.css")).replace(
    "/*THEME_JS*/", read(assets / "theme.mjs")
)
page = page.replace("/*APP*/", app)
page = page.replace(
    "FONT_DATA", b64encode((assets / "fonts/Onest.woff2").read_bytes()).decode("ascii")
)
notices = read(assets / "fonts/OFL.txt") + "\n" + read(assets / "heroicons/LICENSE")
page = page.replace("</body>", "<!--" + notices.replace("--", "—") + "-->\n</body>")
Path("grow-demo.html").write_bytes(page.encode())
