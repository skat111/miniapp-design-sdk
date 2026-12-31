# An accent in two themes

Use a small amount of color to clarify a specific state or action. A glass lens, a check or an outline may already communicate selection. Keep the rest quiet. Let covers, photographs and verified service marks retain their own colors.

## Match the colors across a flow

Set the canvas, text, secondary text, divider and glass from one family of neutrals. Choose one intentional accent. Define its foreground, selected surface, strong fill and on-fill as pairs for white and dark. A product can retain recognizable brand marks, required safety cues and existing semantic colors. Keep controls around them quiet.

Review a populated list, its detail, a selected state and the return screen side by side. Keep the accent tied to the same meaning on each. A link and selected date can share an interaction color when shape distinguishes them. Avoid that color on static headings or passive status. If the interface is gray and the next step hard to find, try a distinct foreground on the interactive control or one filled action. Leave content at full readable contrast. A blue lens, pink heart, green check and gold mark all fighting for attention is a reason to simplify. Try a neutral lens and a filled heart in the current text color. A warm [checklist](checklist.md) can pair amber checks with a neutral date selector. The example hue is optional. When an element uses a strong accent already, reinforce it with shape or text before introducing another hue.

Inspect the glyph against the fill and the ring against the surrounding surface. Verify soft, pressed, disabled and selected states on the actual composite background. Check in gray and forced colors. Restore native controls under forced colors where practical. Respect existing user palettes and avoid tinting the canvas just to show a theme.

## Decide what deserves attention

1. Name the first decision. Give its most important visible action the strongest emphasis. Some screens need no filled button.
2. Pick the most useful emphasis in context. A selected date or the primary action can lead. Avoid repeating a color on the heading, value, icon, prefix and selection at once. Keep search results plain until someone enters a query.
3. Pair selection with a check, changed icon shape, position or explicit text. Keep the accessible state synchronized. Reserve destructive and error cues for their own meanings.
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
