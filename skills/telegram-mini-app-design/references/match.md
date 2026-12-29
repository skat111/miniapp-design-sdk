# Matched digits

Opt in when a person scans numeric identifiers, seat numbers or reference codes. Use [match.mjs](../assets/match.mjs) and [match.css](../assets/match.css) with the optional [accent](accent.md). The helper matches ASCII digits only. Keep the product’s own locale-aware search for alphabets and other numeral systems.

```js
import { digitMatches, markDigits } from './match.mjs'
const display = '+888 1234 5678'
const query = '45'
const hits = digitMatches(display, query)
markDigits(label, display, hits, 3)
```

Pass a dedicated label with no controls inside. Rendering replaces its children. The fourth argument mutes the first three digits and their leading sign. Set `--digit-muted` to an accessible text color. The value stays a string, so the display preserves leading zeros. Filters should use the same normalized query as highlighting. Reset with an empty query. Decide whether a punctuation-only search should clear or show validation.

Ranges count digits from zero, excluding the end. In the example above the span crosses a space and both parts remain marked. Pass a known range directly for a product feature such as repeated endings. Preserve the full accessible name, use tabular digits, and carry the same marked text into [detail](detail.md). Never rely on color alone. Reveal marks only where they answer a question. For long lists, update mounted results on a query change and leave scrolling alone.

Check overlapping matches, formatted paste, leading zeros, no matches, reset, forced colors and the reverse transition. Preserve a safe copy path for the intended value.
