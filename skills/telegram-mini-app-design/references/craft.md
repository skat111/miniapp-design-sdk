# Composition, type and motion

## Interface copy

Read the final screen in its language, including small labels. Use locale-aware short weekdays and format time in the service's time zone. In Russian check “Пн Вт Ср Чт Пт Сб Вс” and “1 место”, “2 места”, “5 мест”, “11 мест”, “21 место”. Slicing the first two characters of a full weekday produces wrong labels. Include a full date in each accessible name, handle month boundaries, and verify that the displayed weekday and selected date agree. Check what happens when the view stays open past a cutoff.

Exclude U+00B7 from titles, controls, captions, prices, dates, counters, placeholders, notifications, accessible names and generated content. Group a section label and its count with a small CSS gap. Combine related facts naturally, as in “Крытый корт с покрытием хард”. Check the final text after translation and formatting. Preserve stored user data.

## Give the product its own character

Start with a short design decision you could defend from the actual task. Identify the first object the eye should land on, what belongs within thumb reach and what stays still as the user acts. On a new screen, compare alternatives by how quickly someone can recognize the primary content, reach an action and see its result.

- A tracker opens on the selected date and today's actions. A compact count beside the list can replace a separate percentage panel. Use the [checklist](checklist.md) for independent tasks. A completed task leads the completed block. A second tap restores its original place. Keep prescribed steps stationary.
- A store can lead with tactile product photography and a legible price. Keep the size selection and cart action close. Avoid adding a decorative hero above the inventory.
- A ticket can give the code a quiet, high-contrast field with the event and time nearby. Move the glass to wallet controls. Give dense tools character through type, rhythm and a deliberate highlight for the detail people compare.

An image or illustration earns its space by conveying the product, place, time or state. Commission or create a coherent image when it serves that purpose. Keep text away from its busiest part. Check where it crops on a short phone. Remove unrelated wireframes, shiny blobs, ornamental stat panels and generic illustrations. If a graphic repeats a number without clarifying it, spend the space on useful content.

## Tab destinations

At the root of a selected tab, ask what a second label adds. A rental market can start with search and filters. “Мои номера” can open directly on the rented numbers, with the next expiry alongside each. Remove a redundant “Аренда номеров” or “Мои номера” plus its row height. Respect the top safe area. If one utility remains, integrate it into the first useful row where it fits.

Keep a meaningful date, a changing result count, a particular item's name, an empty-state explanation or a task title on a detail screen. A standalone route or unclear icon-only navigation can still need a title. Keep a descriptive document title and a programmatic name for the visible region. In a tab list, connect each tab and panel with `aria-controls` and `aria-labelledby`. Preserve the active state and focus behavior.

## Full-page empty states

Treat an empty destination such as Favorites as one composition. Keep the bottom capsule and any useful header controls anchored. Center the entire stack of sticker, heading, explanation and action horizontally and vertically in the usable area. An inline message below search results, a sheet or a partially populated page can follow the relevant content.

- Compute the usable region from the actual header bottom (or safe top edge if absent) and dock top, including persistent controls and host insets once. A CSS grid with rows `auto minmax(0, 1fr) auto` can allocate the middle region. When the dock floats, reserve its footprint including its bottom inset once. Avoid a fixed top margin, a fraction of viewport height or positioning just the sticker at the center.
- A supplied sticker that explains the empty state can be its largest visual element. Start around 144–160 CSS px square on a 390 × 844 phone, 112–128 px on a compact 320 × 568 phone and cap it near 176 px on tall displays. Inspect the visible drawing, including transparent padding. Preserve aspect ratio. Use an appropriately sized source for high pixel density and check the [asset budget](performance.md).
- Start with 16–22 px from art to title, 8–12 px to the explanation and 20–24 px to the action. Center the copy, allow wrapping and retain the full touch area. Keep header alignment consistent with the populated screen.
- On short windows, a raised keyboard or larger text, reduce artwork and vertical gaps first. Let the stack scroll from its top when it cannot fit. Keep the action reachable above navigation. Keep the same view centered when the last saved item is removed.

[empty-state.css](../assets/empty-state.css) provides an optional example. Place this section in the height-constrained middle row. Omit the image if there is no suitable asset. Use the existing button styles.

```html
<section class="tma-empty-area" aria-labelledby="empty-title">
  <div class="tma-empty-group">
    <img class="tma-empty-sticker" src="favorite.webp" width="160" height="160" alt="" draggable="false">
    <h2 id="empty-title">В избранном пока пусто</h2>
    <p>Нажмите на сердце рядом с номером, чтобы сохранить его здесь.</p>
    <button type="button">Открыть маркет</button>
  </div>
</section>
```

Check white and dark screens at phone scale using the [empty-state check](audit.md#empty-state-check). Look at the visible shapes in addition to the measured boxes.

## Type in the user's language

Respect an existing brand face when it supports the content. For a native feel try the system UI stack first. Compare it with one bundled variable WOFF2 in the actual language if the system fallback changes the tone or breaks the layout. Use a single reliable working face and give important numerals stable metrics. The [font samples](../assets/fonts/OFL.txt) include Cyrillic and Latin. Use only the chosen file in the app and preserve the license.

| Face | First place to try it | Check in the render |
| --- | --- | --- |
| [Onest](../assets/fonts/Onest.woff2) | Personal tools, trackers, friendly controls | Give compact labels enough room around round glyphs. |
| [Golos Text](../assets/fonts/GolosText.woff2) | Data, reading and dense Russian lists | Try a lighter heading weight before shrinking it. |
| [Manrope](../assets/fonts/Manrope.woff2) | Display type, catalogs and larger numerals | Check small secondary labels, digit width and line breaks. |

Use the [optional CSS](../assets/craft.css) as a starting point. Keep the fonts folder beside it or adapt the URL. Match the declared weight range to the file. Let buttons and inputs inherit the face. Check that the font loaded before judging it. Compare a short title, a long Cyrillic name, an amount like “12 490 ₽” and an active button. Use tabular figures for changing numbers when available. Reserve width for the widest value.

| Role | Size / line height in CSS px | Starting weight | Tracking |
| --- | --- | --- | --- |
| Main title | 28–32 / 32–37 | 600 | −0.04em |
| Section | 19–22 / 24–28 | 550–600 | −0.025em |
| Row or input | 16–17 / 21–24 | 400–500 | −0.012em |
| Supporting text | 13–15 / 18–21 | 400–470 | 0 to −0.01em |
| Primary action | 16–17 / 21–23 | 550 | −0.015em |
| Compact navigation | 11–12 / 14–16 | 500 | 0 |
| Focal amount | 28–40 / 32–45 | 600 | −0.035em |

Apply the optional classes inside `.tma-ui`. Use `.tma-row-title`, `.tma-caption`, `.tma-action` and `.tma-tab-label` for their roles. Use `.tma-number` for changing values and `.tma-amount` sparingly for the main amount. Keep small secondary text legible in both themes. A fixed-size face may only support 400, 500 and 600. Choose the closest real weight.

Test “Ежемесячное обслуживание”, “1 день”, “14 дней”, “−1 234 567,89 ₽” and an identifier grouped with spaces. Confirm Cyrillic glyphs, punctuation, capitals and the lower tails of щ and ц are intact. Let the title wrap to two lines. Keep the value and unit together when possible. Move an unusually long price below its label before compressing the type. Protect the action target and never truncate essential digits.

These are starting values for this style. Keep scale responsive to user font settings. Relax tracking for dense scripts or crowding. Test the actual glyphs at phone scale before settling on a weight.

## Proportion and optical alignment

At 390 px, start around 22–24 px from the edges. Set the main left edge and the list text edge once. Align titles, content and trailing actions to those guides. A full-bleed illustration may deliberately break the grid. Give the outer margin, section gap, row gap and title-to-caption gap noticeably different sizes. Start near 24, 28, 12 and 3 px respectively. On a compact screen with a dense list, try a 16 px outer margin before taking space from labels. Avoid spacing every pair equally. A caption belongs closer to its owner than to the next item.

- Compare the loaded screen at 320, 390 and 430 px. Reduce decorative height and gaps before shrinking text or hit targets. Reserve the actual dock and safe area. Let long content scroll.
- Center icons optically. A crescent, a triangle and an outlined square of equal dimensions can look unequal. Fit them in the same slot and adjust the artwork by a pixel where helpful. Avoid automatically putting an icon inside a second circle.
- Keep hit areas generous even for small glyphs. Align the trailing control to the center of the whole row. Start hairlines at the text edge where a leading icon column is present. Ensure the last row can scroll completely above the dock.
- Use one main contrast peak per view. A black pill on every selected day of a form can compete with Save. Quiet the secondary selections when that happens. Match nested corner radii to the inset. Inspect halos, text clipping and double shadows against both themes.

### Optical alignment pass

Compare at actual size, then inspect a magnified crop of the densest row. Test one-digit and two-digit dates, a long Cyrillic name, an icon-only action and a disabled sibling. Place numeric columns on a shared trailing edge. Anchor currency and units to their number. Compare cap heights and baselines before adjusting box coordinates.

Use [optics.css](../assets/optics.css) as an optional starting point. For a rounded sheet, a continuous corner can soften the transition into the sides. Keep a normal border radius in unsupported clients. A 28 px outer corner and a 10 px inset suggest an 18 px inner corner. Verify the result against the rendered outline. Keep circular buttons circular and capsules fully round. Use an optical offset on the glyph alone when its visual mass is asymmetric. Keep the hit box centered. Avoid clipping the focus ring or a glass canvas that extends beyond the control.

For floating glass, inspect the same edge over white, near-black, content in motion and plain text. If it looks like a metal tube, reduce inset shadow, secondary contour and highlight intensity before changing blur. Keep one coherent light direction. Ensure the resting selection remains evident when the lens stops moving.

## Choreograph the interaction

Write down the resting state, press, commitment, cancellation and result. Keep the spatial anchor fixed. Use [Open UI](open-ui.md) for unfamiliar mechanics. Tune these starting ranges by testing with a finger.

| Event | Starting point | Check |
| --- | --- | --- |
| Touch a small control | 80–120 ms compression, 160–220 ms recovery | Affect the control face while keeping its hit box and surrounding text stable. |
| Complete an item | [Two strokes](checklist.md) ending at 370 ms, concurrent 320 ms reflow | Update the data immediately. Make undo equally clear. |
| Change tabs | 220–300 ms directional shift of 12–20 px plus a short fade | Keep the dock mounted and still. Let its existing lens own the selection. |
| Change a date or segment | Move the selection backing between measured slots | Keep labels fixed. On week changes, move the strip in the correct direction. |
| Open a sheet | 230–320 ms lift and backdrop fade, 140–210 ms return | Preserve the underlying scroll position, focus the editor and return focus on dismissal. |

Settle rapid repeated input on the latest state. Cancel stale transitions. A drag tracks the finger directly and eases only after release. Avoid stacking a wrapper spring on a component that already animates. Prefer opacity and transforms, and avoid animating full-screen blur. Never delay the actual action for decoration.

Choose a single detail that rewards the user's main action. For example, a final completed item might change the count into a check and briefly animate an existing illustration. A saved filter might travel into its toolbar slot. Keep it silent, reversible and brief. Trigger it on the transition into success, never on every mount or reload. Under reduced motion keep the resulting state and skip travel, pulses, drawing and celebration.

## Visual review

Use an isolated preview with representative data. If Python Playwright and Chromium are available, `python scripts/preview.py path/to/index.html --out work/review` captures the entry screen in six combinations and reports obvious layout issues. It uses fresh contexts, so provide separate test data where the initial screen is empty. Follow up with hands-on inspection.

1. Open the rendered screen at phone scale. After five seconds, name the task, strongest visual element and first action. If any differs from the intended priority, change the hierarchy. Check the first useful row before scrolling.
2. Compare the same data in white and dark. Trace the leading and trailing edges, text baselines, numeral widths, glyph weight, corners and gaps. Inspect glass over both dense content and an empty background. Check visible art bounds and the space above and below the whole empty group.
3. Pick the most distracting detail and try removing or changing it. Compare side by side at the same size. Prefer the version that improves the task. When both work, keep the identifying detail that improves recognition. Simplify the supporting controls first.
4. Watch each important transition at normal speed and inspect a frame in motion. Interrupt it, reverse a gesture, commit twice, open the keyboard and return through Back. Check first and last scroll positions, long Russian labels and reduced motion.
5. For each defect record the screen, visible symptom, reason and smallest fix. Implement in scope, capture again under the same conditions and reopen the new image. Recheck neighboring states and both themes. Repeat until each finding is fixed or clearly documented as a remaining limitation. An audit-only request gets findings and proposed fixes.

A rendered review requires looking at the images. A successful build, DOM measurements or a score cannot stand in for it. If rendering is unavailable, state which checks remain open and avoid a visual sign-off.
