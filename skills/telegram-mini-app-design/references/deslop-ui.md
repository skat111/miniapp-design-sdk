# Deslop UI for Telegram

Adapted from [Deslop UI by Grant Evans](https://github.com/gwevans/skills/blob/main/skills/deslop-ui/SKILL.md) under the [MIT license](LICENSE-deslop-ui.txt).

## Start with the decision

- Give the first visible area one focus. For a ticket, that might be the QR code. For a shop, let people see products immediately. Remove introductory panels that push the task down.
- Choose one prominent action when the screen needs one. Count Telegram's native button and the web content together. If both trigger checkout, keep one and verify that it remains reachable in every supported client.
- Use the available width. Group related rows with spacing and shared alignment. Add separators only where grouping stays ambiguous. Flatten nested cards and remove colored accent rails.

## Remove invented merchandising

A rental marketplace for +888 numbers opens with search and actual listings. Expose relevant filters only when the task needs them. The number itself is the product. Give digits, terms and prices strong alignment. A compact [official token mark](brand-marks.md) may identify a price. Keep the same restraint on detail, saved, confirmation and empty screens.

- Before adding a banner or featured row, identify the requested campaign or actual merchandising data and its effect on the decision. Omit it when neither exists. Demo data does not justify invented rankings, scarce supply, “Номер дня”, VIP crowns or badges.
- Do not illustrate abstract inventory with literal stand-ins such as decorative SIM cards, coins, floating glass objects or a generic render. Do not fill the freed space with an unrelated logo.
- Avoid a muted eyebrow with a decorative glyph above a larger title. Include metadata only if it answers a specific question. Prefer the actual result count to another heading repeating the screen title.
- Judge the uncluttered version first at 320 and 390 CSS pixels. If an addition displaces useful rows, keep it only when the user requested it or it makes the decision measurably easier.

## Edit the copy

- Name the action and its consequence. In a Russian checkout, “Оплатить 890 ₽” can replace “Продолжить” when the tap actually initiates payment. Keep the currency, recurring terms and any fees visible before commitment.
- Use one consistent name per concept. Cut repeated headings, slogans, tiny category labels above titles, decorative numbering and strings of metadata joined with punctuation.
- Give each field one persistent label. Keep essential constraints and actionable errors nearby. Put optional explanations behind a clearly labeled tap target. Never depend on hover.
- Remove invented metrics, irrelevant timestamps and counts that drive no decision. Use real product data or clearly identified fixtures for previews.

## Give the product character

- Build hierarchy through type, scale and space. Let a product photo, illustration, map or other meaningful content carry the visual identity.
- Keep highlights, tint, refraction and soft shadows that describe the glass. Remove unrelated glows, sparkle icons, pulsing indicators and ornamental badges. Pair status colors with a readable cue.
- Use Heroicons consistently for controls. Keep emoji and stickers where they are content. Use a familiar brand mark where it improves recognition and retain an accessible name.
- Reuse shared components and spacing across related screens. Keep sibling controls aligned and reserve monospace for machine-readable values.

## Check the interaction

- Let a single-action row respond across its full width with a visible affordance. Give independent actions separate targets. Keep controls near what they change.
- Show a useful summary of long collections and an obvious route to the rest. Preserve filters and scroll position on return. Use shareable navigation state when the app supports it.
- Match placeholders to the loaded layout. Check for shifting controls, clipped long names and a false empty state during loading. Give genuine empty states a useful next step when one exists. Keep errors distinct and offer recovery.
- Avoid stacking dialogs. For a multi-step task, use a view with a predictable way back. Verify that returning preserves the user's work.
- Before handoff, inspect the screen again. Remove any remaining element that neither supports the task nor contributes to the intended identity. Check that the main flow still works after removal.

## Do a subtraction pass

Compare the same screen before and after removing each questionable element. Ask what becomes harder to find, understand or use.

- Cut greetings that repeat a profile, instructions that paraphrase a clearly labeled action, translated headings repeated in English and generic status taglines. Retain real brand names, tickers and technical terms.
- Delete invented popularity, discounts, activity counts, awards and editorial picks. Use explicit sample data only for fields the product actually has.
- Flatten a card inside a card. Compare a column of repeated panels against rows with shared edges. A border, tint and shadow rarely all need to separate the same two surfaces.
- Derive nested corners from the outer radius and inset. Preserve round switches and the floating capsule. Avoid applying the same capsule radius to pictures, panels and every row.
- Remove decorative gradients, filler images and tiny gray icon captions above another heading. Preserve optical highlights that describe a control and images that help choose an item.
- If an asset is missing, verify a real source or use a text label. Never invent a brand glyph to make the screen look finished.

A warning is a reason to inspect the screen. Keep a pattern if it serves the stated task and explain the exception briefly.
