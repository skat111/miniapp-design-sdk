# An accent in two themes

Choose one recognizable accent family for a purpose. A quiet inventory can use a saturated selection and search highlights. In a gallery the covers may already supply all the color. Keep glass over busy imagery legible and neutral. Never sample a random hue from each item to recolor the navigation.

## Decide what deserves attention

1. Name the first decision. Give its most important visible action the strongest emphasis. Some screens need no filled button.
2. Echo the accent sparingly in the content. Highlight the exact matching digits of a search, a selected date or the active path on a map. Leave unrelated icons and repeated rows quiet.
3. Pair selection with a check, underline, changed icon shape or explicit text. Keep the corresponding accessible state. Reserve destructive and error cues for their own meanings.
4. Choose related light and dark values for the same identity. Respect the project's palette, [brand marks](brand-marks.md) and host preferences. A service logo can keep its own color.

## Optional helper

Copy [accent.css](../assets/accent.css) and [accent.mjs](../assets/accent.mjs). Load the CSS after the base component styles. Call the helper synchronously in the existing [theme callback](theme.md), including first paint. The two example blues are illustrative. Pick a pair that belongs to the product.

```js
import { applyAccent } from './accent.mjs'

function apply(dark) {
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  applyAccent(root, dark ? '#8db6ff' : '#2158df', { dark })
}
```

The helper sets `data-accent` and four custom properties on the scope. Opt in on individual descendants. These are independent examples from different screens.

```html
<mark data-accent-role="soft">42</mark>
<button data-accent-role="ink" aria-pressed="true">В избранном</button>
<button data-accent-role="fill">Сохранить расчёт</button>
```

Use `--accent-ink` on the canvas or `--accent-soft`. Pair `--accent-fill` with `--accent-on-fill` on a solid action. For an existing design system, `accentPalette(seed, options)` returns `{ ink, soft, fill, onFill }` without touching the DOM. Both functions take opaque six-digit hex colors. Validate optional Telegram colors before use and supply a product fallback. Invalid input throws a TypeError.

## Check the actual surface

The default canvas is white or #09090B. For another opaque surface pass `{ dark, canvas: '#f6f7fa' }`. The helper adjusts colors toward black or white to target 4.5:1 for text pairs and 3:1 for the fill against that canvas. Check the resulting hue, especially for vivid yellow and dark blue. A handpicked alternate seed can preserve more character.

On glass, photographs and overlays, the visible background varies. Inspect both themes during scroll, selection and press. Use a solid backing wherever needed. Check keyboard focus, forced colors and reduced transparency. With color removed the selected state and action must remain identifiable. Run [test_accent.py](../scripts/test_accent.py) for the offline palette and CSS checks.
