# Grow an action into a dialog

Use this pattern for a primary action that needs a short review, an optional edit and a separate confirmation. The original button becomes the entire window, then returns to the same position. Keep [Flow](flow.md) for compact menus and drag selection. Use a [sheet](sheet.md) or dedicated route when a task needs extended scrolling or navigation. Never attach both transitions to one control.

Choose the interaction by the size of the task. “Rename” can become a prefilled field and Save, “Book” can become a time review and Confirm, “Share” can become access choices and Create link. The checkout demo is one example. Keep its card fields and payment language out of unrelated flows. Use a direct action for an already configured local save. Label it “Сохранить расчёт” or “Обновить расчёт” and offer undo. Reserve another step for missing information, a consequential commitment or an explicit requirement.

## A working local example

Copy [grow.css](../assets/grow.css) and [grow.mjs](../assets/grow.mjs) into the same web project. Serve modules from the same origin or inline the module followed by the setup for an offline preview. Place the anchor near the bottom center of the usable viewport. Leave at least 24 px below it plus any bottom safe area.

```html
<link rel="stylesheet" href="./grow.css">
<div data-grow id="reserve">
  <dialog aria-label="Подтверждение времени">
    <button type="button" data-grow-key>Выбрать время</button>
    <div data-grow-window inert>
      <div data-grow-content>
        <p>Корт № 2</p>
        <p>15 июня, 14:00–15:00</p>
        <button type="button" id="cancel-time">Отмена</button>
      </div>
      <button type="button" data-grow-action>Выбрать 14:00–15:00</button>
    </div>
  </dialog>
</div>
<output id="choice" aria-live="polite"></output>
<script type="module">
  import { Grow } from './grow.mjs'
  const reserve = new Grow(document.querySelector('#reserve'), {
    onAction() {
      document.querySelector('#choice').textContent = 'Выбрано 14:00–15:00'
      return true
    }
  })
  document.querySelector('#cancel-time').onclick = () => reserve.back()
</script>
```

Keep a visible Cancel or Back button in the dialog. Use the draggable [sheet pattern](sheet.md) for a swipe-down panel and omit the extra corner close icon there. The wrapper reserves the original footprint. One dialog contains the button, content and confirmation. The helper promotes that same element to the native top layer and returns it to the anchor. Keep the dialog closed in markup. The helper expects native modal dialog support. Provide the project's ordinary accessible confirmation flow on older clients.

## Interaction contract

- Open on intentional activation. Press feedback starts immediately. The label fades out between 2% and 34% of travel. Contents appear between 22% and 78%. Reverse on close. Width leads height with fixed 4 ms spring steps. Stop drawing when settled. Reduced motion snaps each state and retains the confirmation delay.
- The default key is 148 × 50 CSS px. The panel grows to at most 366 px, leaving at least 12 px at either edge. Measure the contents at their final width. A 37 px outer radius with a 12 px inset gives the inner action a 25 px radius. Keep both action centers aligned whenever available space permits. Reposition for the keyboard and safe areas before preserving alignment.
- Use `new Grow(root, { width: 366, guard: 500, onOpen, onAction, onBack, onClose })`. The confirmation waits at least 500 ms after opening and after a step changes. The first release, a quick double tap and a press begun during the delay cannot confirm. A pending action blocks duplicate submissions.
- Route actions through `onAction(instance)`. Return true only when the operation succeeds. Return false to stay open. For asynchronous work return a promise, handle errors in the callback and show a useful recovery message. If a form submits on Enter, prevent native submission, ignore autorepeat and call `instance.commit()` so it uses the same guard. Do not bind a second action to the button.
- To edit an option, replace only the contents inside `data-grow-content` or switch its child sections with `hidden`. Then call `instance.update({label, focus})` with the new action text and the field to focus. The same shell follows the new measured height. Keep the footer outside the scroll area. Use `[data-grow-short]` to compact nonessential spacing when the available height falls below 362 px.
- Route the visible Cancel or Back button and the single [Telegram Back handler](telegram.md) through `instance.back()` when Grow is the topmost open layer. Escape and a tap outside take the same path. To keep an unsaved draft or return from editing to review, handle that step in `onBack(instance)` and return true synchronously. Return false to dismiss. Preserve input until the user saves or explicitly discards it.
- Use `instance.show()`, `instance.open` and `instance.measure()` for lifecycle and layout. Reserve `instance.close()` for an already approved dismissal because it bypasses `onBack`. `onClose(completed)` runs after focus returns to the trigger. Unmount with `instance.destroy()`.
- Use the host safe areas in `--grow-top` and `--grow-bottom` as resolved CSS pixel values when they exceed the device insets. Keep placement in sync with the visual viewport. Recheck after the keyboard appears, after it closes and after rotation.

## Payment demo boundary

The demo is a local visual fixture. It accepts a single test number. The displayed brand and the checksum illustrate input behavior. Use the actual payment provider's hosted fields or checkout in a live product. Never copy the demo fields into production, persist card details or report a charge solely because an animation finished. Preserve the existing payment integration and wait for its verified outcome. Do not duplicate a Telegram-owned payment sheet.

Run [test_grow.py](../scripts/test_grow.py) with Chromium and with `--engine webkit` when available. Inspect opening, changing height and returning frame by frame. Test a rapid second tap, early press with late release, dismissal mid-animation, keyboard, busy state, failed input, focus return and reduced motion. Check real devices separately.
