---
name: telegram-mini-app-design
description: Build, design, restyle, optimize or audit a Telegram Mini App, TMA or Telegram Web App. Use for requests in English or Russian about Telegram UI, мини-апп, миниапп для ТГ, mobile WebView design, layout, glass controls, gestures, themes and scrolling performance. Skip chat-only bots, backend-only work and unrelated websites.
---

# Telegram Mini App Design

Create an app someone can recognize, operate and return to in Telegram. Default to familiar iOS and Telegram behavior, expressive content, quiet glass and selective color. Keep the requested features, language, brand and existing stack. Resolve links from their containing file and use absolute paths for bundled tools. Work in the user's project. The installed skill stands alone.

## Start with the task

For a new screen or redesign, read [composition and visual examples](references/composition.md) first. Use the closest [product pattern](references/products.md). For an existing UI, inspect the real flow and components before changing them. For a small fix, limit the pass to the affected states. For an audit, inspect the rendered flow and report concrete findings without editing unless requested.

1. Choose one real scenario. Identify what the person needs to recognize, what varies across choices, what tapping changes and how to get back. Use an ordinary case and a difficult case with realistic content. Keep this work internal.
2. Design the first useful view and its outcome together. Show the facts that change a decision near each other. Put the action beside its object or in a reachable, stable position. Keep a selection, draft or successful result findable after transient feedback ends. Preserve a clear route to change or undo it.
3. For substantial work, compare [two arrangements](references/direction.md#compare-compositions) at the same phone width with the same data. The current build can serve as one. Change a meaningful variable such as grouping, density or where a choice happens. Pick the version that best supports recognition, action and recovery. Remove ornamental work before sacrificing context. Build and verify the chosen flow.

## Compose a recognizable interface

- Make the subject visually specific. Let time, price, artwork, a map, a sentence or a useful control lead according to the task. Use scale, alignment, proximity and negative space to separate groups. A repeated list is right for comparing peers. A focused task or image-led collection needs its own composition. Follow [type, spacing and optical checks](references/craft.md). Check the actual font and language.
- Use only white and dark themes. Choose [one coherent accent family](references/accent.md) for the product. Make the active state and most likely action recognizable, give secondary actions less emphasis, and retain meaningful artwork, brand marks and semantic colors. Support host theme changes and a [soft reveal](references/theme.md) for any manual switch. Keep theme controls out of the way.
- Use [Liquid Glass, Heroicons and edge blur](references/glass.md) for controls and floating navigation. Let the content remain sharp. Keep full-quality glass on iPhones and capable hardware. Adapt cost to measured load and accessibility preferences. Reserve a bottom capsule with a moving selection for real peer destinations. Omit a title that repeats the selected tab, retain context and accessible names.
- Write [precise product copy](references/deslop-ui.md). Check localized dates, abbreviations, units and plural forms on screen. Never use the middle dot U+00B7 anywhere in authored UI, including localization, entities, CSS, escapes or accessible text. Separate facts with layout or natural language. Do not substitute a decorative bullet. Preserve user data.
- In [catalogs and rentals](references/catalog.md), show shared terms once only when verified. Align the differences, period and minimum. [Mark matching digits](references/match.md) only during a search. Use [verified original logos](references/brand-marks.md), searching official sources when needed and allowed. Omit invented promotions, crowns, “номер дня”, generic imagery and ornamental captions.
- Center a [full-page empty group](references/craft.md#full-page-empty-states) between usable edges. Use a fitting supplied [animated sticker](references/performance.md#animated-telegram-stickers) at a generous size, play once and allow replay. Keep a failed search near the controls that can fix it.

## Choose a behavior by intent

Read only the relevant component guides. Keep one owner per gesture and one transition per action. Prefer a visible tap path. Preserve keyboard access, cancellation, focus and reduced motion. A reversible local change happens directly. Avoid adding a review or gesture just to showcase an effect.

| Intent | Pattern |
| --- | --- |
| Open an item's own page | [Detail](references/detail.md) grows from the selected row or tile. Keep its identity sharp, reveal supporting content from soft focus, reverse to the same position. |
| Pick from a compact menu or reveal a tool | [Flow](references/flow.md) expands from the trigger. Keep press and slide on fixed controls. Let a swipe starting on a row scroll the list. Keep frequent search and editing inline. |
| Review or edit a short task from one button | [Grow](references/grow.md) keeps the action under the finger and guards each new confirmation for at least 500 ms. Respect host checkout. |
| Compare with an underlying view or edit several choices | [Sheet](references/sheet.md) floats, snaps and becomes a scrollable page. Keep the grip near the edge. Make hidden actions reachable without dragging. |
| Change a setting or continuous value | [Lens](references/lens.md) on the switch or range thumb, with stretch and elastic ends. Keep intermediate values reachable. |
| Complete independent tasks | [Native checklist](references/checklist.md) with a tappable row, two-stroke check, newest completed first and reversal to original position. Preserve prescribed sequences. |
| Navigate, type or act on a row | [Navigation and memory](references/navigation.md), [keyboard and viewport](references/viewport.md), [secondary actions](references/context.md). Keep a visible alternative to long press. |
| Wait for a result or undo | [Feedback](references/feedback.md) near the affected object. Prevent duplicate requests, preserve input on failure, verify uncertain outcomes before repeating. |

For novel interactions consult [Open UI](references/open-ui.md) when useful. Follow [touch, selection, zoom and motion](references/interaction.md). Use one [Telegram bridge](references/telegram.md) for a new integration or reuse the existing one. Respect safe areas, Back and host gestures. Keep browser previews usable. Load only needed modules. Keep scrolling native and stop loops when idle, hidden or unmounted. For optimization measure [performance](references/performance.md) before and after under equivalent conditions.

## Verify the result

Run a [visual review](references/craft.md#visual-review) on every changed view. For new apps, redesigns or audits, use the [state matrix and flow runner](references/audit.md). Inspect the actual screens in both themes at a compact width and normal phone scale. Test the main path, a wrong choice, recovery and return. Check larger text, keyboard, reduced motion and the last row above floating controls. Fix the biggest remaining problem in scope, capture again and compare. A technical pass cannot establish design quality.

Deliver the working result and concise evidence. Distinguish browser tests, simulated host behavior and physical devices. State any important gap. Never claim real transactions from a demo. For an installation check or skill revision follow [maintenance and regression tests](references/audit.md#maintain-the-checks).
