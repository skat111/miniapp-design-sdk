"""Exercise the built reader offline, including persistence and interrupted gestures."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright


def run(browser, demo, width, height):
    p = browser.new_page(
        viewport={"width": width, "height": height},
        is_mobile=True,
        has_touch=True,
        color_scheme="dark" if width == 320 else "light",
    )
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(4300)
    url = "https://reader.test/"
    p.route(
        "**/*",
        lambda r: (
            r.fulfill(path=demo, content_type="text/html;charset=utf-8")
            if r.request.url == url
            else r.abort()
        ),
    )
    p.goto(url)
    p.evaluate("document.fonts.ready")

    def tap(selector):
        p.locator(selector).first.tap()

    def selected(tab):
        assert p.locator(tab).get_attribute("aria-selected") == "true"

    field = p.locator("#query")
    p.wait_for_selector("#books .read")
    field.fill("вишневый")
    assert p.locator("#books .row:visible").count() == 1
    field.fill("")
    field.blur()
    tap("#sort")
    tap("[data-order='1']")
    assert "По месту" in p.locator("#sort").inner_text()
    tap("#books [data-context-key]")
    tap("[data-context-choice=like]")
    tap("#savedTab")
    selected("#savedTab")
    assert p.locator("#saved .row").count() == 1
    tap("#saved .like")
    tap("#toast button")
    assert p.locator("#saved .row").count() == 1
    tap("#settingsTab")
    selected("#settingsTab")
    p.locator("#settings [data-lens]").first.wait_for()
    p.locator("#size").press("End")
    tap("#save")
    p.wait_for_selector("#save[data-tma-action=success]")
    p.reload()
    p.wait_for_selector("#books .read")
    assert p.locator("#size").input_value() == "26"
    tap("#savedTab")
    tap("#saved .read")
    p.wait_for_timeout(300)
    p.locator("#detail").evaluate("el=>el.scrollTop=500")
    y = p.locator("#detail").evaluate("el=>el.scrollTop")
    if width == 320:
        assert y > 0
    assert p.locator("#back").bounding_box()["y"] >= 0
    tap("#back")
    p.locator("#detail").wait_for(state="hidden")
    tap("#saved .read")
    assert p.locator("#detail").evaluate("el=>el.scrollTop") == y
    tap("#back")
    p.locator("#detail").wait_for(state="hidden")
    tap("#readTab")
    p.wait_for_timeout(300)
    p.locator("#books").evaluate("el=>el.scrollTop=280")
    p.wait_for_selector("[data-tma-compact]", state="attached")
    tap("#settingsTab")
    tap("#readTab")
    p.wait_for_timeout(310)
    assert p.locator("#books").evaluate("el=>el.scrollTop") == 280
    tap("#readTab")
    p.wait_for_timeout(700)
    assert p.locator("#books").evaluate("el=>el.scrollTop") == 0
    field.fill("море")
    p.set_viewport_size({"width": width, "height": height - 240})
    p.wait_for_selector("#reader[data-tma-keyboard]")
    assert not p.locator("#dock").is_visible()
    tap("#viewResults")
    p.set_viewport_size({"width": width, "height": height})
    p.locator("#dock").wait_for()
    assert field.input_value() == "море"
    p.goto(url + "#slow")
    p.reload()
    p.wait_for_selector("#books[data-tma-loading=busy]")
    field.fill("Таруса")
    assert p.locator("#books .row:visible").count() == 1
    assert p.locator("#books .read:visible").is_enabled()
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print(
        "PASS reader",
        width,
        "filter, sort, menu, undo, persistence, back, scroll memory, keyboard resize and pending response",
    )
    p.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    parser.add_argument("demo", type=Path, nargs="?", default="reader-demo.html")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = getattr(pw, args.engine).launch()
        try:
            for w, h in [(390, 844), (320, 568)]:
                run(browser, args.demo, w, h)
        finally:
            browser.close()
