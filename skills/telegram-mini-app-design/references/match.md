# Matched digits

Opt in when a person scans numeric identifiers, seat numbers or reference codes. Use [match.mjs](../assets/match.mjs) and [match.css](../assets/match.css) with the optional [accent](accent.md). The helper matches ASCII digits only. Keep the product’s own locale-aware search for alphabets and other numeral systems.

```js
import { digitMatches, markDigits } from './match.mjs'
const display = '+888 1234 5678'
const query = '45'
const hits = digitMatches(display, query, 3)
markDigits(label, display, hits, 3)
```

The optional third argument of `digitMatches` skips a fixed prefix, here three digits. An 8 typed alone can only match inside the variable digits. A full pasted value with the same prefix also works. Omit the argument when the entire identifier is searchable. Decide explicitly how a query containing only the prefix resets the search.

Pass a dedicated label with no controls inside. Rendering replaces its children. The fourth argument mutes the first three digits and their leading sign. Set `--digit-muted` to an accessible text color. The value stays a string, so the display preserves leading zeros. Filters should use the same normalized query as highlighting. Reset with an empty query. Decide whether a punctuation-only search should clear or show validation.

Ranges count digits from zero, excluding the end. In the example above the match crosses a space and both parts remain marked. Only mark an active query or an explicitly requested, selected pattern. Restore the entire unmarked string when cleared. Keep full accessible names and stable tabular digits. A soft rounded background distinguishes the run. Reserve link styling for links. Use the same query state in [detail](detail.md). For long lists, update mounted results on query changes and leave scrolling alone.

Check overlapping matches, formatted paste, leading zeros, no matches, reset, forced colors and the reverse transition. Preserve a safe copy path for the intended value.
