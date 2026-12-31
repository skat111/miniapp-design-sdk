# Grow a compact panel from its button

Use this as the default transition for a compact control that temporarily becomes a larger surface. Good candidates include an ellipsis menu, a plus menu, a search field, a slider, a short option list or a local confirmation. Start the glass at the actual trigger. Let a smaller remnant follow the expanding drop and rejoin it on the way back. Delay the text until the surface can hold it. Hide the text early when closing.

For a primary button that opens a review and a separate confirmation under the finger, use [Grow](grow.md). Keep a [swipe-down sheet](sheet.md) for long forms, extended tasks and views that need their own scrolling or Back behavior. Use the existing component if it already implements this physical transition. Assign animation and dismissal to one owner.

## Drop-in example

Copy [flow.css](../assets/flow.css), [flow.mjs](../assets/flow.mjs) and the [outline sprite](../assets/heroicons/outline.svg) into the same web directory. For a local file preview, [inline just the ellipsis symbol](glass.md#heroicons) and point the use element at `#EllipsisHorizontalIcon`. Serve modules from the same origin or bundle them with the app. A standalone HTML build can inline the stylesheet and put the module source and its initialization in one module script. There are no runtime dependencies.

```html
<link rel="stylesheet" href="./flow.css">
<div data-flow id="order">
  <button type="button" data-flow-key aria-label="Сортировка">
    <svg aria-hidden="true" width="24" height="24"><use href="./outline.svg#EllipsisHorizontalIcon"/></svg>
  </button>
  <div data-flow-panel role="group" aria-label="Порядок">
    <button type="button" data-flow-choice value="recent">По дате</button>
    <button type="button" data-flow-choice value="name">По названию</button>
  </div>
</div>
<script type="module">
  import { Flow } from './flow.mjs'
  const root = document.querySelector('#order')
  const order = new Flow(root)
  for (const button of order.panel.querySelectorAll('[data-flow-choice]')) {
    button.addEventListener('click', () => {
      root.dispatchEvent(new CustomEvent('sortchange', {
        bubbles: true, detail: button.value
      }))
    })
  }
</script>
```

Connect the event to the app's sort state. Use an accessible Heroicon on icon-only buttons. Attach one instance after mount and call `order.destroy()` on unmount. If a framework owns the subtree, leave the trigger and panel mounted across state changes and give the helper a stable wrapper. Client-render the module when using server rendering.

## Contents and gestures

Choose the trigger behavior before mounting `new Flow(root)`.

- For a stationary toolbar or floating button, keep `<div data-flow>`. Press to open. Drag to an ordinary choice and release to select it, or tap the trigger and then tap a choice.
- For an actions button repeated in a scrolling list, use `<div data-flow="tap">`. A vertical swipe starting on the button scrolls the list. A native click opens the panel after the tap. Select a choice or adjust a range in a second gesture. Keep native panning enabled on the ancestors too.

| Purpose | Contract |
| --- | --- |
| Ordinary action | A button with `data-flow-choice` accepts tap or press, drag and release. Attach the action to its click event exactly once. |
| Search | Place a labeled input with `data-flow-focus` in the panel. Keep native typing, selection and editing. Decide whether the query persists on dismissal. |
| Range | Use a labeled native range input with `data-flow-range`. For a [glass thumb](lens.md), wrap the input in a mounted `data-lens` span. A horizontal drag starting on the trigger adjusts it directly. Preview on input, commit on change. Cancellation restores its initial value. |
| Confirmation | Use `data-flow-confirm` on a separate button and `data-flow-close` on Cancel. Both require a fresh activation. Keep deletion, payment, submission and irreversible actions out of the sliding selection set. |
| Local adjustment | Leave selection attributes off controls that should keep the panel open. Call `order.turn(false)` when the task ends. |

In the default mode, the trigger captures the pointer until release or cancellation. Motion under 8 CSS px is a tap. Release over an enabled choice commits once. A release outside cancels the gesture. Pointer cancellation must never choose an item.

In both modes, outside press, Escape and focus leaving close the panel. Use arrow keys, Home and End on the buttons. Keep native keyboard behavior in fields.

Use `flow.open`, `flow.turn(true)`, `flow.turn(false)` and `flow.measure()` for state and explicit layout changes. Use `onChange(open)` to coordinate existing application state. In the app's **single** Telegram Back dispatcher, call the exported `closeActiveFlow()` when Flow is the topmost open layer. It returns true if a panel consumed Back. Keep the host Back control visible while a panel owns it, including on the root screen. Restore the previous navigation state when it closes. Follow the [Telegram adapter guide](telegram.md).

## Geometry and material

- The wrapper should fit the trigger. Keep the key and panel direct children. Give the panel a content-appropriate width with `--flow-width` and radius with `--flow-radius`. Add `data-flow-bounds` on a stable safe-area container. Allow space for shadows and keep the overlay clear of clipped ancestors. Place it in the foreground layer when nested scrolling would cut it off. Recheck after host resizing and keyboard appearance.
- Defaults are `new Flow(root, { speed: 22, bounce: 0.8, neck: 1, side: 'auto', align: 'auto', inset: 8 })`. Higher speed settles faster. Bounce is a damping ratio, so smaller values produce more oscillation. Neck controls the blend between the two silhouettes. Zero removes the blend. Avoid long, sticky movement in frequent tasks. Override side with `'up'` or `'down'` and horizontal alignment with `'start'` or `'end'` when space permits.
- The two rounded shapes are joined using the [polynomial smooth minimum described by Iñigo Quílez](https://iquilezles.org/articles/smin/). Only the area around the moving surface is filtered. A shared frame loop stops when the springs settle. Low quality levels 3 and 4 of the [adaptive monitor](performance.md) reduce contour samples and remove animated text blur.
- Keep the live SVG mask on the moving backdrop, synchronized to the same outline used for the shadow. A clip path alone can expose a rectangle of blur in a rounded, clipped ancestor. Keep the mask ID unique and its definition mounted until the motion settles.
- The default material is frosted glass for a normal DOM background. Use a dark ancestor class or `data-theme="dark"` for dark appearance. Respect reduced motion, reduced transparency and forced colors. When true refraction over an image is required, use a renderer that has access to that image. Avoid capturing the document every frame or adding a decorative photo for an effect.

## Review

Watch a full open and close, then inspect an early and middle frame. Look for an unbroken neck, no rectangular flash, readable text and a return to the exact starting geometry. Check an early reversal, quick taps, repeated mounting, short screens, keyboard editing and cancellation over a destructive button. Run `python scripts/test_flow.py` with Playwright and Chromium. Run it again with `--engine webkit` when WebKit is available. Use `--engine chrome` with installed Chrome to check the moving corners on a striped background. Browser automation does not verify physical iPhone behavior.
