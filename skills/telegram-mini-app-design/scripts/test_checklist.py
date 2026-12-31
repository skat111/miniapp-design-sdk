"""Offline tests for native checkboxes, list movement, reversal and saved order."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"
URL = "https://checklist.invalid/"


def fixture():
    rows = "".join(
        f'<li data-id="{key}"><label><input type="checkbox" name="{key}"'
        f"{' checked' if key == 'd' else ''}>Task {key}</label></li>"
        for key in "abcd"
    )
    return f"""<!doctype html><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>{(ASSETS / "checklist.css").read_text("utf8")}</style>
    <form><ul data-checklist>{rows}</ul></form>
    <ol><li>Cart A</li><li>Cart B</li><li>Cart C</li></ol>
    <script type="module">
    {(ASSETS / "checklist.mjs").read_text("utf8")}
    window.list = document.querySelector("ul");
    window.field = id => list.querySelector('[name="' + id + '"]');
    window.mount = options => bindChecklist(list, options);
    window.move = glide;
    window.checks = mount({{ storageKey: "test.tasks", moveCompleted: true }});
    </script>"""


def run(browser, engine):
    p = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True)
    p.set_default_timeout(3500)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    content = fixture()
    # A synthetic origin gives both engines real storage. No request leaves Playwright.
    p.route(
        "**/*",
        lambda r: (
            r.fulfill(body=content, content_type="text/html; charset=utf-8")
            if r.request.url == URL
            else r.abort()
        ),
    )

    def idle():
        p.wait_for_function(
            "!document.getAnimations().some(a => a.playState === 'running')"
        )

    def expect(order, done):
        state = p.evaluate("""() => [
            Array.from(list.children, el => el.dataset.id).join(''),
            Array.from(new FormData(document.querySelector('form')).keys()).join('')
        ]""")
        assert state == [order, done], (state, order, done)

    def ready():
        p.wait_for_function("!!window.checks")
        idle()
        assert not errors, errors

    def strokes(checked):
        scales = p.evaluate("""() => ['::before','::after'].map(pseudo => {
            const m = new DOMMatrix(getComputedStyle(field('a'), pseudo).transform);
            return Math.hypot(m.a, m.b);
        })""")
        assert all(abs(n - int(checked)) < 0.001 for n in scales), scales

    p.goto(URL)
    ready()
    expect("abcd", "d")
    strokes(False)
    assert p.evaluate(
        "Array.from(list.querySelectorAll('label')).every(el => el.getBoundingClientRect().height >= 44)"
    )
    # Tap a label well outside the ring to exercise the full-row target.
    p.locator('[data-id="a"] label').tap(position={"x": 85, "y": 17})
    idle()
    expect("bcad", "ad")
    strokes(True)
    box = p.get_by_role("checkbox", name="Task b", exact=True)
    box.focus()
    p.keyboard.press("Space")
    idle()
    assert p.evaluate("document.activeElement === field('b')")
    expect("cbad", "bad")

    p.reload()
    ready()
    expect("cbad", "bad")
    box.press("Space")
    idle()
    expect("bcad", "ad")
    p.get_by_role("checkbox", name="Task a", exact=True).press("Space")
    idle()
    expect("abcd", "d")
    strokes(False)

    # Change the same checkbox during its outbound motion, then a different row.
    positions = p.evaluate("""() => {
        const row = list.firstElementChild, top = () => row.getBoundingClientRect().top;
        const start = top();
        field('a').click();
        const a = row.getAnimations().find(a => a.effect.getTiming().duration === 320);
        a.pause();
        a.currentTime = 160;
        const mid = top();
        if (!row.hasAttribute("data-check-travel") ||
            !list.hasAttribute("data-check-glide") ||
            getComputedStyle(row).backgroundColor === "rgba(0, 0, 0, 0)") {
            throw Error("Row needs an opaque moving surface");
        }
        a.currentTime = 320;
        const end = top();
        a.currentTime = 30;
        a.play();
        return [start, mid, end];
    }""")
    start, mid, end = positions
    assert start < mid < end and end - start >= 88, positions
    p.wait_for_timeout(55)
    p.evaluate("field('a').click(); field('b').click()")
    idle()
    expect("acbd", "bd")
    assert p.evaluate("""() => Array.from(list.children).every(row =>
        !row.getAnimations().length && getComputedStyle(row).transform === 'none')""")

    assert not p.locator("[data-check-travel],[data-check-glide]").count()
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    p.evaluate("field('b').click()")
    expect("abcd", "d")
    assert not p.evaluate(
        "document.getAnimations().some(a => a.playState === 'running')"
    )
    p.evaluate("checks.setCompleted(['c','a','c','missing'])")
    expect("bdca", "ca")
    p.evaluate("document.querySelector('form').reset()")
    expect("abcd", "d")
    p.evaluate("localStorage.setItem('test.tasks','invalid'); checks.restore()")
    expect("abcd", "d")
    p.evaluate("checks.destroy(); field('a').click()")
    expect("abcd", "ad")
    p.evaluate(
        "field('a').click(); window.fixed = mount({moveCompleted:false}); field('b').click()"
    )
    expect("abcd", "bd")
    p.evaluate("fixed.destroy()")

    # Denied persistent storage must leave the native interaction usable.
    p.evaluate("""() => {
        Object.defineProperty(window, 'localStorage', {
            configurable: true, get() { throw new DOMException('Denied', 'SecurityError') }
        });
        field('b').click();
        window.fallback = mount({storageKey:'denied', moveCompleted:true});
        field('a').click();
    }""")
    expect("bcad", "ad")
    p.evaluate("fallback.destroy()")
    p.emulate_media(reduced_motion="no-preference")
    p.wait_for_function("!matchMedia('(prefers-reduced-motion: reduce)').matches")
    p.evaluate("""() => {
        const cart = document.querySelector('ol');
        move(cart, () => cart.firstElementChild.remove());
    }""")
    idle()
    assert p.locator("ol li").all_inner_texts() == ["Cart B", "Cart C"]
    assert not errors, errors
    p.close()
    print(
        "PASS",
        engine,
        "checklist tap, keyboard, order, reload, reversal, motion, opt-out, storage and removal",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    engine = parser.parse_args().engine
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        try:
            run(browser, engine)
        finally:
            browser.close()
