# Expand a selected item into its detail view

For a book, listing, saved number or search result, make the next screen grow from the item the person chose. The rounded surface expands, the cover or identifier moves to its final position in focus, and the supporting text resolves from a slight blur. Back gathers everything into the same row. The list retains its query, selection and scroll offset.

Use this for spatially related list and detail screens. Keep sibling tabs independent. A quick choice belongs in [Flow](flow.md) and a short confirmation belongs in [Grow](grow.md). Reuse an existing shared-element router when it provides the behavior. One transition owns both directions.

## Connect the views

Load [detail.css](../assets/detail.css) and [detail.mjs](../assets/detail.mjs) only on routes that use them. Keep the list and an initially hidden, opaque detail panel as siblings covering the same bounded viewport, with the panel above the list. Each owns its vertical scroll. Leave the outer viewport stationary and clipped. Give the viewport behind both views a quiet tint from the current theme. It shows around the rounded outline as the list fades. Give the panel a visible Back button and an accessible name.

- Use the whole selected row or tile for the outline and one distinct feature for the eye to follow. Match the same artwork and crop, or the same single-line number with matching digit spacing. Give the destination feature a transformable box such as a block or inline-block. Reserve its final dimensions before opening.
- Put `data-detail-reveal` on a short caption or small group just below that feature. Put `data-detail-fade` on the remaining copy. Mark the toolbar with `data-detail-fade="chrome"` so it fades in after the expanding edge clears it. Use separate, non-nested wrappers with free opacity, filter and transform properties. Leave the shared feature outside them.
- Activate from the primary button's click. This preserves keyboard activation, scroll, long press and secondary actions. A pointer down on a scrolling list is too early. Keep the list inert until the return is complete.

```js
import { bindDetail } from './detail.mjs'

// The app supplies home, panel, back, listFallback, renderItem and its route state.
const offsets = new Map()
let selected = null
const transition = bindDetail(panel, {
  under: home,
  onBack(row, scrollTop) {
    offsets.set(selected.id, scrollTop)
    home.inert = false
    const target = row?.isConnected && row.dataset.id === selected.id
      ? row.querySelector('[data-open]') : null
    selected = null
    const focusTarget = target || listFallback
    focusTarget.focus({preventScroll: true})
  }
})
function showItem(row) {
  if (selected) return
  const id = row.dataset.id
  selected = {id}
  renderItem(id)
  home.inert = true
  transition.open(row, {
    from: row.querySelector('[data-feature]'),
    to: panel.querySelector('[data-feature]'),
    scrollTop: offsets.get(id) || 0,
    valid: el => el.dataset.id === id
  })
  back.focus({preventScroll: true})
}
back.onclick = () => transition.close()
```

Route Escape and [Telegram Back](telegram.md) to the topmost overlay first. When the detail is on top, use the same validated close action for both. Restore the host handler after returning. Let the app handle guards, history and data updates. Never store sensitive details in view memory. On unmount call `transition.destroy()` and release app-owned focus, inert and host state.

## Drag the same transition

If the host and OS leave the edge free, add [navigation](navigation.md#interactive-return) and route Back through the edge controller. For a vertical detail page with no conflicting controls, use the following wiring.

```js
import { bindEdgeBack } from './navigation.mjs'

if (routeAllowsEdge) panel.setAttribute('data-edge-zone', '')
const edge = bindEdgeBack(panel, {
  transition,
  enabled: () => routeAllowsEdge && !panel.hidden && !overlayOpen
})
back.onclick = () => edge.close()
// On unmount destroy edge first, then transition.
```

The edge controller drives the same shape. A short drag restores the open screen. A committed drag closes once. Do not layer a horizontal slide, page screenshot or second Back callback on top. With an existing gesture recognizer, send at most one `transition.seek(progress)` per frame, where 1 is open, then `transition.settle(commitBack)`. Send false on cancellation. Read `transition.progress` when taking over moving content.

## Motion and checks

The reference uses 380 ms to open and 310 ms to return. Width leads height slightly. The image scales uniformly and the caption follows its lower edge, even from the last row. Blur is capped at 4 px on one small block. Avoid filters on the page, long text and list rows. Geometry is measured at setup. The browser animates a rounded clip, transforms and opacity. No frame loop runs at rest.

A removed, recycled or offscreen origin falls back to a short fade. Pass a stable identity check with `valid` for virtualized rows. When a saved reading position puts the cover out of view, keep the position. Never scroll to the top to stage an effect. At [quality](performance.md) level 2 omit blur, at 3 use a fade and at 4 or with reduced motion switch immediately. Reduced transparency and forced colors remove soft focus.

Run [test_detail.py](../scripts/test_detail.py) in both engines. Inspect top and bottom selections, a scrolled return, immediate Back, interrupted edge drag, rotation and a removed favorite. At halfway there should be one sharp feature inside one rounded shape. Reject a duplicated number, a caption crossing a cover, square corners flashing at the edge, stretched type, or a return that resets the list.
