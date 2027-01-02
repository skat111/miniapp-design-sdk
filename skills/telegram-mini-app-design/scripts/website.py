"""Website profiles and local-only Playwright routes for audit.py."""

import mimetypes
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

ORIGIN = "https://site.test"
INSPECT = Path(__file__).with_name("inspect_site.js").read_text("utf8")
SIZES = [(320, 568), (390, 844), (768, 1024), (1024, 768), (1440, 900), (1920, 1080)]
TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".webmanifest": "application/manifest+json",
    ".wasm": "application/wasm",
}
ASSETS = {
    ".json",
    ".xml",
    ".webp",
    ".avif",
    ".jpeg",
    ".jpg",
    ".png",
    ".gif",
    ".ico",
    ".woff",
    ".otf",
    ".ttf",
    ".mp4",
    ".webm",
    ".vtt",
    ".pdf",
}


def profiles(args):
    if args.quick:
        return [SIZES[4]]
    return SIZES if args.matrix else [SIZES[1], SIZES[4]]


def static_file(root, url):
    """Resolve a URL inside an explicitly selected public export."""
    parts = urlsplit(url)
    if parts.scheme != "https" or parts.netloc != "site.test":
        return None
    path = unquote(parts.path).removeprefix("/")
    if any(c in path for c in ("\\", ":", "\0")):
        return None
    segments = path.split("/")
    if any(s.startswith(".") or s.endswith((" ", ".")) for s in segments):
        return None
    if not segments[-1]:
        segments[-1] = "index.html"
    try:
        file = root.joinpath(*segments).resolve(strict=True)
        suffix = file.suffix.lower()
        if (
            file.is_relative_to(root)
            and file.is_file()
            and (suffix in TYPES or suffix in ASSETS)
        ):
            return file
    except (OSError, RuntimeError, ValueError):
        pass
    return None


def mount(page, entry, root, item):
    relative = entry.relative_to(root).as_posix() if root else "index.html"
    start = ORIGIN + "/" + quote(relative)
    item["site"] = True
    item["input"] = "touch" if item["size"][0] < 1024 else "mouse"

    def handler(route):
        req = route.request
        url = req.url
        if not url.startswith(ORIGIN + "/") or req.method != "GET":
            flag = "site-blocked-request"
            if flag not in item["warnings"]:
                item["warnings"].append(flag)
            route.abort()
            return
        if root:
            file = static_file(root, url)
        else:
            file = entry if urlsplit(url).path in ("/", "/index.html") else None
        if not file:
            flag = "site-missing-resource"
            if flag not in item["failures"]:
                item["failures"].append(flag)
            route.fulfill(status=404, content_type="text/plain", body="Missing asset")
            return
        mime = TYPES.get(file.suffix.lower()) or mimetypes.guess_type(file.name)[0]
        route.fulfill(path=file, content_type=mime or "application/octet-stream")

    page.context.route("**/*", handler)
    page.context.route_web_socket("**/*", lambda ws: ws.close())
    return start
