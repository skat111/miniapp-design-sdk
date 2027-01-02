"""Exercise the browser site review from a fresh working directory."""

import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import website

AUDIT = Path(__file__).with_name("audit.py").resolve()
HEAD = """<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Мастерская</title><link rel="stylesheet" href="/style.css">
<body><main>"""


def run(folder, engine):
    root = folder / "site"
    root.mkdir()
    start = root / "index.html"
    start.write_text(
        HEAD
        + """<h1>Мастерская</h1>
        <button type="button" aria-expanded="false">Цвет</button>
        <a href="item.html?ref=home">Кружка</a>
        <p>Посмотреть <a href="#glazes">все глазури</a></p>
        <h2 id="glazes">Глазури</h2><script type="module" src="./color.mjs"></script>""",
        "utf8",
    )
    (root / "style.css").write_text(
        """body{font:18px system-ui;background:white;color:#111}
        button,main>a{display:inline-flex;align-items:center;min-height:44px;
        color:inherit;background:white;font:inherit}
        button[aria-expanded=true]{border:2px solid #222}""",
        "utf8",
    )
    (root / "color.mjs").write_text(
        """const button = document.querySelector("button");
        button.onclick = () => button.setAttribute("aria-expanded", "true");""",
        "utf8",
    )
    (root / "item.html").write_text(HEAD + "<h1 id='item'>Кружка</h1>", "utf8")
    flows = folder / "cases.json"
    flows.write_text(
        json.dumps(
            {
                "keys": [
                    {"press": "Tab"},
                    {"focused": "button, a[href]"},
                    {"press": "Enter"},
                    {
                        "expect": {
                            "selector": "button",
                            "attribute": ["aria-expanded", "true"],
                        }
                    },
                ],
                "link": [
                    {"tap": "main > a"},
                    {"visible": "#item"},
                    {"back": True},
                    {"visible": "#glazes"},
                    {"forward": True},
                    {"visible": "#item"},
                ],
            }
        ),
        "utf8",
    )

    def invoke(*args, expected=0):
        run = subprocess.run(
            [sys.executable, "-B", str(AUDIT), "--engine", engine, *map(str, args)],
            cwd=folder,
            check=False,
            capture_output=True,
            encoding="utf8",
            errors="replace",
        )
        assert run.returncode == expected, (run.stdout, run.stderr)

    def result(path):
        return json.loads(path.read_text("utf8"))

    out = folder / "report"
    invoke(start, "--site", "--site-root", root, "--flows", flows, "--out", out)
    rows = result(out / "results.json")
    assert len(rows) == 4
    for k, row in rows.items():
        assert row["site"] and row["theme"] == "light"
        assert row["input"] == ("touch" if "-390-" in k else "mouse")
        assert not row["failures"] and not row["errors"] and not row["small"], row
        assert row["assertions"] >= 2 and row["browserChecks"]["h1Count"] == 1
        assert (out / (k + ".png")).is_file()
    assert "Website Review" in (out / "index.html").read_text("utf8")
    review = result(out / "review.json")
    assert (
        "browser" in review and "telegram" not in review and "realClient" not in review
    )
    for category in review.values():
        if isinstance(category, dict):
            category.update(points=category["max"], evidence="fixture")
    review.update(visual="fixture", interaction="fixture", triage="fixture")
    (out / "review.json").write_text(json.dumps(review), "utf8")
    invoke("--score", out / "review.json")

    bad = folder / "broken.html"
    bad.write_text(
        """<!doctype html><meta name="viewport" content="width=device-width,user-scalable=no">
        <main><a href="#missing">See more</a><img width="80" height="80" src="absent.png">
        <h1>Alpha&middot;Beta</h1></main>""",
        "utf8",
    )
    broken = folder / "broken"
    invoke(bad, "--site", "--quick", "--theme", "dark", "--out", broken, expected=1)
    row = result(broken / "results.json")["start-1440-dark"]
    assert {
        "site-missing-resource",
        "site-zoom-disabled",
        "site-missing-lang",
        "site-missing-title",
        "site-broken-fragment",
        "site-missing-alt",
        "site-broken-image",
        "forbidden-middle-dot",
    } <= set(row["failures"]), row
    assert website.static_file(root, website.ORIGIN + "/") == start
    assert website.static_file(root, website.ORIGIN + "/../broken.html") is None
    assert website.static_file(root, "https://external.test/index.html") is None
    invoke(start, "--site", "--site-root", root, "--out", root / "reports", expected=2)
    invoke(start, "--theme", "light", "--out", out, expected=2)
    print(
        "PASS",
        engine,
        "website touch, desktop, keyboard, history, static assets, scoring and defective cases",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    with tempfile.TemporaryDirectory() as work:
        run(Path(work).resolve(), parser.parse_args().engine)
