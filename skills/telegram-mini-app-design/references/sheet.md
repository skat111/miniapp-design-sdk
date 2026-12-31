# Floating bottom sheets

Use a persistent sheet above a map, photo or workspace when the user needs to keep comparing what is underneath. Use a modal sheet for a cart, extended filters or a booking with several choices. The first position shows the selected place, price and one action. Drag up to compare details. At the top the sheet is an opaque page with its own scrolling content.

For a short confirmation use [Grow](grow.md), for a few choices use [Flow](flow.md), and for a list item that leads to a separate screen use [Detail](detail.md). Never stack two gesture controllers on the same panel.

## Structure

Copy [sheet.css](../assets/sheet.css) and [sheet.mjs](../assets/sheet.mjs) to the project. Give the stage a bounded height and `position: relative`. Keep the persistent underlay inside the stage as a sibling of the track. Only the visible card catches input on the track, so the map stays stationary and tappable above it. A native dialog owns focus and blocks interaction behind a modal sheet.

```html
<section data-sheet id="places" aria-labelledby="place">
  <div data-sheet-under><!-- Map, photo or preview with real controls --></div>
  <div data-sheet-track>
    <div data-sheet-card>
      <button type="button" data-sheet-grip></button>
      <div data-sheet-body>
        <h2 id="place">Липовый парк</h2>
        <button id="choose" aria-haspopup="dialog">Выбрать время</button>
        <!-- Place details and alternative courts -->
      </div>
    </div>
  </div>
</section>
<dialog data-sheet id="times" aria-labelledby="schedule">
  <div data-sheet-track>
    <div data-sheet-card>
      <button type="button" data-sheet-grip></button>
      <div data-sheet-body>
        <h2 id="schedule">Время игры</h2>
        <!-- Dates, time slots, total and a separate confirmation -->
      </div>
    </div>
  </div>
</dialog>
```

```js
import { bindSheet } from './sheet.mjs'

const places = document.querySelector('#places')
const times = document.querySelector('#times')
// host is the app's existing telegramUI() adapter.
let release = () => {}
function syncBack() {
  release()
  release = host.back(times.open || base.state !== 'low' ? back : null)
}
const base = bindSheet(places, {onChange: syncBack})
const picker = bindSheet(times, {onChange: syncBack})
document.querySelector('#choose').onclick = event => {
  // Open the long schedule at full height so scrolling needs no preliminary drag.
  picker.open('full', event.currentTarget)
  syncBack()
}
// In the single host Back dispatcher, after any higher layer:
function back() {
  return picker.back() || base.back()
}
// Call picker.close() on successful submission.
// On route teardown call release(), picker.destroy() and base.destroy().
```

## Interaction contract

- The base starts at `low`. A grip tap advances to `mid`, then `full`, then returns to the bottom. Arrow keys move one stop. Home and End reach the endpoints. Back steps down and returns false at the lowest position. The persistent panel never disappears.
- The modal starts `closed`. Open at `mid` or `full` and pass the actual opener. A downward throw to zero, grip tap, outside click, Escape or Back dismisses it. Keep the 36 × 4 px handle 7 px from the edge inside a 44 px button. Omit a corner X. Keep a direct confirmation action separate from any drag.
- `to(name)` moves to a stop. `state` is the last settled name. `onChange(name)` runs after a change, once per stop reached. Set up [Telegram Back](telegram.md) immediately after opening and update it on each change. Route Escape through one owner. A native dialog already handles cancel.
- Pass `canDismiss: () => !saving` for a synchronous veto. If a draft needs review, keep it in application state, veto dismissal and request confirmation through the app. A successful response may then allow closing. Save no sensitive form data. Localize `labels: {expand, collapse, close}` for other languages.
- Keep the header easy to grab. Reserve `data-no-sheet-drag` for conflicting desktop gestures and `data-copy` for useful selectable content. Touch uses native scrolling, snap points and momentum. A passive velocity sample helps short decisive throws. Scrolling the body starts only at full height. Return the body to the beginning before dragging down from its content. A separate pull on the grip can always lower the sheet.
- Preserve host gestures by default. If Telegram competes with downward drags, optionally pass `holdSwipes`, a function that acquires the app's shared host swipe lock and returns its release callback. Check SDK support and preserve the original setting. The controller releases on touch end, cancellation, backgrounding and teardown. Keep the grip operable without swiping.

## Appearance and stops

Set properties on the sheet itself. Defaults include `--sheet-low: 176px`, `--sheet-mid: 52%`, `--sheet-gap: 10px`, `--sheet-corner: 38px` and `--sheet-blur: 24px`. The middle height is a visible fraction of the available track. Keep bottom safe space within reach. Use `--sheet-top` and `--sheet-bottom` to apply the host's resolved insets once. Account for the [keyboard](viewport.md) on input-heavy screens. Call `refresh()` after changing the stop sizes. On desktop cap a persistent track with `width: min(100%, 500px); margin-inline: auto` and keep the underlay wide.

For additional stops place one element per intermediate position immediately inside the track before the card. They replace the default midpoint. Give them distinct names and increasing visible heights that fit even the shortest viewport. The endpoints are automatic.

```html
<i data-sheet-stop="mid" style="--at:56%" aria-hidden="true"></i>
<i data-sheet-stop="more" style="--at:76%" aria-hidden="true"></i>
```

The read-only progress variable `--sheet-open` goes from 0 to 1. The gap, corners and translucency disappear as it approaches 1. The text keeps a fixed width. Use one backdrop surface behind the visible area. Use a denser tint when the background contains text. Full expansion, low quality, forced colors and reduced transparency use an opaque surface. Reduced motion skips programmatic travel. No frames are scheduled at rest.

## Verify

Run [test_sheet.py](../scripts/test_sheet.py) with Chromium and WebKit. Test the lowest position, middle, full height and return. Check grip, background taps, a held finger, cancellation, fast and slow releases, the last control, wheel, focus return, rotation and a vetoed dismissal. Capture both themes over a patterned backdrop. Inspect the bottom corners between stops. Verify competing swipes, safe areas and keyboard on real Telegram devices separately.
