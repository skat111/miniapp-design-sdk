# Telegram WebApp integration

Use the [Telegram Mini Apps documentation](https://core.telegram.org/bots/webapps#initializing-mini-apps) for host capabilities. The [bundled SDK](../assets/telegram/telegram-web-app.js) is a snapshot of [Telegram's script](https://telegram.org/js/telegram-web-app.js?65). Keep it unchanged. Read only the relevant methods if necessary.

1. Inspect the target's entry point and any existing SDK wrapper. Reuse an existing bridge and preserve its initialization, authentication, router and native button ownership. Load only one SDK.
2. For a fresh app, copy the bundled file to a served JavaScript path. Load it in the document head before application code with `<script src="/telegram-web-app.js"></script>`. Adapt the URL to the deployment base. Use a regular script so initialization finishes before modules read the host. For a standalone HTML preview the same source can be inlined once.
3. Optionally copy [bridge.mjs](../assets/telegram/bridge.mjs) into the app. Instantiate it once on the client after the SDK is available. The adapter handles presentation only. Treat launch parameters as untrusted. Keep initData out of logs, sample files and browser URLs you construct. For authenticated flows use the app's validated server session.

```js
import { telegramUI } from './bridge.mjs'
import { themeMotion } from './theme.mjs'
const host = telegramUI()
function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  host.syncChrome(dark)
}
applyTheme(host.isDark())
const palette = themeMotion(applyTheme)
const unsubscribe = host.onTheme(dark => palette.set(dark))
// Once the first usable screen has mounted
host.ready()
// On teardown, call unsubscribe() and palette.destroy()
```

Copy the [theme module and stylesheet](theme.md) alongside the adapter for animated updates. To keep the adapter independent, pass applyTheme directly to host.onTheme. Use [keyboard layout](viewport.md) for a covered action and [host feedback](feedback.md) for opt-in haptics. Route Back to the topmost overlay before a detail route. Leave custom edge return off when Telegram or the OS owns it. In React, keep theme state in the app, subscribe in an effect and return the unsubscribe function. Sync native chrome on local changes too. Use ready({expand:true}) only for layouts that benefit from full available height. Leave fullscreen and vertical swipe behavior unchanged unless the design needs them.

- Use the SDK's --tg-viewport-stable-height for the settled app shell. Respect the four system and content safe areas. Keep fallback CSS for a normal browser. See [dock spacing](glass.md#floating-bottom-capsule). For live sizing during transitions use viewportChanged and check isStateStable before locking dimensions.
- Assign one owner to Back. For a secondary view use `const release = host.back(goBack)`. Call release before replacing the handler and on exit. At the root use `host.back(null)` if this shell owns the button. Hiding the button alone leaves previous subscriptions intact. Keep the topmost overlay responsible until its close completes. For a [sheet](sheet.md) check the dialog's `open` property during travel. Preserve the running task across navigation.
- For opt-in vibration use a single [haptics adapter](feedback.md). Call it once on a user-committed change, using the saved preference. Do not also call `host.selectionChanged()` for that event. Skip startup, intermediate drag frames and repeated taps.
- Verify startup with and without a host, themeChanged, safe areas, Back, repeat navigation, viewport resizing and old clients. State whether tests used a simulated bridge or a real Telegram client.
