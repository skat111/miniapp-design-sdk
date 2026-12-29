# Dock, return and view memory

Use [navigation.css](../assets/navigation.css) and the independent ES exports in [navigation.mjs](../assets/navigation.mjs) when the application owns the controls. Keep the project's router, state and [Telegram bridge](telegram.md) authoritative. Existing native or React glass tabs should have a single gesture owner.

## Drag the lens

Each tab and its labelled panel stay mounted. Give the panel a bounded height, vertical scrolling and padding to clear floating controls. Style the capsule position, glass material, glyphs and labels following [glass.md](glass.md). Set `--dock-pad` to a single uniform padding and optionally override `--dock-fill`. Keep the tab slots equal and stationary. Use actual tab buttons with names and outline/solid states.

```html
<section role="tabpanel" id="list" aria-labelledby="browse">...</section>
<section role="tabpanel" id="saved" aria-labelledby="stars" hidden>...</section>
<section role="tabpanel" id="mine" aria-labelledby="owned" hidden>...</section>
<nav id="dock" role="tablist" aria-label="Разделы">
  <i data-dock-lens aria-hidden="true"></i>
  <button type="button" role="tab" id="browse" aria-controls="list" aria-selected="true">Маркет</button>
  <button type="button" role="tab" id="stars" aria-controls="saved">Избранное</button>
  <button type="button" role="tab" id="owned" aria-controls="mine">Мои номера</button>
</nav>
```

```js
import { bindDock, bindEdgeBack } from './navigation.mjs'
const dock = bindDock(document.querySelector('#dock'), {
  onChange(index, previous) { /* sync route and optional selection feedback once */ },
  onRepeat(index) { /* already scrolling to top, reveal the search controls */ }
})
```

- A press enlarges the selected lens. Horizontal motion stretches it with speed. Crossing labels previews the position only. Release over a new tab to commit once. Cancel, drag outside or turn vertically to return. Arrow keys, Home and End skip disabled tabs.
- `dock.select(index)` navigates by zero-based index. Repeating the current selection scrolls its panel to the top. Check `dock.index` before synchronizing from a router to avoid a spurious repeat. Call `dock.destroy()` on teardown.
- Keep filters, search text, selected dates and drafts in the corresponding panel or per-view model. Restore the exact position on return. On a shared toolbar, save the outgoing state by stable tab ID and render the incoming state in `onChange`. Reset scroll after an intentional query change. Do not mount an entire hidden dataset to preserve a position. For virtual lists store a visible row key and offset per view and query, restore after rows mount, then recover focus without scrolling. Clear state on account changes. Never persist credentials or payment fields.

## Interactive return

For an item opened from a catalog, library or results list, use [the selected item's transition](detail.md#drag-the-same-transition). Pass it to `bindEdgeBack` as `transition`. Its own `onBack` handles completion. This replaces the slide and parallax below. Use the slide for child screens with no corresponding item.

Use sibling layers in a clipped viewport. The full-screen detail covers its previous view, which stays mounted and inert. Give each a dedicated wrapper with a free CSS translate property. Keep a visible Back action and support Telegram Back. Edge swipes are off by default. Enable only on a child route where the host, OS and horizontal controls leave the leading edge free.

```js
// A vertical-only detail page can accept horizontal swipes.
// In a mixed layout put data-edge-zone only on a dedicated narrow strip.
if (routeAllowsEdge) detail.setAttribute('data-edge-zone', '')
const back = bindEdgeBack(detail, {
  under: previousView,
  enabled: () => routeAllowsEdge && !draftIsDirty && !overlayOpen,
  onBack() {
    detail.hidden = true
    previousView.inert = false
    opener.focus({preventScroll: true})
  }
})
// Route the app's validated Back action to back.close().
// On another route change call back.cancel(), then back.destroy() at teardown.
```

A horizontal pull from the first 24 CSS pixels on the left moves both layers. Pass `edge` to adjust the strip. A short pull springs back. A long pull or quick flick completes unless reversed. The app owns any unsaved-change guard before calling `close()`. Mark carousel, selectable or conflicting areas with `data-no-back`. Inputs, buttons, links and `data-copy` are already excluded. Keep vertical scrolling native. Do not disable host gestures globally. Use the visible Back control alone where the host takes this gesture.

The `data-edge-zone` CSS rule keeps vertical scrolling and pinch zoom available while reserving horizontal movement for this gesture. Apply the attribute before the gesture starts, only in safe areas. Remove it when the host reclaims the edge or the controller is destroyed. Keep native horizontal controls outside that area.

Only the latest pointer position is drawn per frame. Reduced motion keeps the commands and skips travel. Run `python scripts/test_navigation.py` from the skill folder. Verify real-device handoff separately, including OS edges, interrupted drags, keyboard focus, saved filters and last-row reachability.
