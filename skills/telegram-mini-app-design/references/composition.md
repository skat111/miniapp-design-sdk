# A screen people can read and use

For a new design, open the bundled [white](composition-light.png) and [dark](composition-dark.png) studies with an image viewer when available. They are original illustrations of design decisions at 360 CSS px with fictional content. Keep these teaching images out of the shipped app. Adapt relationships and behavior to the actual product. Different tasks deserve different compositions.

## Choose a structure from the decision

| What the person does | Look at the example | Transfer to another product |
| --- | --- | --- |
| Compare options | Left. The route stays put. Departure and arrival share a baseline. Prices align at the trailing edge. Duration sits under time and availability under price. | Put the changing facts where the eye can travel straight down. A whole row can open details when there is one destination. Repeating an identical large button can crowd out the very differences people need. Show a clear affordance if the row is otherwise ambiguous. Keep direct actions explicit when they change data. |
| Check a choice and act | Middle. Find 08:20, the destination and 1 590 ₽ from the second row. See what changed, where to edit and what the bottom action will do. | Bring selected facts forward so no one needs to memorize them. Keep one clear commitment with its consequence in view. Let the body scroll above the action when the keyboard or larger text takes space. An editable value has a visible route back. |
| Recognize content | Right. The book covers carry the color. Titles and authors stay readable outside them. Controls recede and the current filter has a shape cue. | Use real product imagery at an intentional ratio. Reserve the frame during loading. For a tool without imagery, let a meaningful number, text passage or control carry the composition. Avoid decorative substitutes. |

For a different task, design around its object. A reader needs a comfortable text measure and a reliable resume point. A map benefits from a persistent preview. A timer needs stable numerals and one obvious control. A short editor should put the insertion point and the exit within reach. Use the [product guides](products.md) for exceptions.

## Work from the actual content

1. **Establish reading order.** Write one internal sentence in the user's language about the decision, the deciding fact and how the person will see the result. Inspect the longest item, a normal item and an exception before choosing a grid. Use plausible localized text. Respect time, availability, plural forms and totals even in a demo.
2. **Spend the first screen deliberately.** Put the main subject where attention lands first. Remove duplicated context between Telegram, a masthead, a heading, tabs and a section label. A small name can be enough when branding matters. If the task is comparison, show enough real choices to compare without an initial scroll when feasible. For reading or editing, give that space to the content. Keep critical terms and useful controls.
3. **Make relationships visible.** Start with a dominant subject, readable working text and quieter supporting information. Align related values on a shared edge or baseline. Make the gap between groups visibly larger than the gaps inside one. Try space first, an inset separator for ambiguous boundaries, a separate surface for independently actionable groups. Check [optical alignment](craft.md#optical-alignment-pass) at actual size.
4. **Give color a job.** Pick the most useful signal in the scene. The selected day may lead in a schedule and the commitment may lead on its review. Keep passive text distinct from tappable text. Try the flat composition before glass. Add depth only where controls actually sit over content. Respect [the product palette](accent.md). Never ship a muted disabled-looking interface by default.
5. **Keep the person in control.** Show an immediate press state and the actual updated object. Give gestures a visible alternative. Keep a booking, a saved record or a changed preference discoverable after a toast disappears. Make the next likely correction easy. Dismissal, backtracking and reversing a committed action are different operations.

## Stress the composition before polishing

For example, in a weekly schedule, compare a logo row followed by the day and another section heading against a date beside “Мои записи” with the week directly beneath. On the same data, compare where the first usable row begins and which times, availability and names are readable. Confirm that people can still identify the studio and find their bookings. If a date or organization is necessary for disambiguation, keep it visible. Use a wordmark only when it serves that purpose.

- Cover the brand name and look at the real render briefly. Name the task, where the eye lands and the next tap. If the strongest item is a decoration or a secondary action, shift spacing, order or emphasis. With a quiet screen, strengthen the decisive content before adding anything.
- Compare the first screen with the difficult state at the same width. At 320 px allow secondary facts to wrap or move below the title. Keep units, identity, primary action and a generous target intact. At larger sizes give the reading column a sensible measure. Check larger text and Cyrillic. A tall gap can be useful between a review and its action. A gap that hides actionable content needs a reason.
- Follow one choice through to the result. Reopen it from elsewhere, change your mind, and go back. Keep the date, selection, filter, scroll, draft and focus where meaningful. Try an unavailable option or an empty result. Give a specific way out near the cause. See [flow checks](audit.md#action-outcomes).
- Check which elements still look tappable with animation off, and whether status survives removal of color. Inspect the same object and controls across themes. Be willing to change the grouping or interaction when recoloring alone cannot fix it.

## Design basis

- Apple's [principles](https://developer.apple.com/design/human-interface-guidelines/design-principles), [layout](https://developer.apple.com/design/human-interface-guidelines/layout), [type](https://developer.apple.com/design/human-interface-guidelines/typography), [color](https://developer.apple.com/design/human-interface-guidelines/color) and [materials](https://developer.apple.com/design/human-interface-guidelines/materials) inform the hierarchy and treatment of controls. The web measurements and examples in this skill are project choices.
- [Telegram design guidance](https://core.telegram.org/bots/webapps#designing-mini-apps) governs host behavior. Follow the actual client for theme, safe areas, input and performance.
- Nielsen Norman Group's [visual principles](https://www.nngroup.com/articles/principles-visual-design/) and [usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) inform grouping, recognition, feedback and recovery. Use the [WCAG 2.2 criteria](https://www.w3.org/TR/WCAG22/) for applicable web accessibility checks. A visual reference or a score cannot certify accessibility.
