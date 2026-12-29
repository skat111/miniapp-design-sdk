# Collapsing search and keyboard layout

Use [viewport.mjs](../assets/viewport.mjs) and [viewport.css](../assets/viewport.css) for an app-owned, bounded viewport. Keep Telegram's native controls and gestures under host control.

## A floating search field

Use a stationary field for short lists. If only one line collapses, wrap that entire line including padding and shadow. Measure that wrapper or translate it by its own height. Keep the remaining summary anchored. Remove hidden hit areas and restore the line on focus. A fixed pixel offset based on the input height can leave clipped controls above the list. Check the settled result after scrolling down, reversing, resizing and focusing with the keyboard in both themes.

Mount the header and the scrolling panel as siblings. Let the list slide behind a stationary slot. Set the panel's initial top padding and scroll padding to the measured height of the bar including the safe inset. Keep the header out of the list flow so its transform cannot feed back into the scroll position. Set `--tma-bar-solid` to the theme's canvas color. Put the translucent material on the bar with `[data-tma-scrolled]`. The stylesheet applies blur only where content passes behind it.

```html
<main id="shell">
  <header id="tools" data-tma-header>
    <input type="search" aria-label="Поиск" enterkeyhint="search">
  </header>
  <section id="results" data-tma-key-panel aria-label="Результаты"></section>
  <nav data-tma-hide-keyboard aria-label="Разделы">...</nav>
  <button data-tma-key-action>Показать результаты</button>
</main>
```

```css
#shell { position:relative; height:100dvh; --bar:calc(64px + env(safe-area-inset-top)) }
#results { position:absolute; inset:0; overflow:auto; padding:var(--bar) 0 96px; scroll-padding:var(--bar) 0 96px }
#tools { position:absolute; inset:0 0 auto; height:var(--bar); z-index:2 }
#shell[data-tma-keyboard] #results { bottom:var(--tma-keyboard-bottom) }
[data-tma-key-action] { inset-inline:16px; min-height:48px }
```

```js
import { scrollHeader, keyboardLayout } from './viewport.mjs'
const shell = document.querySelector('#shell')
const header = scrollHeader(shell.querySelector('#results'), shell.querySelector('#tools'))
const keyboard = keyboardLayout(shell)
const input = shell.querySelector('input')
shell.querySelector('[data-tma-key-action]').onclick = () => input.blur()
input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) input.blur() }
// On a tab switch or deliberate reset after restoring scroll, call header.reset().
// At teardown call header.destroy() and keyboard.destroy().
```

A downward scroll of 28 CSS pixels hides the bar. A reversal of 10 brings it back. Tune `hideAfter` and `revealAfter` in the third argument. Small changes of direction should leave the controls steady. Keep a focused field visible. Keep essential validation and unsaved actions outside an auto-hiding header.

## Keyboard and host

- Use the existing host layout when it already resizes the page. Attach the helper to the stable app wrapper, never to the panel being resized. Leave enough scroll padding for the action. Pin only the relevant action above the keyboard and preserve the original input node, selection, draft, list position and focus.
- With a focused editor and a large drop in visible height, the helper sets `data-tma-keyboard` and computes only the part still covered. A shrinking layout can give zero extra inset. For host-owned bounds supply `{readHeight: () => currentVisibleHeight}` in CSS pixels and call `keyboard.refresh()` after host viewport changes. Avoid applying the keyboard inset twice. Hardware and floating keyboards may leave viewport height unchanged. Preserve Enter and a visible route to completion.
- A viewport change is a heuristic. Test on a real phone with rotation, predictive text, switched input language, dismissal, changing Telegram height and a physical keyboard. Use [test_viewport.py](../scripts/test_viewport.py) for simulated coverage. Do not lock scrolling, intercept OS gestures or rebuild the focused input.
