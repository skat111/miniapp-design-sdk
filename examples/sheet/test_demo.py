"""Exercise the actual offline demo and its Telegram Back dispatcher."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright


def run(browser, demo, width, height, theme):
    page = browser.new_page(
        viewport={"width": width, "height": height}, is_mobile=True, has_touch=True
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(3700)
    # Keep the bundled SDK. Simulate only its host transport.
    page.add_init_script("""
        window.backVisible = false;
        window.TelegramWebviewProxy = {postEvent(name, data) {
          if (name === 'web_app_setup_back_button')
            window.backVisible = JSON.parse(data).is_visible
        }}
    """)
    url = "https://court.test/"
    page.route(
        "**/*",
        lambda route: (
            route.fulfill(path=demo, content_type="text/html;charset=utf-8")
            if route.request.url == url
            else route.abort()
        ),
    )
    page.goto(url + "#tgWebAppVersion=8.0&tgWebAppPlatform=ios")
    page.wait_for_selector(".pin")
    if theme == "dark":
        page.locator("#theme").tap()
        page.wait_for_selector("html.dark")
    assert not page.evaluate("window.backVisible")

    def back():
        assert page.evaluate("window.backVisible")
        page.evaluate("Telegram.WebView.receiveEvent('back_button_pressed', {})")

    def at(root, position):
        page.wait_for_function(
            """([id, pos]) => {
                const el = document.getElementById(id)
                const track = el.querySelector('[data-sheet-track]')
                return Math.abs(track.scrollTop - (pos === 'mid'
                  ? track.querySelector('[data-sheet-stop]').offsetTop : 0)) <= 1
            }""",
            arg=[root, position],
        )

    page.locator(".pin").nth(1).tap()
    assert page.locator("#name").inner_text() == "Северный"
    # Close before motion finishes. The host must not keep an orphaned Back button.
    page.evaluate("""() => {
        document.querySelector('#reserve').click()
        Telegram.WebView.receiveEvent('back_button_pressed', {})
    }""")
    page.locator("#times").wait_for(state="hidden")
    page.wait_for_function("!window.backVisible")
    page.locator("#reserve").tap()
    at("times", "mid")
    page.locator("#days button").nth(2).tap()
    assert page.locator("#confirm").is_disabled()
    page.locator("#hours button").nth(4).tap()
    assert "18:00" in page.locator("#summary").inner_text()
    page.locator("#confirm").tap()
    page.locator("#times").wait_for(state="hidden")
    at("places", "mid")
    assert "18:00" in page.locator("#receipt").inner_text()
    page.locator("#reserve").tap()
    at("times", "mid")
    assert "18:00" in page.locator("#summary").inner_text()
    back()
    page.locator("#times").wait_for(state="hidden")
    at("places", "mid")
    assert page.evaluate("document.activeElement.id === 'reserve'")
    back()
    at("places", "low")
    page.wait_for_function("!window.backVisible")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    page.close()
    print(
        "PASS", width, theme, "court selection, local booking, reopening and host Back"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    parser.add_argument("demo", type=Path, nargs="?", default="sheet-demo.html")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = getattr(pw, args.engine).launch()
        try:
            run(browser, args.demo.resolve(), 390, 844, "light")
            run(browser, args.demo.resolve(), 320, 568, "dark")
        finally:
            browser.close()
