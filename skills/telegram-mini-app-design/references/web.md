# Apple-inspired controls for websites

Open the [wide and compact study](website-layout.jpg) and [interaction study](website-interactions.jpg) for a new design or a substantial redesign. Check both the page and the path through it. Keep one design language across web and Telegram. The browser owns links, scrolling, zoom, focus, history and tab behavior.

## Build a coherent screen

- Use the existing identity and content. Default to white and near-black surfaces with a clear foreground, quiet secondary text, fine separators and one restrained active color. Preserve real product colors, photography and important status colors. Let branding live in the material itself. Keep decoration out of the visitor's way.
- Use the system face on Apple devices and a Cyrillic-capable fallback such as the bundled [Onest](../assets/fonts/Onest.woff2) with its [license](../assets/fonts/OFL.txt). Start with a heading around 44–56 px on desktop and 28–36 px on phone, body 16–19 px, comfortable leading, moderate semibold emphasis and tabular digits where values align. Adapt to the product. Zoom and long translations must still fit. Check glyphs and line endings with the real font.
- Give the visitor useful content and a next step in the first view. On desktop give decisions room to sit side by side. Keep related rows aligned and visually light. On phones regroup around the task. Avoid a wall of identical cards, an oversized poster, tinted page backgrounds, generic abstract art, pill-shaped captions and fake proofs of quality. Introduce a hero only for a subject that benefits. An image or object must explain or identify the actual offering.
- Give a real navigation or action surface the strongest material. Use a translucent edge, a small contact shadow and enough contrast over moving content. Keep labels and row artwork sharp. When several controls form one group, give them a common base with one moving selection. Avoid per-row blur and nested glass panes. Never animate a page-wide blur. If competing text distracts behind an open modal on a small screen, use one light, fixed backdrop blur over the locked page with a dim-only fallback. Keep focus rings and solid fallbacks.
- Build the primary interaction while composing the first view. A selected control, an opened item and the way back should belong to the same design. A relevant single transition is sufficient on a simple site. Never add decorative buttons or unrelated motion to fill a checklist.

## Select the behavior

| Existing task | Browser implementation |
| --- | --- |
| A small set of related filters or peer views | Move the glass lens between stable choices using `bindWebSwitch`. Update a genuine link's `aria-current` or a button's `aria-pressed` in the site's own state. |
| Search, sort or compact options | Use [Flow](flow.md) to expand from the exact button and reverse to it. Keep `data-flow="tap"` inside scrolling content. Leave frequent editing directly available. |
| An item opens a short detail | Use `bindWebPanel` below. Keep its title, thumbnail and relationship to the source clear. Use a native route and shared artwork for a substantial detail page. Preserve modified clicks, direct entry, Back, Forward and focus. |
| A commitment or multistep edit | Use [Grow](grow.md) when a short review benefits from keeping the action in place. Keep complex work on its own page. |
| A saved item, selection or theme changes | Update the actual state first. Reuse [animateIcon](feedback.md) once for an affected glyph and [themeMotion](theme.md) for a manual white/dark switch. Keep a working nonanimated path. Skip host haptics. |
| A preference, range or neighboring media controls | Keep the native input for [Lens](lens.md). Use [Drops](drops.md) for neighboring media tools when that gesture is useful. |

Choose the smallest set the page needs. Reuse equivalent existing components. Keep the stronger glass on capable devices, limit animations to active gestures and settle to a static render. Test with reduced motion, reduced transparency and a keyboard. For a route that changes the document, preserve its real URL and let the browser navigate when the enhancement is missing.

## Drop-in browser kit

Copy [web.css](../assets/web.css) and [web.mjs](../assets/web.mjs) together, or adapt their tokens and behavior to the existing framework. No Telegram, build tool or third-party dependency is required. Put `data-web-ui` on the document element and set `class="dark"` on it for the dark palette. Buttons inherit the host's reset and typography. Set a real app background and use `data-web-glass` on the relevant controls. Include an accessible name for an icon-only action.

```html
<link rel="stylesheet" href="./web.css">
<nav data-web-switch aria-label="День фестиваля">
  <a href="#sat" aria-current="date">16 мая</a>
  <a href="#sun">17 мая</a>
</nav>
<section id="sat"><h2>16 мая</h2></section>
<section id="sun"><h2>17 мая</h2></section>
<button type="button" id="open" data-web-glass>О фестивале</button>
<dialog data-web-panel aria-labelledby="about">
  <div data-web-body>
    <h2 id="about">Фестиваль независимой графики</h2>
    <p>16 и 17 мая в Казани.</p>
    <button type="button" id="close" autofocus>Готово</button>
  </div>
</dialog>
<script type="module">
  import { bindWebSwitch, bindWebPanel } from './web.mjs'
  const nav = document.querySelector('[data-web-switch]')
  const lens = bindWebSwitch(nav)
  function sync() {
    const current = location.hash === '#sun' ? '#sun' : '#sat'
    for (const link of nav.querySelectorAll('a')) {
      if (link.hash === current) link.setAttribute('aria-current', 'date')
      else link.removeAttribute('aria-current')
    }
  }
  sync()
  window.addEventListener('hashchange', sync)
  const open = document.querySelector('#open')
  const panel = bindWebPanel(document.querySelector('dialog'), () => panel.hide())
  open.onclick = () => panel.show(open)
  document.querySelector('#close').onclick = () => panel.hide()
</script>
```

The lens follows changes to `aria-current`, `aria-selected` and `aria-pressed`, including browser history. The caller owns those attributes and the underlying content. Keep choices as direct children. Call `lens.refresh()` after an external position change. When replacing the choices destroy the old binding and bind once to the new nodes.

The example dialog is local information. For linkable content keep the list link and a matching target, render the detail from route state, then call `panel.show(source)`. Route Escape, outside click and a visible close action through the same dismissal function. On a direct visit without a previous listing restore a known local route. Let the router call `panel.hide()` when the state changes. When the source disappears return focus to a surviving control. To carry an image between views, give the same visible `img` in source and destination `data-web-focal` with a matching URL, aspect ratio and crop. The body must remain scrollable at large text sizes.

On unmount remove application listeners, call `lens.destroy()` and `panel.destroy()`. The helpers release their own observers and animations. Run the [component tests](../scripts/test_web.py) and [website review](website-checks.md).
