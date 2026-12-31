# Catalogs and comparison

## Inspect the data before drawing

Identify what changes the user's choice. Compare a typical item, the longest label, the last item, an exception and a saved item. Check the actual data model for amount, unit, billing interval, minimum duration, fees and availability. Keep the result as a short working note. Use sanitized fixtures when needed.

| Evidence | First screen |
| --- | --- |
| The source guarantees a common tariff | Show the rate, unit and interval once beside the list. Keep it available while comparing. Give the identifier and its distinguishing part visual priority. |
| The rate is common but minimum terms vary | Keep the rate shared. Show each exception's minimum period and minimum total next to that item, including in search and favorites. Constrain its editor to valid choices. |
| Rates differ | Align prices and units with the corresponding item. Keep differing commitments, discounts and unavailable states local. Show a clear basis for comparison. |
| Only the current search results or loaded page match | Preserve item-level pricing until the scope of a common tariff is known. A matching sample proves nothing about the next page. |
| Saved choices have individual terms | Show those actual terms and totals on the saved list even if the original catalog has a single rate. |

For instance, a collection priced at 8 credits per week can show “8 кредитов за неделю” once. At three weeks update the summary to “24 кредита за 3 недели”. If the last offer costs 12 credits per week, preserve its own rate and the others' rates. If only its minimum changes to three weeks, show that minimum and a minimum charge of 24 credits at the common rate. A common headline must never hide an exception. Avoid changing row structure with every keystroke. Recheck the rule when inventory changes.

## Compose one decision at a time

- Put search and the first useful results within quick reach. Give a common editable price a chevron, an accessible name and a comfortable hit area. If people constantly compare durations, keep the relevant control inline. Move infrequent configuration into one editor. Avoid a wall of equally prominent glass capsules.
- In an active search, [mark the entered digits](match.md) with a soft background. Keep glyphs aligned and the full accessible name intact. For a fixed prefix, search the variable part and accept a pasted full identifier. Never inject the query as HTML.
- Start with the actual inventory. Avoid invented categories, prominent pattern filters and automatic emphasis on repetitions. If the product requires pattern matching, expose it as an explicit option and clear its marks on reset. Keep the query and scroll position on return.
- Align identifiers, grouping digits naturally. Keep a shared prefix readable with less emphasis. Use tabular numerals, a real space between value and unit, restrained separators and stable independent open and favorite targets. Use a short glass layer where content passes behind controls. Leave repeated rows simple.
- Keep the identifier sharp during [expansion](detail.md). Restore the exact search, position and focus on return. A compact picker can use [Flow](flow.md). An extensive filter can use [a sheet](sheet.md). Choose one transition per action.
- Recalculate the total immediately. Keep duration, currency, consequences and status clear before commitment. A quote does not establish availability. Save a reversible draft directly with a verb, success feedback and [undo](feedback.md). Name the destination after the stored object. Keep a real order review, amount due and required host confirmation for an actual purchase. Never simulate a completed reservation on local save.
- Respect the supplied brand and artwork. Check project assets before drawing placeholders. For an empty collection use a relevant supplied [animated sticker](performance.md#animated-telegram-stickers) when available. Keep the list free of decorative art.

## Recover without starting over

Distinguish a collection with no items, an empty result, a server error and data still loading. Preserve the query and filters on a failed request and retry that request. If the query still matches items outside the filters, show “С этими фильтрами ничего не найдено” and “Сбросить фильтры” beside the results. Keep the typed text. For a query with no matches offer “Очистить поиск” and preserve other filters. If the cause is unknown, describe the result neutrally and let people change each active criterion. Keep editing and recovery reachable with the keyboard open.

## Optional example

Adapt [catalog.css](../assets/catalog.css) to existing components. This example uses a shared rate. Include both real interaction handlers and the project's icon sprite. Update the pressed state, icon and label together. Use a separate element for each row's own price inside the open button only when needed, for example `<span data-price>12 кредитов за неделю</span>`. Place a real space before the price in the button text.

```html
<p id="rate">8 кредитов за неделю</p>
<div role="list" aria-label="Номера" aria-describedby="rate">
  <div role="listitem" data-catalog-row>
    <button type="button" data-catalog-open>
      <span data-catalog-id><span class="secondary">+888</span> 1234 5678</span>
    </button>
    <button type="button" data-catalog-save aria-label="В избранное +888 1234 5678" aria-pressed="false">
      <svg aria-hidden="true" viewBox="0 0 24 24"><use href="#HeartIcon"/></svg>
    </button>
  </div>
</div>
```

## Review

Capture start, settled scroll, end, selected item, save and return with the same data at 320px and a typical phone width. Test a long total in both themes and enlarged text. Compare complete items visible above the dock, steps to the result and visibility of the rate. Reject a denser version if it reduces hit areas or hides conditions. Inspect the edges for clipped controls after the header settles. Listen to the accessible names. Confirm that tapping a heart never opens the item.

Change one rate or minimum in the last fixture and repeat. Check a matching subset, an unknown fee, the last favorite, a failed save and undo after replacing a saved draft. Verify persistence after reload. Run the [design audit](audit.md) and review any warnings against the source.
