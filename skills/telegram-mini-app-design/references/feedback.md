# Feedback after a gesture

Load [feedback.css](../assets/feedback.css) after the base styles. Import only the helpers you use from [feedback.mjs](../assets/feedback.mjs). Preserve existing app components when they already cover the behavior. Each helper has one job. Avoid animating a successful action, the row and a toast at once.

## Meaningful icon motion

- On save, update the heart's pressed state and its Heroicon fill or symbol first. Then call `animateIcon(svg, 'heart')` once. The helper moves the glyph inside a stable touch target. Do not animate every row after a list refresh.
- Use `'gear'` for a 30-degree turn, `'chevron'` for a disclosure inside a button with the updated `aria-expanded`, or `'check'` on an inline stroked SVG with a single path. Keep a default down chevron. Use an SVG dedicated to this motion so its transform is free. Repeated calls replace the current animation. The settled state must work without motion.

## One haptic per committed event

```js
import {haptics, undoToast, animateIcon, actionButton, delayedSkeleton} from './feedback.mjs'
const pulse = haptics(bridge, () => preferences.haptics)
if (selectedId !== previousId) pulse('selection')
```

Pass the app's [Telegram adapter](../assets/telegram/bridge.mjs) or equivalent. Enable haptics only with the person's preference. The default is off. A changed choice gets a selection tick. A completed user action can use `pulse('success')` or `pulse('error')`. A 65 ms guard absorbs duplicate calls. Skip haptics during scrolling, initial data, automatic validation and speculative saves. Keep button and switch hooks from firing a second cue. No browser vibration fallback. Test on a real phone before promising a physical response.

## Undo above navigation

```js
const toast = undoToast(document.querySelector('#toast'), {
  dock: document.querySelector('#dock')
})
toast.show('Удалено из избранного', () => restoreItem(item))
```

Mount an empty div after the dock, outside clipping and transformed ancestors. Keep both inside the theme scope. A new message replaces the previous one. The default action reads “Вернуть”. Pass a translated third argument to show, or omit the callback for a message alone. Horizontal swipe dismisses without undo. Holding, keyboard focus and a hidden document pause the five-second timer. Pass `duration: Infinity` for persistent recovery. Always provide another way to recover when needed. Never schedule a destructive write when the timer expires. The app owns the undo operation and any failure handling.

Use `--tma-toast-gap` to adjust the 10 px gap or `--tma-toast-bottom` without a dock. Dismiss before opening an overlay, moving the dock or changing account. Call `toast.destroy()` on unmount.

## One button through loading and completion

```html
<button type="button" id="save"><span>Сохранить</span></button>
```

```js
const button = document.querySelector('#save')
const action = actionButton(button, {pulse, onError: showRetry})
button.onclick = () => action.run(async signal => {
  const saved = await saveDraft({signal})
  return () => displaySavedDraft(saved)
})
```

Wrap all label content in the first span. Keep the button mounted. The helper owns busy and disabled ARIA attributes during the task and adds a sibling live region. Route activation through run. It rejects duplicate activation through the result phase, delays the spinner for 140 ms, draws a check or shows an error in the original bounds, then restores the label after 900 ms. Use `delay`, `settle` and `labels: {busy, success, error}` to adjust timing and translate announcements. Show an actionable explanation for errors. Reject failed operations and resolve only after confirmation. Use application-level protection for consequential writes.

## Recovery

Show a persistent result in the object or its destination. A toast can give immediate feedback, but it may disappear before someone reads it. After saving, check the visible row, the detail and the return state for the same value. Preserve the exact item and previous position on undo.

- Invalid field. Keep valid values. Explain the specific correction beside the field and associate it programmatically. Move focus to the first invalid field on submit. Example — “Выберите время после 14:30”.
- Confirmed failure. Stop progress and preserve the draft. Offer the smallest useful recovery. If the slot is gone, retain the day and other choices and show available alternatives.
- Unknown outcome after a booking, order or payment. A lost response can follow a successful write. Keep the original operation reference and check its status through the existing integration before offering another submission. Show “Проверить статус” only when supported. Keep a way back to that operation. Do not treat a timeout as a decline or show unverified success.

See [Apple feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) and the [GOV.UK error guidance](https://design-system.service.gov.uk/components/error-message/).

## A placeholder only for a real wait

Put `data-skeleton` on individual text or image slots inside a container. Give slots their final dimensions, aspect ratio and line height. Use noninteractive placeholders and hide dummy content from assistive technology. Preserve cached content during a refresh. Avoid shimmer loops. Optionally set `--tma-skeleton-color` for a neutral marker that suits the current theme.

```js
const loading = delayedSkeleton(results, {onError: showRetry})
await loading.run(async signal => {
  const items = await fetchItems({signal})
  return () => renderRows(items)
})
```

A new request supersedes a pending one. Fast requests skip the placeholder. Both task helpers accept an abort signal and an optional synchronous function returned after awaiting the result. Only the current request can run that function. Both return a boolean promise. Call `cancel()` when leaving and `destroy()` on teardown. Detach handlers the app installed. Aborting presentation cannot reverse an already committed server operation.

Run `python scripts/test_feedback.py` from the skill folder. Inspect white and dark, a narrow phone, reduced motion and a slow response. Check a failed save, a double tap, a swipe starting on Undo, an interrupted request, and idle animation count after completion.
