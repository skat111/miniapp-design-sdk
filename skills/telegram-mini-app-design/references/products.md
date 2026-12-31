# Product patterns

Choose the nearest task. Use its primary action and two failure cases to design the first prototype. Treat the examples as hypotheses. Match the user's domain, language and existing architecture. For a visual demo, keep the actions local and label simulated outcomes accurately.

## Marketplace and rentals

- Follow [Catalogs and comparison](catalog.md). Check the complete rate, unit, period, minimum and exceptions. Show a verified common tariff once. Keep differing or uncertain terms with their listing. Give the open and save actions separate targets.
- Open the [item detail](detail.md) from its identifier. Preserve search and scroll. Recalculate totals as terms change. Use [a sheet](sheet.md) for extended filters. Distinguish a local quote from a booking and a charge.
- Verify a minimum period, a longer period, an unavailable item and removal of the last favorite. Check currency identity against the [brand guide](brand-marks.md).

## Wallet

- Anchor the screen on the available balance or the ledger, according to the task. Group activity by date. Distinguish pending, completed and failed entries using words and signs. Keep amounts aligned.
- Make the privacy control unambiguous. Define what it masks. Maintain that state on return from detail. In a transfer review keep recipient, unit, fee and total together.
- Check zero and large amounts, long addresses, a pending entry and a rejected operation. Keep copy available on identifiers. Avoid speculative success feedback.

## Subscription

- Show current access and its end or renewal date first for a returning customer. For a new customer use a short benefit comparison followed by the billing period. Keep the actual charge beside the action.
- Switching periods updates the charge, frequency and action together. Use a switch only for a binary choice. Keep cancellation and restoration findable where relevant.
- Verify the annual amount, expiry, retry and an existing subscription. A monthly equivalent must never be the only price for an annual charge. Avoid invented savings and artificial urgency.

## VPN

- Give connection state and the actual host or region visual priority. Use one start or stop action. Open a location list from the current region. Return to the same selection and scroll offset.
- Show a cancellable pending state and a clear retry when supported. Keep the current server visible during reconnection. Stop looping decoration once stable.
- Verify permission denied, no usable locations and a connection lost after success. Show only measured latency. A visual mock must not claim device protection.

## Short checkout

- When the app owns the confirmation UI, [grow the action into a review](grow.md). Keep the amount, currency and method visible. Let a brief edit change the height of that same surface.
- Check double activation, cancel, declined payment and retry. A visual prototype uses test data only. Keep the real payment provider or host in control of live entry and authorization.

## Store

- Use actual product media at consistent scale. Keep product names, variants and prices on a predictable grid. Switch to rows when model numbers or compatibility dominate.
- Select an available variant before adding it. Show the choice in the cart. Keep quantity changes local to the row and its derived total. Restore the catalog position on return.
- Verify sold-out variants, changed price, quantity limits, a failed update and removal of the last line. Avoid duplicate category chips and decorative badges.

## Habit tracker

- Lead with the selected date and checkable rows. Add a compact date switcher if changing days is frequent. Keep progress near the action when useful. Put optional history charts behind an explicit request for trends. Avoid per-row decorative symbols, duplicate dates and headings for tiny groups.
- Use a [native checkbox](checklist.md) and a full-row label. Group independent tasks by completion. Keep a prescribed routine in its original sequence. Save separate state for each local date. Verify reversal after changing days and after reload.
- Verify the first day, a skipped day, a long habit title, undo, repeat taps and changing dates. Never invent a streak or show an empty chart before the first record.

## Booking

- Choose the comparison axis by the actual question. For “when can I go?” anchor the times in one column and keep the class and availability together. For “when is this class next?” lead with the chosen class and compare its dates. Omit a repeated heading or a full-width action on every option when the row itself opens a review. Keep an accessible name with item and time, and make unavailable rows visibly distinct.
- Put the resource, duration, date and available slots in reading order. Group slots around the decision, such as morning and evening on a dense day. Make local time clear when zones differ.
- Invalidate a stale slot when the day changes. Restate date, start, end and applicable price beside the final action. Preserve valid input if a slot is taken.
- Verify an unavailable day, a last slot, a stale confirmation and returning to edit. Prevent a double submission. A success state names exactly what was reserved. Keep the booking discoverable after changing dates, show how to change or cancel it when available, and update capacity everywhere. When the result is uncertain, [check the original request](feedback.md#recovery) before another attempt.

## Personal account

- Identify the account with minimal recognizable information. Group actual tasks such as access, notifications and help by consequence and frequency. Separate sign-out and destructive actions.
- Use switches for immediate settings, disclosure controls for navigation and Save for drafts. Restore focus after editing. Announce failed saves and preserve input.
- Verify a missing profile photo, long display name, a failed preference update and a cancelled destructive action. Avoid greetings, vanity statistics and repeated account headers.

## Cross-check

Compare a five-second view of the primary screen and the return state. Cover the product name. The content, hierarchy and first action should still identify the task. If several products look interchangeable, change their information order or interaction before adjusting their appearance.
