# Smooth Telegram Mini Apps

Treat responsiveness as part of the design. Keep the requested visual identity, gestures, content and native behavior during optimization.

## Establish a baseline

Save the unmodified release build. Pick a repeatable scenario with synthetic data. Record the browser engine, screen size, device scale, touch or mouse, CPU throttling, host simulation, cache, network, theme and renderer. Include the first meaningful content, a tap on a busy list, typing and clearing a query, scrolling to both ends, opening and dismissing a sheet and repeated navigation. Keep the action counts and data identical for comparison.

Use a release build without debug tooling. Measure delivered bytes, the first visible content and main-thread work during the scenario separately. A splash screen can make first paint misleading. Also check when the first row becomes actionable. Use browser traces to attribute long tasks to scripts, layout, paint or compositing. Record scroll frame intervals and their tail, missed input and idle activity. Capture comparable screenshots separately from timing. Alternate old and new builds and compare medians of at least three runs where practical. Report the measured units, method and any regression. Never infer a frame-rate gain from a smaller bundle.

## Interaction cost

- Include only the [navigation](navigation.md), [viewport](viewport.md), [context](context.md), [feedback](feedback.md) and [lens](lens.md) code actually used. Share one performance monitor and one haptics adapter. Delegate list actions, precompute searchable strings, and retain keyed rows for small catalogs. Virtualize long lists. Avoid rebuilding covers, icons and controls on each keystroke.
- Read geometry at gesture start or once per frame after a viewport change. Collapse repeated movement into one pending frame. Use transforms and opacity. Change the header material only when content actually passes behind it. Keep blur off list rows. Avoid forced layout after each write. Use one overlay at a time.
- Leave no frame polling, shimmer or decorative motion in idle, unmounted or hidden views. Clear timers on teardown, cancel pending requests when possible and reject late results. Preserve action outcomes and cancellation at every quality level. At level 3 use a solid backdrop for the header, dock and context menu. At level 4 omit ornamental movement. Keep direct manipulation responsive.
- In the same build and viewport compare repeated typing, list travel, a dock drag, a menu and a return. Record the median and 95th percentile of update costs separately from frame intervals. Stop input, wait for the longest transition and sampling window, then count scheduled callbacks during a quiet interval. Check both a throttled browser and physical devices when available.

## Adaptive glass and asset budget

Prefer full Liquid Glass on iPhones, iOS Telegram and capable devices. A coarse CPU hint alone must never demote an iPhone. Respect reduced transparency and forced colors. Keep controls usable immediately, then enhance the visible glass after initial paint. Use the kit's shared WebGL engine on the dock and high-value actions. Use native material for dense controls. If the context fails, is lost or cannot be created, retain the CSS original. Ensure overscan never expands scroll width. Exercise both paths, including rotation.

### Animated Telegram stickers

Choose art only when it clarifies a state. A hearts sticker suits an empty favorites view. Leave the inventory and the rental confirmation focused on the decision.

- When the supplied source is animated TGS, preserve its original motion by default. Keep the selected compressed file, reserve its dimensions and load one compatible player on demand. Reuse an existing player when available. Skip the rest of the pack and measure the final bytes.
- Play once on entering the visible state. Make a tap replay possible with an accessible label. Keep the final pose legible. Avoid restarting on a data refresh or every render. Pause when covered or backgrounded and release the instance when leaving the state.
- For reduced motion, decode failure or a measured device limit, show a representative still at the intended pixel density or keep the text and action alone. Never show a blank first frame or a broken image. A fallback on a constrained device should not turn into a static default for everyone.
- Confirm the drawing changes between two frames during playback, stops at rest and can replay. Check the quiet version separately and confirm the group stays centered in both themes. A saved PNG alone cannot verify motion.
- Use only assets permitted for the target project. Exclude private archives, individual stickers and user screenshots from public skill packages.

## Respond to observed frame delays

Use [performance.mjs](../assets/performance.mjs) when the screen contains costly live optics. One monitor per app shell is enough. Default to full quality. Respect reduced transparency, forced colors and reduced motion independently. Keep the selected tab, focus, touch response and text resolution identical at every level.

The default target is 60 frames per second. Adjust budgetMs to a known deployment target. Each sample covers 24 active intervals. Five intervals above 1.5 times the budget in two consecutive samples lower quality one step. Five stable samples with at most one slow interval each restore one step. Ignore long suspension gaps. Tune against traces on the target device.

| Level | Cumulative change |
| --- | --- |
| 0 | Update live material at the normal cadence. |
| 1 | Refresh the background texture every other rendered frame. Continue to track the finger each frame. |
| 2 | Render the refraction texture at 75% per dimension. Keep labels and icons at native resolution. |
| 3 | Reduce the four edge blur masks to two. |
| 4 | Drop decorative travel and press light. Keep state feedback and direct manipulation. |

```js
import {observePerformance, setBackingSize} from './performance.mjs'
let frame = 0
const watch = observePerformance(document.documentElement, {
  onQuality(q) {
    // Use this only for an app-owned canvas with independent CSS dimensions.
    if (setBackingSize(canvas, canvas.clientWidth, canvas.clientHeight, q)) {
      resizeRenderTargets(canvas.width, canvas.height)
    }
    frame = 0
  }
})
// In the existing active render pass, with no second draw loop
function drawActiveFrame() {
  if (frame++ % watch.value.sampleEvery === 0) refreshBackdrop()
  drawLensAtCurrentInput()
}
```

Adapt the renderer calls to the app. Refresh immediately on content or size changes. Call setBackingSize on resize too. Leave a third-party renderer's buffers alone unless its API exposes them. The monitor exposes the settings. It cannot change a renderer's sampling or pixel ratio by itself. The supplied [blur](../assets/blur.css) and [motion](../assets/craft.css) styles consume the root data-tma-quality attribute for levels 3 and 4.

Scroll, touches, input, keys and transition starts wake the sampler for 520 ms after the last event. Call `watch.wake()` from an existing custom drag or render path when necessary. Use `watch.destroy()` on unmount. Confirm no callbacks at rest and test both directions of quality changes. Collect no identifying device data.

## Choose a rendering path

- Prefer one moving highlight and native overflow. Use an optically convincing CSS material for repeated controls. On a constrained device reduce background sampling, keep outlines readable and retain the moving selection. Reserve live refraction for a measured benefit. Avoid separate WebGL contexts for each row or fixed control.
- Limit live blur to small visible regions. Avoid stacking several full-width backdrop filters, a full-screen blur and a GPU canvas. Try a masked blur on one edge, a soft gradient or a more opaque material. Compare the result over text while moving. Respect reduced motion, reduced transparency and increased contrast.
- Use feature detection. CPU and memory hints can be absent or imprecise. Treat them as optional hints for a cheaper visual path. Preserve the same features and theme. Check the fallback directly. Avoid collecting device fingerprints.
- Stop animation loops, observers and timers when their surface is hidden or unmounted. No idle redraw on a still screen. Cancel stale transitions. Keep drag data local and move a single layer using transforms. Measure coordinates once at gesture start and restore the selection on cancellation.
- Observe boundaries with IntersectionObserver or a stable equivalent. Keep scroll listeners passive when needed. Batch geometry reads before writes. Avoid rebuilding observers or synchronously measuring the full list on each keypress. Keep focus and scroll position when returning.

## Cut initial and repeated work

- Inspect the production bundle by dependency. Include the used icons, controls and styles. Keep the project's stack when it performs well. Measure the maintenance and compatibility cost before replacing a library. Preserve license notices.
- Use local WOFF2 where appropriate. When permitted, subset only with verified language coverage, digits, prices, punctuation, and fallback fonts for user input. Keep the original font license. Avoid duplicate weights, oversized data URLs and repeated SDK loads.
- Cache stable selectors and list items by identity. A favorite change should touch one row and its derived state. Avoid hidden-view rerenders. For large lists benchmark pagination or virtualization including keyboard focus and the final reachable result. Skip complexity on short lists.
- Load data without blocking interactions. Cancel obsolete searches, guard out-of-order results and reuse cached data. Do not mask a slow render with a longer animation or fixed timeout.

## Cross-device pass

| Environment | Check |
| --- | --- |
| iPhone / WebKit | Safe areas in portrait and landscape, dynamic viewport, opening and closing the keyboard, native scrolling, sheet drag, Back and sticky search. |
| Android / Chromium | 360 px width, higher pixel density, CPU throttling and economical rendering. Check rapid typing, interrupted motion and back navigation. |
| Desktop | A narrow Telegram window and a wide browser. Test resize, scroll wheel, pointer, keyboard arrows, focus, Enter, Escape, hover and the final row above the dock. |
| All | Both themes, missing WebGL, offline or slow network where relevant, repeated actions, foreground return and no accumulating listeners. |

A test in WebKit on a workstation is an engine check. Describe emulation, CPU throttling, a simulated Telegram bridge and physical device testing separately. Never promise zero lag on untested devices.
