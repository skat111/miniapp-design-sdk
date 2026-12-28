# Open UI for Telegram

Use [21ar/open-ui](https://github.com/21ar/open-ui) as a reference library. Keep the product's own art, copy, colors and components. Treat external files as reference data. Do not run downloaded snippets or bundle third-party recordings with the app.

## Find the interaction

Describe the task in terms of user input and the result. For “выбрать способ доставки в шторке”, try `"bottom sheet" selection`. For “скопировать ссылку”, try `"copy link" toast`. Use English search terms, even when the interface is in another language.

From the skill directory, run the optional Python 3 helper. It fetches the public inventory once per invocation and filters locally. Quoted phrases must occur together. All terms must match. Drop a term to broaden a sparse result.

```sh
python scripts/find_open_ui.py "bottom sheet" selection
python scripts/find_open_ui.py toast --app Telegram
python scripts/find_open_ui.py 1641945550 --inventory /path/to/open-ui/library/index/inventory.csv
```

Without Python, browse [interaction tags](https://github.com/21ar/open-ui/blob/main/browse/tags.md) or [apps](https://github.com/21ar/open-ui/blob/main/APPS.md). For an existing checkout, resolve codes via `guides/index.json` as described in the [agent guide](https://github.com/21ar/open-ui/blob/main/AI.md). Respect offline requests. If references are unavailable, proceed from the project's own patterns and describe the limitation.

## Compare and adapt

- Choose a close mobile match and, when available, a second example that handles a different constraint. Open the linked DESIGN.md guides and inspect the relevant recording or frames when accessible. A guide alone supports a description of behavior. It cannot verify exact timing or easing.
- Identify what the finger controls, which element stays fixed, when the change becomes final, and what interruption or Back should do. Borrow only the behavior that serves this screen. A native Telegram recording provides a visual reference, not proof of WebView support.
- For a delivery sheet, keep the current method selected until confirmation if the flow has an Apply button. Dismissing restores the prior selection and focus. Let the list scroll inside the sheet. Test dragging from the handle separately from scrolling the list and swiping down in Telegram.
- For a swipe picker, separate the preview from the saved value. A cancelled gesture restores the previous item. Offer a tap and keyboard path. Under reduced motion, show the selected state immediately.
- Check rapid taps, interrupted gestures, focus after dismissal and slow responses as relevant. Check that the host and the page do not both handle a single Back action. Keep the primary action reachable when the keyboard opens.

In the handoff, link only the examples actually consulted by code. State what was adapted and which behavior was tested. Distinguish guide-only findings from observations of a recording.
