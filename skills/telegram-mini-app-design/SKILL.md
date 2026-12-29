---
name: telegram-mini-app-design
description: Build, design, restyle, optimize or audit a Telegram Mini App, TMA or Telegram Web App. Use for requests in English or Russian about Telegram UI, мини-апп, миниапп для ТГ, webview, glass buttons, gestures, layout, themes and scrolling performance. Skip chat-only bots, backend-only work and unrelated websites.
---

# Telegram Mini App Design

Resolve every relative link from its containing file. The skill root is the folder containing this SKILL.md. Read only the guides relevant to the task. Use absolute paths to bundled tools and keep project outputs in the user's workspace. The installed skill is self-contained. A repository clone and the public demos are optional.

For a new app, start with the user's core task, the [host setup](references/telegram.md) and the [visual system](references/glass.md). For an existing app, inspect and reuse its stack, state and navigation. For a review, run the [design audit](references/audit.md) and explain findings before proposing changes. For an explicit installation check, run [check_skill.py](scripts/check_skill.py) with Python 3.10+ and use the [browser checks](references/audit.md#native-interaction-checks) when available.

Use exactly two visual themes, white and dark. Separate the canvas from the [product accent](references/accent.md). For sparse text interfaces, give one hue a specific job, such as highlighting matched digits and active choices. For rich content, let the images lead and keep controls quiet. Preserve a deliberate monochrome identity when requested. Do not introduce additional themes or a palette picker. Verify both themes on the same screens. For manual switches, use a [soft reveal from the theme control](references/theme.md) in both directions. Start in the correct palette immediately. Fade host changes briefly and honor reduced motion.

Never use the middle dot (U+00B7) anywhere in the interface. This is a hard failure, including when generated through entities, escapes, localization or CSS. Separate metadata with layout and spacing, or rewrite it as a short phrase. Do not substitute a decorative bullet. Check every authored UI state before handoff.

Identify what the person came to do, what they need to see to decide, and which actions Telegram already provides. Inspect the project's shared components and existing screens before choosing new patterns.

A selected bottom tab already names its destination. Omit a top title and its reserved space when it repeats that information, even in different words. Lead with search, a useful action or the content. Retain accessible panel names and [headings that add context](references/craft.md#tab-destinations).

For a catalog, marketplace, rental or saved list, read [Catalogs and comparison](references/catalog.md) before choosing the layout. Inspect the actual data. Show shared terms once and put differences beside the items. In numeric search, [highlight exact matches](references/match.md) across group separators. Keep the primary decision visible before secondary controls. Do not invent featured listings, promotional artwork, crowns, icon-and-caption overlines or “item of the day” sections. Check [Deslop UI for Telegram](references/deslop-ui.md) before choosing the layout.

When an interface needs a specific brand, token or service mark, follow [Brand marks and sources](references/brand-marks.md). Check supplied assets first. If a necessary logo is missing and browsing is allowed, search the web for the official mark, verify the identity and source, and use the original asset. Fall back to the name or ticker when the mark cannot be verified.

For a new product or substantial redesign, begin with [art direction and visual references](references/direction.md). Before coding, name the product’s personality, the visual focus, the source of color and one interaction that could only belong to this task. Inspect two relevant examples when available. Choose different compositions for different tasks. A dock, a search pill and divided rows are insufficient as an art direction.

Consult the nearest [product pattern](references/products.md). Render two structurally different approaches to the main decision at the same size with the same data. The current build can serve as one. Select the candidate with a clearer action, distinctive content and the strongest return experience. Check usable space and steps to completion. Keep the comparison internal unless requested.

For visual work use [Composition, type and motion](references/craft.md). Inspect layout at actual phone scale, including the optical alignment pass. For implementation of gestures, transitions or feedback, use [Motion, touch and sound](references/interaction.md). Adapt the examples to the existing stack.

When a selected row, tile or search result opens its own screen, [expand the item into the detail view](references/detail.md) by default. Keep the cover, number or other identifying feature sharp. Let the supporting content follow it out of soft focus. Reverse into the same row on Back and preserve the list position. Use one transition for the tap and interactive return. Skip a separate page slide.

For a map, photo or workspace with a persistent preview, or a cart, extended filters or multi-step booking opened from a button, use the [floating bottom sheet](references/sheet.md). Let it snap at a middle height and expand into a solid scrollable page. Keep the handle close to the top edge. A modal sheet can be swiped away. Keep the persistent sheet available at its lowest stop. Preserve the underlying view.

Label each primary action with its actual outcome. Save a reversible local change in one tap with feedback and undo. Never insert an extra confirmation to demonstrate an effect.

For a primary action that opens a short task such as booking a slot, renaming a list or confirming an order, default to the [button that grows into a dialog](references/grow.md). Keep one measured surface. Grow it under the finger, align the confirmation with the original button and guard each new step for at least 500 ms. Return to the same button on success or dismissal. Respect host-owned checkout.

For a compact menu, search field, slider or popover revealed from a trigger, default to the [liquid expansion from the trigger](references/flow.md). Morph the actual button into one connected glass surface and back. Open on press, support press-drag-release for ordinary choices and require a separate activation for consequential actions. Keep full sheets swipeable and respect reduced motion. Verify both directions and cancellation.

Keep always-visible search fields and sliders inline. For switches and horizontal ranges, use [glass thumb controls](references/lens.md) by default. On touch, grow the thumb into a lens over a compressed copy of its track. Stretch it with velocity and give ranges elastic ends. Preserve native keyboard input, cancellation and reduced motion. Check the glass contour during motion on a contrasting background.

For a native feel, choose the interactions that match the screen. Keep a single owner per gesture. Fingers can interrupt transitions. Cancel restores the original state. A completed gesture commits once. Provide a visible tap path, keyboard alternatives and reduced motion.

- For bottom tabs use the [draggable selection lens, interactive return and view memory](references/navigation.md). Restore scroll, search, filters and drafts. Repeat the active tab to return to the top. Enable edge return only where the host and OS leave the gesture free.
- For search and editing use [scroll-aware headers and keyboard layout](references/viewport.md). Protect the focused field, avoid double insets and move the relevant action above the keyboard.
- For secondary row actions use the [long-press preview and context menu](references/context.md). Keep a visible actions button. For meaningful slider presets use [magnetic stops](references/lens.md) with an escape path to intermediate values.
- For state changes use [icon motion, undo notifications, async buttons, haptics and delayed skeletons](references/feedback.md). Preserve geometry. Never add a delay to show an effect. Share one host feedback adapter. Avoid double cues.

Load only the relevant modules. Keep scrolling native. Stop all animation loops at rest, when hidden and on teardown. Follow [interaction performance checks](references/performance.md#interaction-cost) on phone and desktop layouts.

For implementation or host integration work read [Telegram WebApp integration](references/telegram.md). Load one bundled SDK for a new Telegram integration. An isolated component example can use an injected bridge or a browser fallback. Respect an existing integration and keep the app usable outside Telegram.

The signature style is Liquid Glass throughout the interface. Read [Glass, navigation and Heroicons](references/glass.md) for visual work. Carry the material through actions, switches, fields, selectors, overlays and navigation. For multiple primary destinations, use a floating Apple-style bottom capsule with a traveling selection lens. Keep single-purpose screens free of invented tabs. Use Heroicons for interface symbols. The skill includes the React glass kit and SVG symbols.

Use the Apple Human Interface Guidelines linked in the glass guide to judge hierarchy, motion and readability. Apply progressive blur where scrolling content passes beneath floating chrome. Keep Telegram in charge of host behavior, dimensions and gestures.

Simplify the composition while retaining the glass material. Explicit user direction and the product's design system take priority. Preserve accessibility, essential disclosures and the requested functionality.

When choosing or improving an interaction, gesture or transition, use [Open UI for Telegram](references/open-ui.md) to compare real examples and adapt the behavior. Skip the lookup for static edits or when the intended behavior is already specified. Keep motion that explains a state change or responds to input. Let the identifying detail persist from touch to result, even with reduced motion.

For new interfaces and performance work, use [Smooth Telegram Mini Apps](references/performance.md). Measure startup, scrolling and interactions on phone and desktop layouts. Use full Liquid Glass on iPhones and capable hardware. Reduce expensive effects in measured steps under sustained load and restore them after recovery. Keep a lightweight material for limited devices and an accessible fallback. For swipe-down sheets, touch selection and zoom behavior, apply [Motion, touch and sound](references/interaction.md). Use supplied stickers only in fitting states. Preserve [animated TGS playback](references/performance.md#animated-telegram-stickers) by default. Play once on entry, allow replay and respect reduced motion. For optimization requests compare the original build against the final one under equivalent conditions.

For [full-page empty states](references/craft.md#full-page-empty-states), center the artwork, title, copy and action together in the available space between the header and bottom controls. If a sticker is the focal point, size it for the available height. Verify the group with the [empty-state check](references/audit.md#empty-state-check).

Before handing off a new app, substantial redesign or requested design audit, use the [state matrix and design audit](references/audit.md). Open the rendered screens at phone scale in both themes. Name the task and the first thing the eye sees. Apply the [identity check](references/direction.md#identity-check). Challenge one weak detail and one missed opportunity for character. Exercise the primary flow with explicit expected outcomes. Fix defects in scope, capture again under the same conditions and compare the images. Resolve or disclose remaining findings. A passing script alone cannot establish design quality. For small edits run the [visual review](references/craft.md#visual-review) on affected states. Distinguish real Telegram checks from browser or simulated evidence.

For a review, point to each concrete problem on the screen, explain its effect on the user's task and suggest the smallest effective change. Keep changes within the requested scope.

When revising this skill, run [check_skill.py](scripts/check_skill.py) and translate repeated feedback into a reusable rule, a positive example and a failing regression case where measurable. Run [selftest.py](scripts/selftest.py) after changing the helpers or audit, [test_accent.py](scripts/test_accent.py) for accent roles, [test_match.py](scripts/test_match.py) for numeric search, [test_flow.py](scripts/test_flow.py) for anchored menus, [test_grow.py](scripts/test_grow.py) for expanding actions, [test_lens.py](scripts/test_lens.py) for glass controls and [test_theme.py](scripts/test_theme.py) for palette changes. Run the [interaction checks](references/audit.md#native-interaction-checks) for the controls you modify. Keep private app files, screenshots and sticker packs out of the public distribution.
