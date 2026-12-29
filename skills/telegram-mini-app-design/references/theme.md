# White and dark transitions

Keep the same content, type metrics, layout and glass geometry. On launch apply the correct palette before the first visible frame. Animate a change only after launch. Avoid adding a switch solely to demonstrate the effect.

## Connect once

Copy [theme.css](../assets/theme.css) and [theme.mjs](../assets/theme.mjs) into the app. Load the stylesheet after the base styles. Provide one existing button with an accessible name and a stable SVG element. Replace the SVG use reference inside that element when the target changes.

```js
import { themeMotion } from './theme.mjs'
const root = document.documentElement
const key = document.querySelector('#theme')
function apply(dark) {
  root.classList.toggle('dark', dark)
  key.setAttribute('aria-label', dark ? 'Включить белую тему' : 'Включить тёмную тему')
  key.querySelector('use')?.setAttribute('href', dark ? '#sun' : '#moon')
}
apply(matchMedia('(prefers-color-scheme: dark)').matches)
const palette = themeMotion(apply)
key.onclick = () => palette.toggle(key)
// On teardown remove the click handler and call palette.destroy()
```

With a [Telegram bridge](telegram.md), initialize from the host, sync native chrome in apply and route host events through `palette.set(dark)`. Maintain the product's preference rules. Use the same controller for all sources. The callback must apply the DOM state synchronously. Supply `{read: () => root.dataset.theme === 'dark'}` as a second argument when using a custom state marker.

## Motion

- Pass the pressed button to start at its center. For a collapsing menu, remember the trigger center in viewport coordinates, close the menu, then pass `{x, y}`. Avoid capturing a half-open overlay.
- The new palette spreads to the farthest corner in 460 ms. A feathered mask blends just the moving edge. The glyph turns slightly and settles. Keep text sharp and the navigation lens in place. A second press on the button reverses the running reveal. Avoid simultaneous page transitions or additional global color animations.
- With no trigger, an open dialog, a scrolled document root, limited performance or missing View Transition support, interpolate colors briefly. Scrolling a list inside the app shell retains the full reveal. Add `data-theme-surface` to custom elements that need the fallback. Reduced motion, forced colors and hidden documents apply immediately. Do not animate initial rendering or run an idle animation loop.
- The snapshots briefly cover the document. Use this on stable screens. For a live camera, rapidly changing data or continuous input, prefer the triggerless color change.

## Verify

Run `python scripts/test_theme.py` from the skill folder. Inspect both directions with the list scrolled. Tap twice and three times. Check the final label, icon, glass edges and scroll position. Confirm that a draft survives a host change and reduced motion skips the wave. Check for a white flash on a dark launch and verify in the target WebView.
