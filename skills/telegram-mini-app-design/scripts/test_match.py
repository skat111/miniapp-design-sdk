"""Verify digit grouping and accessible highlighting without network access."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

assets = Path(__file__).resolve().parents[1] / "assets"
parser = argparse.ArgumentParser()
parser.add_argument(
    "--engine", default="chromium", choices=["chromium", "webkit", "firefox"]
)
args = parser.parse_args()
with sync_playwright() as pw:
    browser = getattr(pw, args.engine).launch()
    page = browser.new_page(offline=True, viewport={"width": 320, "height": 568})
    page.set_content('<button><span id="digits">+888 0123 4567</span></button>')
    page.add_style_tag(path=assets / "match.css")
    page.add_script_tag(
        content=(assets / "match.mjs").read_text("utf8").replace("export ", "")
    )
    label = page.locator("#digits")
    original = label.inner_text()
    width = label.bounding_box()["width"]
    for query, expected in [
        ("+88 8", "888"),
        ("0123", "0123"),
        ("34", "34"),
        ("88", "888"),
        ("888 01", "88801"),
        ("999", ""),
        ("", ""),
    ]:
        label.evaluate(
            "(el,[s,q]) => markDigits(el,s,digitMatches(s,q),3)", [original, query]
        )
        assert "".join(label.locator("mark").all_inner_texts()) == expected
        if expected:
            assert label.locator("mark").first.evaluate(
                """el => {
                    const css = getComputedStyle(el)
                    return css.textDecorationLine === 'none' &&
                        css.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
                        css.color === getComputedStyle(el.parentElement).color
                }"""
            )
        else:
            assert label.locator("mark").count() == 0
        assert label.text_content() == original
        assert page.get_by_role("button", name=original, exact=True).count() == 1
        assert abs(label.bounding_box()["width"] - width) < 1
    for query, hits in [
        ("8", []),
        ("+888 0123 4567", [[3, 11]]),
        ("88801234567", [[3, 11]]),
        ("34", [[6, 8]]),
        ("+888", []),
    ]:
        assert (
            page.evaluate("([s,q]) => digitMatches(s,q,3)", [original, query]) == hits
        )
    assert page.evaluate("digitMatches('+888 8888 1234','88',3)") == [[3, 7]]
    label.evaluate("el => markDigits(el,'<img src=x> 100',[[1,3]])")
    assert not label.locator("img").count()
    assert label.locator("mark").inner_text() == "00"
    browser.close()
    print(
        "PASS",
        args.engine,
        "digit matches, formatting, overlap, reset and accessible name",
    )
