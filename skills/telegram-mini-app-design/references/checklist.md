# Native checklist and moving rows

Use the native checkbox for independent completion. A switch belongs to a preference with immediate effect. For a checklist, keep actions available under the finger and preserve logical reading and tab order. Use the existing UI framework's state and persistence when present.

## A bounded list

Copy [checklist.css](../assets/checklist.css) and [checklist.mjs](../assets/checklist.mjs). No library or SVG is required. Each direct child must be an li with one native checkbox in its own label and a unique stable data-id. Put extra actions outside the label. An input name and value keep normal form submission.

```html
<ul data-checklist>
  <li data-id="a"><label><input type="checkbox" name="task" value="a">Полить цветы</label></li>
  <li data-id="b"><label><input type="checkbox" name="task" value="b">Забрать заказ</label></li>
  <li data-id="c"><label><input type="checkbox" name="task" value="c" checked>Зарядить наушники</label></li>
</ul>
```

```js
import { bindChecklist, glide } from './checklist.mjs'
const list = document.querySelector('[data-checklist]')
const tasks = bindChecklist(list, {
  storageKey: 'trip.checks.v1',
  moveCompleted: true
})
// When the view is disposed, call tasks.destroy().
```

- The circle fills in 80 ms. The short stroke grows for 70 ms after 90 ms. The long stroke grows for 210 ms after 160 ms. Use only this feedback on the control. Keep the 22px circle inside a label at least 44px tall. Space toggles a focused input. Preserve focus and the real checked state.
- Newly completed items lead the completed block. Unchecking restores the original position relative to remaining tasks. Omit a separate completed heading unless the destination benefits from it. Avoid a check toast on every tap. Keep reversal immediate. Use an optional single undo for long moves.
- Keep a fixed sequence for prescribed steps, ordered routines, bulk checking or products that promise a stable position. Set `moveCompleted: false` for those cases. An explicit request for moving tasks takes precedence.
- Storage is opt-in. The helper stores only checked IDs in order. Never key by translated text or save sensitive values. Scope keys by list, user and local calendar date as appropriate. Restore the list in its original order before binding. Handle storage failure with `onStorageError`. If storage is unavailable, the view still works in memory.
- Use `onChange({ id, checked, previous, completed })` to synchronize application state. The arrays hold stable IDs. `completed()` returns a copy. `restore()` reloads the configured key or initial defaults. `setCompleted(ids, { animate: false })` replaces and persists the selection silently. Use it without a storage key when the app owns persistence. It does not fire another change callback. On adding or deleting tasks, destroy the binding and rebind from the updated canonical list. Keep the typed label as text.
- For React or other managed DOM trees, update the keyed model once. Animate displaced rows after layout and keep the original input node. Never let a second sorter mutate a framework-owned tree.

## Color and motion

Set `--check-on`, `--check-tick`, `--check-off`, `--check-row` and `--check-size` on the list. Match `--check-surface` to the list’s opaque canvas so neighboring text never bleeds through a moving row. The example uses amber on a neutral canvas. Adapt to the product’s [accent](accent.md) and check the glyph against the fill. Keep other controls quiet. Use the native appearance in forced colors. Reduced motion keeps the final check and order without drawing or travel.

For a separate cart or sortable list, call `glide(cart, () => item.remove())`. Measure current positions, perform the synchronous change, then use a 320 ms ease transform only on displaced children. Consecutive changes start at the current visual positions. Use stable nodes. Keep focus on the next appropriate control after a removal. For virtualized lists measure mounted rows only and use the framework's layout hooks.

Run [test_checklist.py](../scripts/test_checklist.py) in Chromium and WebKit. Inspect a frame during the two strokes, the first and last open tasks, reversal, fast input, disabled storage, form reset, forgotten IDs, long labels, scrolled positions and both themes.
