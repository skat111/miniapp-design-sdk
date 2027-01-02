"""Replay explicit local test flows in a fresh offline browser and collect review evidence."""

import argparse
import html
import json
import re
import sys
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from time import monotonic

import website

WEIGHTS = {
    "composition": 20,
    "typography": 15,
    "hierarchy": 15,
    "identity": 15,
    "motion": 10,
    "details": 10,
    "usability": 10,
    "telegram": 5,
}


def review_weights(report):
    if report and all(row.get("site") for row in report.values()):
        return {("browser" if k == "telegram" else k): v for k, v in WEIGHTS.items()}
    return WEIGHTS


INSPECT = Path(__file__).with_name("inspect.js").read_text(encoding="utf-8-sig")
# Ignore focus, hover, pointer animation and unrelated class changes. This is
# evidence of a response, not evidence that the result matches the business rule.
STATE = """() => JSON.stringify([
  location.href, document.body.innerText,
  [...document.querySelectorAll('dialog, input, textarea, select, [aria-pressed], [aria-checked], [aria-selected], [aria-expanded], [aria-current], [aria-busy], button, [role=button], output')].filter(e=>e.getClientRects().length).map(e=>[
   e.open, e.checked, e.disabled, e.value, e.getAttribute('aria-label'),
   ...['pressed','checked','selected','expanded','current','busy'].map(k=>e.getAttribute('aria-'+k))
  ])
])"""
PROFILES = [(320, 568), (390, 844), (430, 932)]
EXTRA = [(740, 360), (768, 1024), (1366, 800)]


def digest(b):
    return sha256(b).hexdigest()


def summary(path):
    review = json.loads(path.read_text(encoding="utf-8-sig"))
    results = path.with_name("results.json")
    if results.exists():
        if review.get("run") != digest(results.read_bytes()):
            raise SystemExit(
                "Review has no matching run. Complete the current review template."
            )
        rows = json.loads(results.read_text(encoding="utf-8"))
        if not rows or any(
            row.get("failures") or row.get("errors") for row in rows.values()
        ):
            raise SystemExit(
                "Unresolved automated failures. Inspect results.json and rerun."
            )
        for key in ["visual", "interaction"]:
            if not isinstance(review.get(key), str) or not review[key].strip():
                raise SystemExit("Document the " + key + " review first.")
        if (
            any(row.get("warnings") for row in rows.values())
            and not str(review.get("triage") or "").strip()
        ):
            raise SystemExit("Explain the remaining review prompts in triage.")
    else:
        raise SystemExit("Adjacent results.json required for this report.")
    # Older reports use "assertion follows" for a fresh expectation. Their
    # failed assertions have already been rejected above.
    if not any(
        row.get("assertions")
        and any(
            action.get("result") in ("assertion follows", "assertion passed")
            for action in row.get("actions", [])
        )
        for row in rows.values()
    ):
        raise SystemExit("Add an action with an asserted result to the review.")
    if review.get("blockers"):
        raise SystemExit("Unresolved blockers: " + str(review["blockers"]))
    total = 0
    missing = []
    for key, weight in review_weights(rows).items():
        entry = review.get(key, {})
        mark = entry.get("points")
        if (
            type(mark) is not int
            or not 0 <= mark <= weight
            or not isinstance(entry.get("evidence"), str)
            or not entry["evidence"].strip()
        ):
            missing.append(key)
        elif (
            key == "telegram"
            and mark == weight
            and not str(review.get("realClient") or "").strip()
        ):
            missing.append("realClient")
        else:
            total += mark
    if missing:
        raise SystemExit(
            "Incomplete review. Check scores and evidence for " + ", ".join(missing)
        )
    print(f"Reviewer assessment {total}/100")


def predicate(page, kind, value):
    if kind == "focused":
        # A skip link and header link can share a destination.
        return page.locator(value).evaluate_all(
            "els => els.some(el => el.matches(':focus'))"
        )
    if kind in ("visible", "hidden"):
        loc = page.locator(value)
        return loc.is_visible() if kind == "visible" else loc.is_hidden()
    if not isinstance(value, dict) or "selector" not in value or len(value) != 2:
        raise ValueError(
            "expect requires selector and one of text, contains, count, value, checked, attribute or enabled"
        )
    loc = page.locator(value["selector"])
    prop = next(k for k in value if k != "selector")
    target = value[prop]
    if prop == "count":
        return loc.count() == target
    if loc.count() != 1:
        return False
    if prop == "attribute":
        name, expected = target
        return loc.get_attribute(name, timeout=500) == expected
    if not loc.is_visible():
        return False
    if prop == "text":
        return loc.inner_text(timeout=500).strip() == target
    if prop == "contains":
        return target in loc.inner_text(timeout=500)
    if prop == "value":
        return loc.input_value(timeout=500) == target
    if prop == "checked":
        return loc.is_checked(timeout=500) == target
    if prop == "enabled":
        return loc.is_enabled(timeout=500) == target
    raise ValueError("Unknown expectation " + prop)


def execute(page, steps, item, timeout):
    from playwright.sync_api import Error as BrowserError

    selectors = None
    pending = None
    checks = ("visible", "hidden", "expect", "focused")
    for index, step in enumerate(steps):
        if not isinstance(step, dict) or len(step) != 1:
            raise ValueError("One operation per step")
        action, value = next(iter(step.items()))
        target = str(index + 1) + " " + action
        if action in checks:
            limit = monotonic() + timeout / 1000
            while not predicate(page, action, value):
                if monotonic() >= limit:
                    detail = value
                    if action == "expect" and "value" in value:
                        detail = {**value, "value": "[redacted]"}
                    item["failures"].append(
                        "assertion-failed: " + target + " " + str(detail)[:120]
                    )
                    return selectors
                page.wait_for_timeout(60)
            item["assertions"] += 1
            if pending is not None:
                pending["result"] = "assertion passed"
                pending = None
        elif action in ("tap", "press", "escape", "fill", "back", "forward"):
            if action in ("back", "forward") and value is not True:
                raise ValueError(f"{action} expects true")
            if action == "escape" and value is not True:
                raise ValueError("escape expects true")
            if action == "fill" and not (
                isinstance(value, list)
                and len(value) == 2
                and all(isinstance(part, str) for part in value)
            ):
                raise ValueError("fill expects [selector, text]")
            nxt = steps[index + 1] if index + 1 < len(steps) else {}
            check = next(iter(nxt)) if isinstance(nxt, dict) and len(nxt) == 1 else None
            explicit = check in checks
            held = explicit and predicate(page, check, nxt[check])
            before = page.evaluate(STATE)
            if action == "back":
                page.go_back()
            elif action == "forward":
                page.go_forward()
            elif action == "tap":
                loc = page.locator(value)
                if page.evaluate("navigator.maxTouchPoints>0"):
                    loc.tap()
                else:
                    loc.click()
            elif action == "fill":
                try:
                    page.locator(value[0]).fill(value[1])
                except BrowserError:
                    # Playwright call logs may include the supplied text.
                    raise ValueError(
                        f"Cannot fill {value[0][:120]} at step {index + 1}"
                    ) from None
            else:
                page.keyboard.press("Escape" if action == "escape" else value)
            target_label = value[0] if action == "fill" else str(value)
            record = {"step": index + 1, "action": action, "target": target_label[:120]}
            item["actions"].append(record)
            if explicit and not held:
                record["result"] = "assertion pending"
                pending = record
            else:
                if held:
                    item["warnings"].append("already-true: " + target)
                page.wait_for_timeout(100)
                until = monotonic() + min(1.0, timeout / 1000)
                while page.evaluate(STATE) == before and monotonic() < until:
                    page.wait_for_timeout(80)
                changed = page.evaluate(STATE) != before
                record["result"] = (
                    "state changed" if changed else "no observed response"
                )
                if not changed:
                    item["failures"].append(
                        "no-response: " + target + " " + target_label[:120]
                    )
                else:
                    item["warnings"].append("check-outcome: " + target)
        elif action == "emptyState":
            if (
                not isinstance(value, dict)
                or not {"area", "group"} <= value.keys()
                or not all(isinstance(v, str) and v.strip() for v in value.values())
            ):
                raise ValueError("emptyState requires area and group selectors")
            selectors = value
        elif action == "bottom":
            page.locator(value).evaluate("el=>el.scrollTop=el.scrollHeight")
        elif action == "reload" and value is True:
            page.reload()
        elif action == "wait" and type(value) is int and 0 <= value <= 3000:
            page.wait_for_timeout(value)
        else:
            raise ValueError("Unsupported action " + str(action))
    return selectors


def sample(png, region):
    # A sign check on the app canvas, independent of OS window margins or a moving clock.
    try:
        from PIL import Image
    except ImportError:
        return None
    with Image.open(BytesIO(png)) as im:
        im = im.convert("RGB")
        x, y, X, Y = region or (0, 0, *im.size)
        x, y, X, Y = max(0, x), max(0, y), min(im.width, X), min(im.height, Y)
        if X <= x or Y <= y:
            return None
        thumb = im.crop((x, y, X, Y)).resize((24, 32))
        pixels = (
            thumb.get_flattened_data()
            if hasattr(thumb, "get_flattened_data")
            else thumb.getdata()
        )
        values = [round(0.2126 * r + 0.7152 * g + 0.0722 * b) for r, g, b in pixels]
        return sorted(values)[len(values) // 2]


def pair(light, dark):
    same = light.get("png") and light.get("png") == dark.get("png")
    a, b = light.get("tone"), dark.get("tone")
    for row in (light, dark):
        if same:
            row["failures"].append("identical-themes")
        elif a is None or b is None:
            row["warnings"].append("theme-needs-pixel-review")
        elif a - b < 36:
            row["warnings"].append("theme-polarity")
        elif a < 185 or b > 110:
            row["warnings"].append("review-surface-colors")


def classify(item):
    if item.get("middleDots"):
        item["failures"].append("forbidden-middle-dot")
    for k in ("errors", "overflow", "unlabeled"):
        if item.get(k):
            item["failures"].append(k)
    for k in (
        "outside",
        "covered",
        "small",
        "clipped",
        "panelOverflow",
        "typeHints",
        "designHints",
    ):
        if item.get(k):
            item["warnings"].append(k)
    if item.get("emptyState", {}).get("warnings"):
        item["warnings"].append("emptyState")
    c = item.get("contrast", {})
    if c.get("failed"):
        item["failures"].append("low-contrast")
    if c.get("uncertain"):
        item["warnings"].append("manual-contrast")
    if not item["actions"]:
        item["warnings"].append("no-action-tested")
    if item.get("frames", {}).get("over25ms", 0) >= 3:
        item["warnings"].append("slow-frames")


def frames(page, selector):
    return page.evaluate(
        """async selector=>{
     const node=selector?document.querySelector(selector):null
     if(selector&&!node)throw Error('Missing scroll container')
     const target=node||[...document.querySelectorAll('main, [role=tabpanel], [data-scroll], .sheet'),document.scrollingElement]
       .filter(e=>e.clientHeight>0 && e.scrollHeight>e.clientHeight+1)
       .sort((a,b)=>b.clientHeight-a.clientHeight)[0]
     const max=target?Math.min(600,target.scrollHeight-target.clientHeight):0
     if(max<2)return {sampled:false,reason:'no scrollable area'}
     const old=target.scrollTop,behavior=target.style.scrollBehavior
     const frame=()=>new Promise(requestAnimationFrame)
     const gaps=[]
     let start=await frame(),moved=0
     target.style.scrollBehavior='auto'
     try{
       for(let i=1;i<=48;i++){
         target.scrollTop=(1-Math.abs(24-i)/24)*max
         const next=await frame()
         moved=Math.max(moved,target.scrollTop)
         gaps.push(next-start);start=next
       }
     }finally{target.scrollTop=old;target.style.scrollBehavior=behavior}
     const sorted=gaps.slice().sort((a,b)=>a-b)
     return {sampled:moved>0,steps:gaps.length,travelPx:moved,p50ms:+sorted[23].toFixed(2),
      p95ms:+sorted[45].toFixed(2),over25ms:gaps.filter(t=>t>25).length}
    }""",
        selector,
    )


def capture(browser, args, html_file, steps, label, width, height, mode):
    from playwright.sync_api import Error as BrowserError

    item = {
        "errors": [],
        "failures": [],
        "warnings": [],
        "actions": [],
        "assertions": 0,
        "theme": mode,
        "size": [width, height],
        "engine": args.engine,
        "build": args.build,
        "reducedMotion": args.reduced,
        "webglDisabledByFlag": args.no_webgl,
    }
    mobile = width < (1024 if args.site else 1100)
    # Use a routed origin for website assets and WebKit's file URL limitation.
    virtual = args.site or args.engine == "webkit"
    page = browser.new_page(
        viewport={"width": width, "height": height},
        is_mobile=mobile,
        has_touch=mobile,
        service_workers="block",
        color_scheme=mode,
        offline=not virtual,
        reduced_motion="reduce" if args.reduced else "no-preference",
    )
    page.set_default_timeout(args.timeout)
    page.on("pageerror", lambda e: item["errors"].append(str(e)[:250]))
    start = html_file.as_uri()
    if args.site:
        start = website.mount(page, html_file, args.site_root, item)
    elif virtual:
        start = "https://mini.test/"
        page.route(
            "**/*",
            lambda route: (
                route.fulfill(path=html_file, content_type="text/html; charset=utf-8")
                if route.request.url == "https://mini.test/"
                else route.abort()
            ),
        )
        page.route_web_socket("**/*", lambda ws: ws.close())
    try:
        page.goto(start)
        page.evaluate("document.fonts.ready")
        selectors = execute(page, steps, item, args.timeout)
        page.wait_for_timeout(450)
        if args.site:
            page.evaluate("document.fonts.ready")
            item.update(page.evaluate(INSPECT, {"website": True}))
            checks = page.evaluate(website.INSPECT)
            for key in ("failures", "warnings"):
                item[key].extend(checks.pop(key))
            item["browserChecks"] = checks
        else:
            item.update(page.evaluate(INSPECT, selectors))
        item["fcpMs"] = page.evaluate(
            "performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null"
        )
    except (BrowserError, ValueError, TypeError, IndexError, KeyError, OSError) as exc:
        item["errors"].append(str(exc)[:300])
    try:
        png = page.screenshot(
            path=args.out / (label + ".png"), timeout=max(8000, args.timeout)
        )
        item["png"] = digest(png)
        item["tone"] = sample(png, item.get("region"))
        if args.frames is not None:
            item["frames"] = frames(page, args.frames)
            if not item["frames"]["sampled"]:
                item["warnings"].append("no-scroll-sample")
    except (BrowserError, ValueError, TypeError, IndexError, KeyError, OSError) as exc:
        item["errors"].append(str(exc)[:250])
    finally:
        page.close()
    classify(item)
    return item


def art_review(observed):
    """Keep design questions separate from warnings, failures and scoring."""
    if not observed:
        return ""
    sizes = observed["sizesPx"]
    lines = []
    swatches = "".join(
        f'<span style="display:inline-block;margin:4px 12px 0 0">'
        f'<i style="display:inline-block;vertical-align:middle;border-radius:50%;'
        f'width:16px;height:16px;background:{paint}"></i> {paint}</span>'
        for paint in observed.get("controlColors", [])
        if re.fullmatch(r"#[a-f0-9]{6}", paint)
    )
    if swatches:
        lines.append(
            "Compare these CSS colors across views. Can people tell what is tappable "
            "and what is selected? Check pressed, semantic and glass states by eye."
        )
    if repeat := observed.get("repeatedWideActions"):
        lines.append(
            f"{repeat} visible rows devote at least a quarter of their width to the same action. "
            "Compare a clearer reading order or a single row target for navigation. "
            "Keep explicit controls for commitments."
        )
    if sizes:
        lines.append(
            f"Sampled type spans {min(sizes):g} to {max(sizes):g} CSS px. "
            f"Font weights include {', '.join(observed['weights'])}."
            if len(sizes) > 1
            else f"One sampled text size of {sizes[0]:g} CSS px. Check the reading order at phone scale."
        )
    if matches := observed["matchingHeadingGroups"]:
        groups = "one group" if matches == 1 else f"{matches} groups"
        lines.append(
            "Heading and paragraph samples share the same typeface, size and weight "
            f"in {groups}. "
            "Does spacing reveal which information matters first?"
        )
    if observed["matchingPrimaryActions"]:
        lines.append(
            "A nearby control has the same label treatment and background as a primary action "
            f"({observed['matchingPrimaryActions']} of {observed['primaryActions']} sampled). "
            "Can you pick out the next step by shape or placement?"
        )
    lines.append(
        "Which detail helps someone recognize this product and complete the task?"
    )
    return (
        "<details><summary>Art direction</summary>"
        + swatches
        + "".join(f"<p>{html.escape(line)}</p>" for line in lines)
        + "</details>"
    )


def render_gallery(report):
    gallery = [
        """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Mini App Review</title>
    <style>*{box-sizing:border-box}body{margin:0 auto;padding:24px;max-width:1450px;background:#eeeef1;color:#121216;font:15px/1.45 system-ui}
    h1{letter-spacing:-.04em;margin:0}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px}
    article{min-width:0}h3{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline}img{max-width:100%;border-radius:16px;box-shadow:0 6px 18px #0001}pre{white-space:pre-wrap;overflow-wrap:anywhere}
    b{color:#9e1d26}details{margin-top:12px}summary{cursor:pointer}a{color:inherit}@media(max-width:680px){main{grid-template-columns:1fr}}</style>
    <h1>Mini App Review</h1><p>Compare the two themes. Inspect flags and verify the outcome of every action.</p><main>"""
    ]
    if report and all(row.get("site") for row in report.values()):
        gallery[0] = (
            gallery[0]
            .replace("Mini App Review", "Website Review")
            .replace(
                "Compare the two themes.",
                "Compare layouts and interaction at each width.",
            )
        )
    for label, row in report.items():
        if not re.fullmatch(r"[a-z0-9_-]+", label):
            raise ValueError("Invalid capture label")
        tag = "b" if row["failures"] else "span"
        status = ", ".join(row["failures"]) or (
            "Review" if row["warnings"] else "Inspected"
        )
        gallery.append(
            f"<article><h3>{label} <{tag}>{html.escape(status)}</{tag}></h3>"
        )
        if row.get("png"):
            gallery.append(
                f'<a href="{label}.png"><img loading="lazy" alt="{label}" src="{label}.png"></a>'
            )
        if row.get("designHints"):
            gallery.append('<ul style="overflow-wrap:anywhere">')
            for hint in row["designHints"]:
                code = html.escape(str(hint["code"]))
                detail = html.escape(str(hint["detail"]))
                gallery.append(f"<li><code>{code}</code> {detail}</li>")
            gallery.append("</ul>")
        gallery.append(art_review(row.get("artDirection")))
        gallery.append(
            "<details><summary>Evidence</summary><pre>"
            + html.escape(json.dumps(row, ensure_ascii=False, indent=2))
            + "</pre></details></article>"
        )
    return "".join(gallery) + "</main>"


def check_output(args, flows, sizes):
    """Only reuse a complete generated report and its unmodified captures."""
    folder = args.out
    results = folder / "results.json"
    index = folder / "index.html"
    inputs = {path.resolve() for path in (args.html, args.flows) if path}

    def conflict(path):
        raise SystemExit(
            f"Refusing to overwrite {path}. Choose a fresh --out directory."
        )

    def exists(path):
        if path.is_symlink() or path.resolve() in inputs:
            conflict(path)
        if not path.exists():
            return False
        if not path.is_file() or path.stat().st_nlink != 1:
            conflict(path)
        return True

    previous = {}
    has_index, has_results = exists(index), exists(results)
    if has_index or has_results:
        if not (has_index and has_results):
            conflict(index if has_index else results)
        try:
            previous = json.loads(results.read_text("utf8"))
            if (
                not isinstance(previous, dict)
                or not previous
                or any(
                    not isinstance(row, dict)
                    or not {"build", "theme", "size", "errors"} <= row.keys()
                    for row in previous.values()
                )
            ):
                conflict(results)
            if index.read_text("utf8") != render_gallery(previous):
                conflict(index)
        except (ValueError, KeyError, TypeError, OSError):
            conflict(results)
    for width, _ in sizes:
        for flow in flows:
            for mode in ("light", "dark"):
                label = f"{flow}-{width}-{mode}"
                path = folder / (label + ".png")
                if exists(path) and digest(path.read_bytes()) != previous.get(
                    label, {}
                ).get("png"):
                    conflict(path)


def write_report(folder, report):
    results = folder / "results.json"
    results.write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8"
    )
    (folder / "index.html").write_text(render_gallery(report), encoding="utf8")
    template = {
        **{
            k: {"max": v, "points": None, "evidence": ""}
            for k, v in review_weights(report).items()
        },
        "run": digest(results.read_bytes()),
        "visual": "",
        "interaction": "",
        "triage": "",
        **({} if "browser" in review_weights(report) else {"realClient": ""}),
        "blockers": [],
    }
    name = "review.json"
    number = 1
    while True:
        try:
            with (folder / name).open("x", encoding="utf8") as file:
                json.dump(template, file, ensure_ascii=False, indent=2)
            break
        except FileExistsError:
            name = "review-next.json" if number == 1 else f"review-next-{number}.json"
            number += 1
    print("Review template:", folder / name)


def run(args):
    try:
        from playwright.sync_api import Error as BrowserError
        from playwright.sync_api import Page, sync_playwright
    except ImportError:
        raise SystemExit(
            "Install Python Playwright, or use the project's browser workflow."
        ) from None

    flows = (
        json.loads(args.flows.read_text(encoding="utf-8-sig"))
        if args.flows
        else {"start": []}
    )
    if (
        not isinstance(flows, dict)
        or not flows
        or not all(
            re.fullmatch(r"[a-z0-9_-]{1,48}", k) and isinstance(v, list)
            for k, v in flows.items()
        )
    ):
        raise ValueError("Use lowercase scenario keys and arrays of actions")
    args.out.mkdir(parents=True, exist_ok=True)
    args.build = digest(args.html.read_bytes())
    report = {}
    sizes = [PROFILES[1]] if args.quick else PROFILES + (EXTRA if args.matrix else [])
    if args.site:
        sizes = website.profiles(args)
    themes = ("light", "dark") if args.theme == "both" else (args.theme,)
    check_output(args, flows, sizes)
    if (args.site or args.engine == "webkit") and not hasattr(Page, "route_web_socket"):
        raise SystemExit(
            "This review requires Python Playwright with WebSocket routing support."
        )
    with sync_playwright() as pw:
        try:
            browser = getattr(pw, args.engine).launch(
                args=["--disable-webgl"] if args.no_webgl else []
            )
        except BrowserError as exc:
            raise SystemExit(
                f"Cannot launch {args.engine}: {str(exc).splitlines()[0]}\n"
                f"Check the installation with python -m playwright install {args.engine}"
            ) from None
        for width, height in sizes:
            for flow, steps in flows.items():
                key = f"{flow}-{width}-"
                for mode in themes:
                    label = key + mode
                    report[label] = capture(
                        browser,
                        args,
                        args.html.resolve(),
                        steps,
                        label,
                        width,
                        height,
                        mode,
                    )
                if len(themes) == 2:
                    pair(report[key + "light"], report[key + "dark"])
                for mode in themes:
                    row = report[key + mode]
                    print(
                        key + mode,
                        "FAIL"
                        if row["failures"]
                        else "review"
                        if row["warnings"]
                        else "checked",
                        " ".join(row["failures"]),
                        flush=True,
                    )
        browser.close()
    write_report(args.out, report)
    if any(v["failures"] or (args.strict and v["warnings"]) for v in report.values()):
        raise SystemExit("Inspect the marked cases in index.html and results.json")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("html", nargs="?", type=Path)
    p.add_argument("--out", type=Path)
    p.add_argument(
        "--site", action="store_true", help="Review an ordinary browser website"
    )
    p.add_argument(
        "--site-root", type=Path, help="Local public static output folder for --site"
    )
    p.add_argument(
        "--theme",
        choices=("light", "dark", "both"),
        help="System preference for --site",
    )
    p.add_argument("--flows", type=Path)
    profile = p.add_mutually_exclusive_group()
    profile.add_argument("--quick", action="store_true")
    profile.add_argument("--matrix", action="store_true")
    p.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    p.add_argument("--frames", nargs="?", const="", metavar="CSS_SELECTOR")
    p.add_argument("--strict", action="store_true")
    p.add_argument("--timeout", type=int, default=6000)
    p.add_argument("--reduced", action="store_true")
    p.add_argument("--no-webgl", action="store_true")
    p.add_argument("--score", type=Path)
    args = p.parse_args()
    if not args.site and (args.site_root or args.theme):
        p.error("--theme and --site-root require --site")
    if args.score:
        summary(args.score)
    elif (
        not args.out
        or not args.html
        or not args.html.is_file()
        or args.html.suffix.lower() not in (".html", ".htm")
    ):
        p.error("Supply a local HTML preview and --out, or use --score review.json")
    elif args.timeout < 1 or args.engine == "webkit" and args.no_webgl:
        p.error("Use a positive timeout and select Chromium for --no-webgl")
    else:
        args.theme = args.theme or ("light" if args.site else "both")
        if args.site_root:
            args.site_root = args.site_root.resolve()
            if not args.site_root.is_dir() or not args.html.resolve().is_relative_to(
                args.site_root
            ):
                p.error("Use a static output folder containing the entry HTML file")
            if args.out.resolve().is_relative_to(args.site_root):
                p.error("Choose --out outside the public static site folder")
        run(args)
