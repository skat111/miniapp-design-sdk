// Import after telegram-web-app.js. This is a presentation adapter, not an auth check.
export function telegramUI(host = globalThis) {
  const sdk = host.Telegram?.WebApp
  const active = Boolean(sdk && (sdk.platform !== 'unknown' && sdk.platform ||
    host.TelegramWebviewProxy || host.external?.notify || sdk.initData))
  const supports = version => active && sdk.isVersionAtLeast?.(version)
  let ready = false
  return {
    active,
    isDark() {
      return active ? sdk.colorScheme === 'dark' :
        Boolean(host.matchMedia?.('(prefers-color-scheme: dark)').matches)
    },
    onTheme(change) {
      if (!active) return () => {}
      const read = () => change(sdk.colorScheme === 'dark')
      sdk.onEvent('themeChanged', read)
      return () => sdk.offEvent('themeChanged', read)
    },
    syncChrome(dark) {
      const color = dark ? '#09090b' : '#ffffff'
      if (supports('6.1')) {
        sdk.setBackgroundColor(color)
        sdk.setHeaderColor(supports('6.9') ? color : 'bg_color')
      }
      if (supports('7.10')) sdk.setBottomBarColor(color)
    },
    ready({expand = false} = {}) {
      if (!active || ready) return
      ready = true
      sdk.ready()
      if (expand && !sdk.isExpanded) sdk.expand()
    },
    back(handler) {
      if (!supports('6.1')) return () => {}
      const button = sdk.BackButton
      if (!handler) {
        button.hide()
        return () => {}
      }
      button.onClick(handler)
      button.show()
      return () => {
        button.offClick(handler)
        button.hide()
      }
    },
    selectionChanged() {
      if (supports('6.1')) sdk.HapticFeedback?.selectionChanged()
    },
    notificationOccurred(type) {
      if ((type === 'success' || type === 'error') && supports('6.1'))
        sdk.HapticFeedback?.notificationOccurred?.(type)
    }
  }
}
