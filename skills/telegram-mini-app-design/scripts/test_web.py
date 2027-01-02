"""Browser-only glass controls on a scrollable page with native links."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"
PAGE = """<!doctype html><html lang="en" data-web-ui>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Programme</title>
  <style>
    body{margin:0;padding:16px;min-height:220vh}
    nav{margin-left:7px;max-width:95%}
    [data-web-switch] a{padding-inline:clamp(10px,2vw,24px)}
    #open{display:block;margin:260px 0 0 20px;width:110px}
    #close{width:90px}
    article{height:130vh}
  </style>
  <nav data-web-switch aria-label="Programme">
    <a tabindex="0" href="#first" aria-current="page">Today</a>
    <a tabindex="0" href="#second">Tomorrow</a>
  </nav>
  <main><section id="first">Press</section><section id="second" hidden>Paper</section>
  <button id="open" data-web-glass>Details</button></main>
  <dialog data-web-panel aria-label="Details">
    <div data-web-body>
      <button id="close" data-web-glass autofocus>Close</button>
      <article>Long programme</article>
    </div>
  </dialog></html>"""

APP = """
const nav=document.querySelector('nav'), links=[...nav.querySelectorAll('a')];
const panel=document.querySelector('dialog'), body=panel.querySelector('[data-web-body]');
const opener=document.querySelector('#open'), closer=document.querySelector('#close');
const route=()=>{
  const hash=location.hash || '#first';
  links.forEach(a=>{
    if(a.hash===hash) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
    document.querySelector(a.hash).hidden=a.hash!==hash;
  })
};
window.addEventListener('hashchange',route);
window.mount=()=>{
  window.switcher=bindWebSwitch(nav);
  window.detail=bindWebPanel(panel,()=>{ window.dismissals++; window.detail.hide() });
};
window.dismissals=0;
opener.onclick=()=>window.detail.show(opener);
closer.onclick=()=>window.detail.hide();
window.effects=()=>panel.getAnimations({subtree:true}).filter(a=>
    a.effect.pseudoElement==='::before'||a.effect.target===body);
window.canMove=(()=>{
  try {
    const test=panel.animate([{opacity:0},{opacity:1}],{pseudoElement:'::before',duration:1});
    test.cancel(); return test.effect.pseudoElement==='::before';
  } catch {return false}
})();
Object.assign(window,{nav,links,panel,body,opener,closer});
mount();
"""


def run(browser, mobile):
    p = browser.new_page(
        viewport={"width": 390 if mobile else 1280, "height": 720},
        is_mobile=mobile,
        has_touch=mobile,
        service_workers="block",
    )
    p.set_default_timeout(3900)
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    # WebKit doesn't create normal history entries for fragments on about:blank.
    p.route(
        "**/*",
        lambda route: (
            route.fulfill(body=PAGE, content_type="text/html")
            if route.request.url == "https://web.test/"
            else route.abort()
        ),
    )
    p.goto("https://web.test/")
    p.add_style_tag(content=(ASSETS / "web.css").read_text("utf8"))
    p.add_script_tag(
        type="module", content=(ASSETS / "web.mjs").read_text("utf8") + APP
    )
    p.wait_for_function("window.detail && nav.hasAttribute('data-web-ready')")
    lens = p.locator("[data-web-lens]")

    def aligned(index):
        p.wait_for_function(
            """i=>{
          const lens=nav.querySelector('[data-web-lens]');
          if(!lens || lens.hidden || lens.getAnimations().length) return false;
          const a=links[i].getBoundingClientRect(), b=lens.getBoundingClientRect();
          return ['left','top','width','height'].every(k=>Math.abs(a[k]-b[k])<1);
        }""",
            arg=index,
        )
        assert lens.count() == 1
        assert p.evaluate("links.every(a=>a.tabIndex===0 && a.hasAttribute('href'))")

    def activate(selector):
        loc = p.locator(selector)
        if mobile:
            loc.tap()
        else:
            loc.click()

    def settled(opened):
        p.wait_for_function(
            """state=>panel.open===state &&
          !panel.hasAttribute('data-web-closing') && effects().length===0""",
            arg=opened,
        )
        assert not errors, errors

    aligned(0)
    p.keyboard.press("Tab")
    assert p.evaluate("document.activeElement===links[0]")
    p.keyboard.press("Tab")
    assert p.evaluate("document.activeElement===links[1]")
    p.evaluate("""addEventListener('hashchange',()=>queueMicrotask(()=>{
      const lens=nav.querySelector('[data-web-lens]');
      const movement=lens.getAnimations()[0];
      if(!movement) return;
      movement.pause();
      movement.currentTime=movement.effect.getTiming().duration*.25;
      const center=el=>{const r=el.getBoundingClientRect();return r.left+r.width/2};
      window.midLens=[center(links[0]),center(lens),center(links[1])];
      movement.play();
    }),{once:true})""")
    p.keyboard.press("Enter")
    p.wait_for_function(
        "location.hash==='#second' && !document.querySelector('#second').hidden"
    )
    aligned(1)
    centers = p.evaluate("window.midLens")
    assert centers and centers[0] < centers[1] < centers[2], centers
    activate("nav a:first-of-type")
    p.wait_for_function(
        "location.hash==='#first' && document.querySelector('#second').hidden"
    )
    aligned(0)
    p.go_back()
    p.wait_for_function(
        "location.hash==='#second' && !document.querySelector('#second').hidden"
    )
    aligned(1)
    p.evaluate("nav.style.fontSize='19px'")
    aligned(1)

    # Seek the real glass surface partway through its motion. The hit box and
    # body typography must not stretch with it. Probe support independently.
    p.evaluate("""window.scrollTo(0,191);opener.focus({preventScroll:true});
        opener.addEventListener('click',()=>effects().forEach(a=>a.pause()),{once:true})""")
    origin = p.evaluate("scrollY")
    assert origin > 0
    p.keyboard.press("Enter")
    if p.evaluate("canMove"):
        distance = p.evaluate("""()=>{
          for (const effect of effects()) effect.currentTime=0;
          const a=opener.getBoundingClientRect(), b=panel.getBoundingClientRect();
          const from=new DOMMatrix(getComputedStyle(panel,'::before').transform);
          return Math.hypot(
            a.left+a.width/2-(b.left+b.width/2+from.e),
            a.top+a.height/2-(b.top+b.height/2+from.f)
          );
        }""")
        assert distance < 1, ("Glass should start at the actual trigger", distance)
        mid = p.evaluate("""()=>{
          const moving=effects();
          for(const a of moving){a.pause();a.currentTime=a.effect.getTiming().duration*.5}
          const sheet=getComputedStyle(panel,'::before'), text=getComputedStyle(body);
          const s=new DOMMatrix(sheet.transform), label=new DOMMatrix(text.transform);
          return [moving.length,s.a,s.d,label.a,label.d,+text.opacity,getComputedStyle(panel).transform];
        }""")
        count, x, y, tx, ty, opacity, transform = mid
        assert count == 2 and 0 < x < 1 and 0 < y < 1, mid
        assert tx == ty == 1 and transform == "none" and opacity == 0, mid
        assert p.evaluate("""()=>{
          for(const a of effects()) a.currentTime=a.effect.getTiming().duration*.75;
          const opacity=+getComputedStyle(body).opacity;
          return opacity>0 && opacity<1;
        }""")
        p.evaluate("effects().forEach(a=>a.play())")
    settled(True)
    assert p.evaluate("panel.matches(':modal') && document.activeElement===closer")
    assert p.locator("#close").is_visible()
    assert p.evaluate("body.scrollTop=137; body.scrollTop") > 100
    p.keyboard.press("Escape")
    settled(False)
    assert p.evaluate("dismissals===1 && document.activeElement===opener")
    assert p.evaluate("scrollY") == origin
    activate("#open")
    settled(True)
    assert p.evaluate("body.scrollTop") == 0
    if p.evaluate("canMove"):
        p.evaluate("""closer.addEventListener('click',()=>effects().forEach(a=>a.pause()),{once:true})""")
    activate("#close")
    if p.evaluate("canMove"):
        # No text or buttons may float outside the shrinking panel.
        assert p.evaluate("""()=>{
          const moving=effects();
          for (const a of moving) a.currentTime=32;
          const start=new DOMMatrix(getComputedStyle(panel,'::before').transform);
          const fading=+getComputedStyle(body).opacity;
          for (const a of moving) a.currentTime=108;
          const mid=new DOMMatrix(getComputedStyle(panel,'::before').transform);
          return moving.length===2 && start.d===1 && fading>0 && fading<1 &&
            mid.d<1 && +getComputedStyle(body).opacity===0;
        }""")
        p.evaluate("effects().forEach(a=>a.play())")
    settled(False)
    activate("#open")
    settled(True)
    if mobile:
        p.touchscreen.tap(3, 3)
    else:
        p.mouse.click(3, 3)
    settled(False)
    assert p.evaluate("dismissals===2")

    p.evaluate("detail.show(opener);detail.hide();detail.show(opener)")
    settled(True)
    p.evaluate("detail.hide();detail.show(opener);detail.hide()")
    settled(False)
    # Emulate an older browser ignoring pseudoElement. Never squash the whole
    # dialog, even if the glass layer cannot be animated independently.
    assert p.evaluate("""()=>{
        panel.animate=(frames,opts)=>{
          const options={...opts}; delete options.pseudoElement;
          return Element.prototype.animate.call(panel,frames,options);
        };
        detail.show(opener);
        const usable=panel.open && !effects().length &&
          getComputedStyle(panel).transform==='none' && +getComputedStyle(body).opacity===1;
        detail.hide(); delete panel.animate;
        return usable && !panel.open;
    }""")
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    # WebKit delivers the change to previously created MediaQueryLists at paint.
    p.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    assert p.evaluate("detail.show(opener);panel.open && effects().length===0")
    assert p.evaluate("detail.hide();!panel.open && !effects().length")
    activate("nav a:first-of-type")
    p.wait_for_function(
        "location.hash==='#first' && links[0].matches('[aria-current]')"
    )
    assert lens.evaluate("el=>el.getAnimations().length") == 0
    aligned(0)
    p.evaluate("detail.show(opener);detail.destroy();switcher.destroy()")
    settled(False)
    assert lens.count() == 0 and not p.evaluate("nav.hasAttribute('data-web-ready')")
    p.evaluate("mount()")
    aligned(0)
    activate("#open")
    p.keyboard.press("Escape")
    settled(False)
    assert p.evaluate("dismissals===3")
    p.evaluate("detail.destroy();switcher.destroy()")
    p.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    engine = parser.parse_args().engine
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        try:
            run(browser, False)
            run(browser, True)
        finally:
            browser.close()
    print(
        "PASS",
        engine,
        "web switch, native links, keyboard, touch, dialog, reversal, motion and remount",
    )
