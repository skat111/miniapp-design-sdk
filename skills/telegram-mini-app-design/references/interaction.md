# Motion, touch and sound

Pick only the transitions used by the product. Set the destination state immediately. The visual transition can be interrupted. Keep the latest state authoritative and give each property one animation owner. Consult [timing ranges](craft.md#choreograph-the-interaction) and the [reference library](direction.md#patterns-by-decision).

For tabs and child routes, use [navigation](navigation.md). For scrolling search and editor insets, use [viewport](viewport.md). Use the [context menu](context.md) for a secondary action on an existing row and [feedback](feedback.md) for icon changes, undo, async status and optional haptics. Keep one controller per gesture and one animation per property. A swipe or cancelled press must never also activate the underlying row.

## Continuity

- **Card → detail.** Preserve the image crop, route identity and scroll position. Measure the source and destination on the same frame boundary. Use an existing shared-element transition when available. Otherwise translate a wrapper to the old position, then settle it to the new one. Crossfade the text independently to avoid stretching it. If the origin is gone on return, use a short fade. Hide duplicate copies from accessibility tools.
- **Control → compact panel.** Use the [button-to-panel transition](flow.md) by default. Keep the trigger, elastic neck and expanding content on a single glass surface. Choose one motion owner. Return to the same button on close. Reserve a bottom sheet for longer tasks.
- **Primary action → short dialog.** [Grow the button into the dialog](grow.md). Measure the active step, keep the confirmation under the finger and reject repeated activation during the first 500 ms of each step. Include the return transition.
- **Sheet.** Keep the grab area separate from scrollable content. Track pointer movement directly. On release, dismiss past a clear threshold and return below it. On pointer cancellation restore the open position. Use the handle itself as a keyboard and tap accessible Close button with an accessible label. Omit a duplicate corner X on swipe-down sheets. Keep outside tap, Escape and Telegram Back. Place the 36–38 × 4 px handle about 7–8 CSS px from the top of the panel, independent of the larger target. Make the whole title area draggable. Allow a downward swipe from the body at scroll position zero while preserving upward scrolling and native text selection. A short drag or cancellation must leave the panel open. Suppress the compatibility click after dragging. If the host gesture conflicts, pause vertical host swipes only while this sheet owns the gesture, check support and restore the exact prior state on dismissal. Preserve user input when a gesture is cancelled. Protect an unsaved draft according to the product's policy.
- **Switch or slider.** Follow the [glass thumb pattern](lens.md). Respond on press, track a horizontal drag and commit once. Cancel restores the initial value. Preserve keyboard and label activation.
- **Changed value.** A rolling counter can show the direction of change. Use the kit's GlassCounter for a compatible numeric display, or move only the changed digit in a clipped slot. Keep an accessible final value, announce it once, and skip intermediate totals for monetary confirmations.
- **Reordered or removed row.** Measure visible keyed rows before the change. Commit once, read final positions in a layout effect, and animate only displaced rows. Return focus to the next sensible action. Keep checkable rows stationary unless the user asked to group completed items.
- **Interruption.** On rapid input measure the current presentation, cancel stale animations, and settle toward the last valid target. Keep the navigation bar mounted, preserve scroll, and ignore late responses from abandoned views. With reduced motion, use direct state changes and keep all actions accessible.

## Selection and scale

Disable user selection and long-press callouts on decorative graphics, labels and controls only. Keep search, editing and useful copy targets selectable. Mark useful values with `data-copy` where appropriate. Avoid a document-wide copy or keyboard ban. Use a minimum 16 CSS px for mobile form input. Prevent accidental double-tap zoom on controls with touch-action. In a requested fixed-scale Mini App, constrain pinch gestures to the app surface, keep normal scrolling and assistive controls available and test on WebKit and Chromium. Host and OS settings can override viewport hints. Preserve browser zoom in ordinary web pages.

## Portable helpers

Copy only the required exports and their dependencies from [interaction.mjs](../assets/interaction.mjs). No framework is required. The helpers operate on browser DOM elements.

- `settle(element, frames, options)` cancels a previous helper animation on that element. The base styles must already describe the final state.
- `revealFrom(trigger, menu)` is a lightweight fallback for a simple popover if a full morph is unsuitable. Never stack it with [Flow](flow.md).
- `const finish = captureLayout(list)` reads visible elements with unique data-motion-key values. Call `finish()` after the DOM update. Use a layout effect in React.
- `attachSheetDrag(handle, sheet, dismiss)` returns a disposer. Call it when the sheet unmounts. Return false from dismiss to veto the gesture. Otherwise dismiss must close or unmount the sheet. Use an inner panel and keep the overlay anchored.
- `attachPress(button)` adds a local shine to an ordinary button with a full-size, decorative `.tma-face` child and [craft.css](../assets/craft.css). Add `.tma-touch` to the button. Put padding on the face. Keep the tap box stationary. Call the returned cleanup on unmount. Skip the helper on controls that already track the pointer.
- `scrollPositions()` stores the vertical offset of a scroll panel. Call `save(viewAndFilterKey, panel)` before leaving and `restore(viewAndFilterKey, panel)` once content has mounted. Use stable row anchors for virtualized or reordered lists. Clear the cache on account change.
- `selectionFeedback(previousId, nextId, bridge, enabled)` expects the Telegram UI adapter and stable primitive IDs. Invoke after a user-initiated selection commits. Avoid a second cue from the component.

For a swipe-down sheet, check a short drag, a quick downward flick, a long drag followed by a pause, a reversal before release, pointer cancellation and a vetoed dismissal. Use recent velocity at release. A fast initial motion followed by a pause should not dismiss a short pull. Check that the gesture never activates the row under the finger.

## Feedback

Use the [Telegram bridge](telegram.md) for short haptics only when a choice commits. Respect the product's persisted haptics preference and the host's capabilities. Keep a visible response for every action. Use one cue per event. Skip startup, scrolling, focus, repeated taps on the active destination, speculative saves and passive updates.

Sound is optional and off by default. If it helps distinguish a meaningful action, offer a separate local switch. `contactSound(enabled)` plays a brief filtered contact sound in response to a gesture. Use it after opt-in, for example to preview the setting or mark a completed task. Keep sound independent of haptic preference. Do not change device volume. Test with audio unavailable, muted, repeated input and both preferences disabled.
