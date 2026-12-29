"""Verify feedback helpers offline. Haptics use a fake Telegram bridge."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def run(browser, engine):
    p = browser.new_page(
        viewport={"width": 320, "height": 568},
        offline=True,
        has_touch=True,
        is_mobile=True,
    )
    p.set_default_timeout(2600)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_content("""<!doctype html><meta name=viewport content="width=device-width,initial-scale=1">
    <style>nav {position:fixed;bottom:15px;height:60px;width:290px}
    #save{padding:10px 24px;height:50px;border-radius:25px}svg{width:24px;height:24px}
    [data-skeleton]{display:inline-block;width:120px}</style>
    <button id=save><span>Сохранить</span></button>
    <button aria-expanded="true"><svg viewBox="0 0 24 24"><path d="M3 10 L9 16 L21 3"/></svg></button>
    <div id=list><span data-skeleton>Text</span></div>
    <div id=slot></div><nav></nav>""")
    p.add_style_tag(content=(ASSETS / "feedback.css").read_text("utf8"))
    p.add_script_tag(
        type="module",
        content=(ASSETS / "telegram/bridge.mjs").read_text("utf8")
        + "\n"
        + (ASSETS / "feedback.mjs").read_text("utf8")
        + """
    const sdk={platform:"ios",isVersionAtLeast:()=>true,HapticFeedback:{
      selectionChanged(){events.push('selection')},notificationOccurred(x){events.push(x)}}}
    window.events=[];window.enabled=false;
    const mock=telegramUI({Telegram:{WebApp:sdk}});
    window.pulse=haptics(mock,()=>enabled);
    window.testIcon=kind=>animateIcon(document.querySelector('[aria-expanded] svg'),kind);
    window.action=actionButton(save,{pulse,delay:35,settle:600});
    window.loading=delayedSkeleton(list,{delay:40});
    window.toast=undoToast(slot,{dock:document.querySelector("nav"),duration:800});
    window.show=()=>toast.show('Удалено из избранного',()=>events.push("undo"));
    haptics(telegramUI({}),true)("selection");
    pulse("selection");
    """,
    )
    p.wait_for_function("!!window.toast")
    assert p.evaluate("events.length===0")
    p.evaluate("enabled=true;pulse('selection');pulse('selection')")
    assert p.evaluate("events") == ["selection"]
    for k in ("heart", "gear", "check", "chevron"):
        p.evaluate("k=>testIcon(k)", k)
    assert p.evaluate(
        """document.querySelector('[aria-expanded] svg').style.transform==='rotate(180deg)'"""
    )
    save = p.locator("#save")
    box = save.bounding_box()
    p.evaluate("()=>{window.pending=action.run(()=>new Promise(r=>window.finish=r))}")
    p.wait_for_selector("[data-tma-action=busy]")
    assert save.bounding_box() == box
    assert not p.evaluate("action.run(()=>events.push('duplicate'))")
    p.wait_for_timeout(90)
    p.evaluate("finish()")
    assert p.evaluate("pending")
    assert p.evaluate("save.dataset.tmaAction==='success'&&events.at(-1)==='success'")
    assert save.bounding_box() == box
    # Ignore a second activation until the success indicator clears.
    assert not p.evaluate("action.run(()=>events.push('duplicate'))")
    assert p.evaluate("!events.includes('duplicate')")
    p.wait_for_function("!save.hasAttribute('aria-disabled')")
    p.evaluate("()=>{action.run(()=>new Promise(r=>window.finish=r))}")
    p.wait_for_timeout(670)
    assert p.evaluate(
        "save.dataset.tmaAction==='busy' && save.getAttribute('aria-busy')==='true'"
    )
    p.evaluate("action.cancel()")
    p.wait_for_timeout(90)
    assert not p.evaluate("action.run(()=>Promise.reject(new Error('test')))")
    assert p.evaluate("save.dataset.tmaAction==='error'&&events.at(-1)==='error'")
    p.evaluate("""()=>{action.cancel();action.run(signal=>new Promise(r=>{
      signal.onabort=()=>r(()=>events.push('stale'))
    }));action.cancel()}""")
    assert p.evaluate(
        "!save.dataset.tmaAction&&!save.hasAttribute('aria-disabled')&&!events.includes('stale')"
    )
    box = p.locator("#list").bounding_box()
    p.evaluate("""()=>{loading.run(()=>new Promise(r=>window.older=r))}""")
    p.wait_for_selector("[data-tma-loading=busy]")
    assert p.locator("#list").bounding_box() == box
    assert p.evaluate(
        "loading.run(async()=>()=>list.firstElementChild.textContent='Latest')"
    )
    p.evaluate("older(()=>list.textContent='Stale')")
    assert p.evaluate("list.textContent==='Latest'&&!list.hasAttribute('aria-busy')")
    p.evaluate("show()")
    p.wait_for_timeout(220)
    toast = p.locator("#slot")
    box = toast.bounding_box()
    assert box["height"] + box["y"] < p.locator("nav").bounding_box()["y"]
    x, y = box["x"] + 22, box["y"] + 24
    p.mouse.move(x, y)
    p.mouse.down()
    p.wait_for_timeout(850)
    assert toast.is_visible()
    p.mouse.up()
    p.locator("#slot button").click()
    p.wait_for_selector("#slot", state="hidden")
    assert p.evaluate("events.filter(e=>e==='undo').length===1")
    p.evaluate("show()")
    p.wait_for_timeout(220)
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x + 140, y)
    p.mouse.up()
    p.wait_for_selector("#slot", state="hidden", timeout=550)
    p.evaluate("show()")
    p.wait_for_timeout(220)
    undo = p.locator("#slot button").bounding_box()
    p.mouse.move(undo["x"] + 10, undo["y"] + 20)
    p.mouse.down()
    p.evaluate("show()")
    p.mouse.up()
    assert p.evaluate("events.filter(e=>e==='undo').length===1")
    p.evaluate("toast.dismiss()")
    p.wait_for_selector("#slot", state="hidden")
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    p.evaluate("testIcon('gear');show()")
    assert p.evaluate("document.getAnimations().length===0")
    p.wait_for_selector("#slot", state="hidden")
    p.evaluate("action.destroy();loading.destroy();toast.destroy()")
    assert p.evaluate(
        "!document.querySelector('.tma-result,.tma-action-status,.tma-toast')"
    )
    assert not errors, errors
    p.close()
    print(
        "PASS",
        engine,
        "icons, simulated haptics and opt-out, async feedback, stale updates, no layout shift, toast hold, undo, swipe, timeout and reduced motion",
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
