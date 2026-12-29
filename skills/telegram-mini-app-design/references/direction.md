# Art direction and pattern library

## Decide before drawing

Write a short working brief. Name the returning user's first decision, the content that answers it, what should remain anchored during an action and what should change on success. Choose a visual property the product can own. A timeline, an unusually legible route diagram, product photography or precisely aligned prices can each supply character. Choose one that survives a change of content and theme.

| Product | Composition A | Composition B | Test that decides |
| --- | --- | --- | --- |
| Personal finance | Amount with a compact transaction list | Activity ledger with running totals | Can someone distinguish available funds, pending items and the exact action before tapping? |
| Habit or task tracker | Date strip and checkable rows | Current routine with next action and collapsed remainder | Can someone check two items and undo one without hunting for a moved row? |
| Products distinguished by real images | Product gallery with a pinned filter | Compact rows with actual thumbnails and price | Do the images help distinguish items, and is the selection retained on return? |
| Numbers, usernames and other text-based rentals | A shared tariff above a list of identifiers | Per-item terms aligned next to distinguishing digits | Which facts actually change between items? Can users find the exceptions and understand the billing period? See [catalogs](catalog.md). |
| Booking or transport | Route or selected date above slots | Earliest available options with editable criteria | Are place, time, total and cancellation terms clear before commitment? |
| Dating or community | Portrait with a stable action shelf | Context-led introduction with a smaller portrait | Can users read first, skip without an accidental match and reach safety controls? |
| Music or media | Artwork anchored to persistent controls | Queue with a compact player | Can people return to the same selection and position without losing playback controls? |
| Dense team tools | Grouped lists with inline status | Search and filters above a compact table | Can someone find an exception, update it and regain their previous place? |

Use the closest pair or devise your own. Keep the underlying content, viewport, audience and primary action constant. Compare how much usable content is visible, the number of taps, the clarity of recovery and how clearly the screen belongs to this product. Avoid a forced design presentation unless requested. A short review note is sufficient.

## Patterns by decision

These are adaptation prompts based on linked Open UI guides. Follow a link for detail and inspect frames before describing a recording. Select the most relevant pair, then use [Open UI](open-ui.md) for additional constraints. The examples below are not dependencies. Keep third-party imagery and proprietary assets out of the shipped app.

| Need | Reference | Adaptation and limit |
| --- | --- | --- |
| Creation without losing position | [Things 3 (1926076783)](https://github.com/21ar/open-ui/blob/main/guides/references/1926076783/DESIGN.md) | Expand creation from the selected position, keep the previous list in view and return to the saved row. Provide a tap alternative to drag. |
| Metadata picker while typing | [Linear (1379141033)](https://github.com/21ar/open-ui/blob/main/guides/references/1379141033/DESIGN.md) | Coordinate keyboard and sheet heights. Preserve the draft, caret and selection on return. |
| Swipe between measures | [Apple Fitness (1204714484)](https://github.com/21ar/open-ui/blob/main/guides/references/1204714484/DESIGN.md) | Keep the time interval fixed while metrics change. Give every page a visible label and a tap path. |
| First use | [Apple Fitness (1300061703)](https://github.com/21ar/open-ui/blob/main/guides/references/1300061703/DESIGN.md) | Show what can be done now. Distinguish unfinished setup from pending data. Avoid perpetual motion for an idle state. |
| Photo stack | [Airbnb (1219984828)](https://github.com/21ar/open-ui/blob/main/guides/references/1219984828/DESIGN.md) | Keep the image frame stable. Change the front item without disturbing the caption or scrolling the page. |
| Immediate selection | [Airbnb (1382587954)](https://github.com/21ar/open-ui/blob/main/guides/references/1382587954/DESIGN.md) | Confirm touch immediately, show a matching skeleton only on a real wait. Keep cached content in place when possible. |
| Confirmation and removal | [Revolut (1569377563)](https://github.com/21ar/open-ui/blob/main/guides/references/1569377563/DESIGN.md) | Identify the exact item and consequence, then collapse its space once confirmed. Keep the result sober for consequential actions. |
| A milestone | [Duolingo (1731209968)](https://github.com/21ar/open-ui/blob/main/guides/references/1731209968/DESIGN.md) | Reward the transition with one detail in existing original artwork. Skip repeated celebration on reload. |
| Interactive breakdown | [Telegram (1048445775)](https://github.com/21ar/open-ui/blob/main/guides/references/1048445775/DESIGN.md) | Connect the selected segment to a changing value and readable label. Keep the geometry stable and expose a text equivalent. |
| Drag to dismiss | [Apple Music (1889105194)](https://github.com/21ar/open-ui/blob/main/guides/references/1889105194/DESIGN.md) | Move the sheet with the finger, keep its origin visible and return it on cancellation. Test conflicts with host gestures. |
| Add to cart | [Shop (1661625660)](https://github.com/21ar/open-ui/blob/main/guides/references/1661625660/DESIGN.md) | Preserve the button's dimensions while pending and update the cart after confirmation. Retain the selected variant on failure. |
| Verified state | [Uber (1778985105)](https://github.com/21ar/open-ui/blob/main/guides/references/1778985105/DESIGN.md) | Change the existing status marker in place after verification. Never animate success on an unconfirmed request. |

For a Telegram wallet flow the [Wallet product](https://wallet.tg/) is a candidate for comparing native controls, transfer summaries and navigation. Inspect a supplied screen or public reference before claiming observed behavior. Keep the review read-only.

## Remove clichés at their source

- Replace generic dashboards with the objects the user handles. If the title and art could be swapped into any category without changing meaning, reconsider the focal point.
- Prefer one legible progress representation per decision. Reserve repeated totals for a distinct moment such as final confirmation.
- Remove a decorative scene if it obscures the next actionable row on short screens. Let leading icons sit directly on a calm surface. Give glass to the controls that actually float.
- Reserve a strong filled capsule for the primary action. If seven selected controls compete with Save, distinguish them with a restrained surface and a position or mark.
- Avoid decorative entry animations that delay input, repeated vibration, simulated system bars and persistent explanatory text under obvious actions. Preserve safety, accessibility, price and error information.
