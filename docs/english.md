# Websites and Telegram Mini Apps

A single Codex skill for designing, building and reviewing browser websites and Telegram Mini Apps. It chooses the mode by destination. Request one explicitly when useful.

## Website mode

```text
$telegram-mini-app-design Website mode. Build a responsive ceramics store.
Let me choose a glaze, open a product page and return to the same filtered results.
Check keyboard and touch interaction on desktop and phone.
```

[Websites](../skills/telegram-mini-app-design/references/website.md) and Mini Apps share Apple-inspired typography, glass controls, a moving selection and transitions from their source. A website keeps its own links, browser history, scrolling and keyboard navigation. This includes sites promoting a Telegram bot. See the [browser kit](../skills/telegram-mini-app-design/references/web.md) and [control states](../skills/telegram-mini-app-design/references/website-interactions.jpg).

<img src="../skills/telegram-mini-app-design/references/website-layout.jpg" width="900" alt="The same festival schedule on desktop and phone with a visible date selector and first events.">

[Download the festival demo](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/website-demo.html) or [watch the transitions in MP4](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/website-motion.mp4). Open the HTML in a browser, choose a day, filter by format, and open an event. Bookmark it and go back to the schedule. The demo works offline.

For a self-contained HTML page run the following command from the repository root.

```sh
python skills/telegram-mini-app-design/scripts/audit.py index.html --site --matrix --out work/site-review
```

Use `--site-root` for a multi-file static export. Keep the report outside the public directory. See the [website review guide](../skills/telegram-mini-app-design/references/website-checks.md).

## Mini App mode

```text
$telegram-mini-app-design Mini App mode. Build a catalog inside Telegram.
```

The [Telegram guide](../skills/telegram-mini-app-design/references/mini-app.md) covers hosting, glass controls, gestures, safe areas and two themes. Browser previews of a Telegram Mini App still use this mode. When both products are requested, keep separate entry points and tests.

[Русский](../README.md) &emsp; [Skill instructions](../skills/telegram-mini-app-design/SKILL.md) &emsp; [Download the skill](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/telegram-mini-app-design.zip)

<img src="booking.png" width="700" alt="A tennis court booking example in light and dark modes">

## Visual identity

Compare departure times and fares in aligned columns. Keep the route, seat and total together when reviewing a trip. In a library, let covers help people recognize books. Compare layouts at the same size with the same data and check how people choose, see the result and recover from a mistake.

[White theme](../skills/telegram-mini-app-design/references/composition-light.png) &emsp; [Dark theme](../skills/telegram-mini-app-design/references/composition-dark.png) &emsp; [Design decisions](../skills/telegram-mini-app-design/references/composition.md)

[Art direction](../skills/telegram-mini-app-design/references/direction.md) &emsp; [Accent and contrast](../skills/telegram-mini-app-design/references/accent.md)

[Numeric search](../skills/telegram-mini-app-design/references/match.md) highlights matching ASCII digits across spaces with a soft background. You can exclude a fixed prefix. Clearing the query removes all highlights.

## Tasks and habits

In the [native checklist](../skills/telegram-mini-app-design/references/checklist.md), tap the row or press Space on its checkbox. A two-stroke check appears as the task moves to the start of the completed group. Unchecking restores the original position. Ordered routines can keep their sequence.

## Install

Send this message to Codex.

```text
$skill-installer install https://github.com/skat111/miniapp-design-sdk/tree/main/skills/telegram-mini-app-design
```

Alternatively, extract the release ZIP into `$CODEX_HOME/skills` or the default `~/.codex/skills`. The resulting path should end in `skills/telegram-mini-app-design/SKILL.md`.

On the next turn, try this request.

```text
$telegram-mini-app-design Build an offline prototype for booking a tennis court.
Keep the selected time and total together. When the date changes, reset the
time and disable confirmation until the user picks a new slot.
Check both themes at phone size and review the rendered screens.
```

To verify an installation, run `python scripts/check_skill.py` inside the installed skill directory with Python 3.10+. The offline package check uses the standard library. See [browser setup](../skills/telegram-mini-app-design/references/audit.md#native-interaction-checks) for behavioral tests. The release ZIP contains the skill. The example projects live separately in the repository.

## Reader and gestures

Try opening a story near the bottom of the list. Its cover stays sharp as the detail view grows from the row and its title comes into focus. Back folds it into the same place. [Use this transition for books, phone numbers and other listings](../skills/telegram-mini-app-design/references/detail.md).

[Download the offline reader](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/reader-demo.html). Drag across the dock, scroll until search folds away and reverse direction. Search and return to check view memory. Open a story and return from the left edge where the host allows it. Long-press a cover to save it. Remove it, hold the undo message or swipe it away. Try magnetic text sizes and save.

The demo uses local storage for preferences and favorites. A simulated save shows busy and success states. Append `#slow` and reload to try the skeleton fixture. Host haptics require a supported Telegram client and SDK. [Source](../examples/reader) and [interaction checks](../skills/telegram-mini-app-design/references/audit.md#native-interaction-checks).

## Floating bottom sheet

[Download the offline court map](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/sheet-demo.html). Choose a price on the map. Pull the glass preview to the middle stop, then flick it up into a scrollable page. Choose a time to try a dismissible dialog. Use the handle, drag or press Escape. The fictional booking only lasts until reload. [Usage guide](../skills/telegram-mini-app-design/references/sheet.md) and [demo source](../examples/sheet).

## Liquid expansion

[Download the offline demo](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/flow-demo.html) and open it in a browser. Press the ellipsis, slide to an item and release. Search, font size, filter, creation and deletion confirmation use the same transition. The demo only modifies temporary sample notes.

<img src="flow.gif" width="390" alt="A menu grows from its button and returns to it">

The recording plays at half speed. See the [integration guide](../skills/telegram-mini-app-design/references/flow.md). Build the demo with `python examples/flow/build.py` from the repository root.

For triggers inside a scrolling list, set `data-flow="tap"` on the wrapper before initializing the menu. A swipe starting on the button scrolls the list. A tap opens the menu.

## Glass switches and sliders

Open **Аа** in the notes demo. Press and drag the slider to change the font size, then hold the bold switch to see its track through the moving thumb. [Install the controls](../skills/telegram-mini-app-design/references/lens.md) on native checkbox and range inputs.

<img src="lens.gif" width="390" alt="A glass slider and switch change text size and weight">

## Merging buttons

[Use Drops](../skills/telegram-mini-app-design/references/drops.md) for adjacent playback or story controls. Their surfaces join under pressure and separate on release. Icons stay sharp and dragging triggers no action. Choose a color blend, refractive glass over a photo or a blue action on a dark toolbar.

## Button to dialog

Use this for short tasks such as booking a slot, renaming a list or confirming an order. The demo uses a simulated checkout.

[Download the offline demo](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/grow-demo.html). Press **Оплатить**, then **Привязать карту** and **Заполнить**. Confirm the test card, then the simulated order. The primary action grows into one measured surface and returns to its starting position. Each step has a 500 ms guard against duplicate activation.

<img src="grow.gif" width="390" alt="One button expands to show an order, a simulated card and a confirmation">

Use test data only. The demo has no network or payment integration. See the [integration guide](../skills/telegram-mini-app-design/references/grow.md) and [example source](../examples/grow).

## Theme and tab changes

Press the moon or sun in the dialog demo. A [soft reveal](../skills/telegram-mini-app-design/references/theme.md) spreads from the button. Tap again to reverse it. In a standalone browser the initial palette follows the OS. With an injected Telegram SDK the demo uses the host palette and fades on host changes. Reduced motion applies the palette immediately.

Open a selected tab directly on useful controls or content. The audit flags repeated tab headings for review. Keep meaningful context such as a date or an item name.

## Catalogs and prices

Compare the actual offers. Show verified common terms once and retain exceptions beside the relevant item. A local save gets a clear verb and undo. The audit highlights repeated amounts, joined units, clipped header controls and ambiguous action labels for review.

[Catalog guide](../skills/telegram-mini-app-design/references/catalog.md) &emsp; [Optional row styles](../skills/telegram-mini-app-design/assets/catalog.css)

## Try the example

Open [the local HTML example](../examples/booking/index.html) from a checkout. It runs without a build or account. It uses synthetic data and never sends a reservation.

To run the optional browser checks, use a Python 3.10+ virtual environment from the repository root.

```sh
python -m pip install playwright pillow
python -m playwright install chromium webkit
python skills/telegram-mini-app-design/scripts/check_skill.py --browser chromium
python skills/telegram-mini-app-design/scripts/check_skill.py --browser webkit
python examples/sheet/build.py
python examples/sheet/test_demo.py
python examples/reader/build.py
python examples/reader/test_reader.py
python skills/telegram-mini-app-design/scripts/audit.py examples/booking/index.html --flows examples/booking/flows.json --matrix --out work/review
```

Open `work/review/index.html` to compare screenshots, flag small targets and inspect the results of each action. Review translucent surfaces visually. Test host gestures, keyboards and haptics in a real Telegram client.

The Art direction section shows color samples from text controls and points out wide actions repeated across adjacent rows. Review these in context. Neither observation changes the score.

[Audit guide](../skills/telegram-mini-app-design/references/audit.md) &emsp; [Product patterns](../skills/telegram-mini-app-design/references/products.md) &emsp; [Third-party notices](../README.md#источники-и-лицензии-компонентов)
