# Row actions on hold

Use when a list row has a primary tap and a few secondary actions. Keep a visible, named action button as an alternative to holding. For standalone buttons with compact menus use [Flow](flow.md). Give one controller ownership of the gesture.

## Connect a list

Load [context.css](../assets/context.css) and [context.mjs](../assets/context.mjs). Mount one controller on a stable list. Rows may be added later. Style the row with its own class so the lifted preview also works outside the list. Use a Heroicon in place of the text action if space is tight.

```html
<section id="files">
  <article class="file" data-context-row>
    <button type="button" data-context-main>Заметка о поездке</button>
    <button type="button" data-context-key aria-label="Действия с заметкой"
      aria-haspopup="dialog">Действия</button>
  </article>
</section>
```

```js
import { ContextMenu } from './context.mjs'
const menu = new ContextMenu(document.querySelector('#files'), {
  items: row => [
    { id: 'save', label: 'В избранное', icon: '#HeartIcon' },
    { id: 'rename', label: 'Переименовать' },
    { id: 'remove', label: 'Удалить', confirm: true }
  ],
  onSelect(id, row) {
    // Let the product handle the selected action or open its confirmation.
    row.dispatchEvent(new CustomEvent('rowaction', { bubbles: true, detail: id }))
  }
})
```

Supply existing local SVG symbol IDs for icons or omit the icon. Choices support `disabled: true`. Mark consequential actions with `confirm: true` so they require a separate activation. Still apply product confirmation and authorization in the action handler. Fire at most one optional host cue after a choice commits.

## Interaction

- A short tap keeps the row's normal action. A 420 ms hold lifts a preview and opens the actions. Slide to an ordinary choice and release, or release in place and tap. Movement past 9 px before activation lets the native scroll gesture win. Keep copyable text marked with `data-copy` outside the primary button.
- Use the actions button, right click or Shift+F10 as alternatives. Arrow keys, Home and End move focus. Escape and outside tap dismiss. Use `onOpenChange(open)` to update host Back visibility. Call `menu.close()` on Telegram Back while `menu.dialog` is set, before rerendering a recycled row or leaving the route. Call `menu.destroy()` on unmount.
- Use simple, non-sensitive rows with static text and local icons. The inert preview is short-lived. Do not mount this helper on forms, active media, custom elements with side effects or large subtrees. Use the existing app menu if a host lacks modal dialog support. Retain the tap route where the WebView takes over long touches.
- The backdrop skips blur on constrained quality levels and reduced transparency. With reduced motion all controls remain available immediately. Run `python scripts/test_context.py` from the skill folder and repeat with `--engine webkit`. Verify long press versus scrolling, cancellation, focus return and Telegram Back on a device.
