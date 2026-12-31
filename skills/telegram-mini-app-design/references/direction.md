# Art direction and pattern library

## Decide before drawing

Start with an ordinary iOS or Telegram interaction. In a number search, preserve grouping and softly mark the entered sequence until the query is cleared. In a reading app, let covers provide color and reopen a book at the last line. In a tracker, make the next check immediately reachable. Keep this brief internal. New categories, illustrations, charts and custom gestures need a task or product requirement.

### Reference pass

For a significant visual choice, start with the actual product, supplied examples and [offline studies](composition.md). When a question remains and online research is allowed, compare a similar mobile task in [Mobbin](https://mobbin.com/) or [Refero](https://refero.design/), a different composition in [Layers](https://layers.to/) or an interaction in [Open UI](open-ui.md). Consult [Apple branding](https://developer.apple.com/design/human-interface-guidelines/branding) for emphasis and [Telegram](telegram.md) for host constraints.

Record the exact reference, a visible decision worth borrowing and a limitation. Inspect the screen or frames before drawing conclusions about appearance. A gallery homepage is only a starting point. Do not copy another product’s identity, assets or screen. Respect an offline request, login walls and missing access. Fall back to the project, supplied screenshots and the alternatives below without pretending to have seen an external design. Keep small fixes local.

### Compare compositions

Name the first decision, the content that answers it, what should remain anchored and what should change on success. Compare the leanest useful start with an alternative that addresses a real constraint. A different arrangement of the same controls is enough. Never add features just to make the options look different.

| Product | Composition A | Composition B | Test that decides |
| --- | --- | --- | --- |
| Personal finance | Amount with a compact transaction list | Activity ledger with running totals | Can someone distinguish available funds, pending items and the exact action before tapping? |
| Habit or task tracker | Date strip and checkable rows | Current routine with next action and collapsed remainder | Can someone find the newly checked item at the start of the completed block and undo it without losing their place? |
| Products distinguished by real images | Product gallery with a pinned filter | Compact rows with actual thumbnails and price | Do the images help distinguish items, and is the selection retained on return? |
| Numbers, usernames and other text-based rentals | A shared tariff above a list of identifiers | Per-item terms aligned next to distinguishing digits | Which facts actually change between items? Can users find the exceptions and understand the billing period? See [catalogs](catalog.md). |
| Booking or transport | Route or selected date above slots | Earliest available options with editable criteria | Are place, time, total and cancellation terms clear before commitment? |
| Dating or community | Portrait with a stable action shelf | Context-led introduction with a smaller portrait | Can users read first, skip without an accidental match and reach safety controls? |
| Music or media | Artwork anchored to persistent controls | Queue with a compact player | Can people return to the same selection and position without losing playback controls? |
| Dense team tools | Grouped lists with inline status | Search and filters above a compact table | Can someone find an exception, update it and regain their previous place? |

Use the closest pair or devise your own. Keep the underlying content, viewport, audience and primary action constant. Compare how much usable content is visible, the number of taps, the clarity of recovery and how clearly the screen belongs to this product. Avoid a forced design presentation unless requested. A short review note is sufficient.

## Identity check

Compare the two candidates at phone scale using the same real content. Look at the actual screenshots.

1. What can someone do immediately? If decorative sections or a large chart push the action down, open on the actionable content. Keep history and analytics available when needed.
2. Do floating controls help? Preserve recognizable navigation and gestures. Keep one clear layer over the content. Remove redundant capsules, shadows and extra rows of filters.
3. Which state or action deserves [color](accent.md)? Calm surrounding text, icons and repeated rows. Keep an unfiltered list free of automatic highlights. Reserve underlines for genuine links.
4. Would the selection, total, status and recovery still be understandable with color and motion removed? Use a second cue and verify contrast on the real surface.
5. Does an action keep the person oriented? Preserve the matched sequence in detail, a book’s reading position or the exact row after a check. Avoid repetitive celebrations.

When both versions work, preserve the one with clearer grouping and easier recovery. Break a tie in favor of useful content and fewer competing controls. An extra row has little value if people lose the relationship between a price and its item. Preserve the product’s existing familiarity. Record the reason and any missing verification. A visual judgment has no automatic passing score.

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
