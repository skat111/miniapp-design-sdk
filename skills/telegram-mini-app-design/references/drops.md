# Merging buttons

Use Drops for two to six neighboring controls on one horizontal surface, such as a photo viewer, playback controls or a story toolbar. A touch grows a silhouette. Pulling toward a neighbor forms a bridge. Release separates them. Only the material joins. Each button keeps its own target, action, accessible name and focus ring.

Choose [Flow](flow.md) for a menu, [Grow](grow.md) for a button that becomes a dialog, [Lens](lens.md) for a slider, [navigation](navigation.md) for destinations. Keep ordinary actions, list rows and unrelated or destructive choices independent. Never attach two press or drag controllers to one button.

## Color

Copy [drops.css](../assets/drops.css) and [drops.mjs](../assets/drops.mjs). Assign colors from the [product palette](accent.md). Place each icon or label inside its button. Leave space around the group for the expanding edges.

```html
<link rel="stylesheet" href="./drops.css">
<div data-drops id="playback" role="group" aria-label="Воспроизведение">
  <button type="button" style="--drop-color:#1266c5;width:88px;height:52px">Назад</button>
  <button type="button" style="--drop-color:#194897;width:88px;height:52px">Далее</button>
</div>
<script type="module">
  import { bindDrops } from './drops.mjs'
  const row = document.querySelector('#playback')
  const playback = bindDrops(row)
  // Bind the app's two normal click actions. Dispose on unmount.
</script>
```

- A small SVG filter blurs and thresholds only colored shapes. Leave icons, labels, focus and the page outside that layer. Start with a 14 px gap, 8 px blur and gain 20. Use `playback.configure({blur:8, sharpness:20})` for tuning. More blur joins earlier and can erase small shapes. Inspect the smallest button before raising it. Call `playback.refresh()` after changing inline colors or positions. Call `playback.destroy()` before replacing the group or changing membership.
- Keep each target at least 44 by 44 CSS px. Preserve about 24–32 px of room around the moving silhouettes where possible. If a parent clips the bridge, move the controls inward or reduce their size. Never clip to a resting button outline. Test at 320 px and with large text.
- Handle actions via native `click`. Movement beyond 8 px, cancellation and lost capture suppress pointer activation. Dragging across a neighbor must never select it. Preserve vertical scrolling by default. Allow `data-drops-axis="free"` only on a fixed, non-scrolling surface where vertical drag has no competing gesture. Keep keyboard activation and disabled states.

## Photo glass and story controls

Add [drops-glass.mjs](../assets/drops-glass.mjs) only for these surfaces. Pass the renderer explicitly. Use a local or CORS-readable image with centered `object-fit:cover` and the row entirely inside it. The photo renderer bends the outer 20 px, keeps the center calm and brightens under pressure. Use the SVG treatment over moving video or unknown backgrounds. Never take a page screenshot to simulate refraction.

```html
<figure style="position:relative;margin:0;overflow:hidden;border-radius:28px">
  <img id="photo" src="cover.webp" alt="Дюны на закате"
       style="display:block;width:100%;height:360px;object-fit:cover">
  <div data-drops="glass" style="position:absolute;inset:auto 0 0">
    <button type="button" style="width:82px;height:52px">Назад</button>
    <button type="button" style="width:82px;height:52px">Далее</button>
  </div>
</figure>
<div data-drops="story" style="gap:2px;padding:20px 14px;background:#090909">
  <button type="button" aria-label="Назад">←</button>
  <div data-drop-fixed style="flex:1">
    <button type="button" style="min-height:44px;background:none;border:0;color:inherit">Правка</button>
  </div>
  <button type="button" data-drop-blue style="width:86px">Далее</button>
</div>
<script type="module">
  import { bindDrops } from './drops.mjs'
  import { createDropGlass } from './drops-glass.mjs'
  const photo = bindDrops(document.querySelector('[data-drops="glass"]'), {
    image: document.querySelector('#photo'), createGlass: createDropGlass
  })
  const story = bindDrops(document.querySelector('[data-drops="story"]'), {
    createGlass: createDropGlass
  })
  // On unmount call photo.destroy() and story.destroy().
</script>
```

For the story strip, keep the central tools stationary inside `data-drop-fixed`. Use a 2–3 px gap for a continuous dark surface with a small blue bleed at rest, or 7 px to join on press. Give the primary action one `data-drop-blue`. Replace the sample arrow with an appropriately named Heroicon. Check white icons over the brightest areas of real photos. Reposition or use a denser surface when contrast is low.

## Cost and checks

The reference feel uses 17 px growth, resistance bounded at 20 px and a damped return (15.7, 0.37). These are tuning values. Keep them independent of refresh rate. Compute geometry on layout changes, upload only the crop behind the row, and stop scheduling frames at rest, during a settled hold and when hidden. Use one prominent group per view. Avoid creating a WebGL context per list item.

[Quality levels](performance.md) reduce resolution at 2, switch to SVG at 3 and keep static buttons at 4. Missing images, WebGL failure and context loss also have an SVG path. Reduced motion keeps targets still. Increased contrast and reduced transparency use solid controls.

Run [test_drops.py](../scripts/test_drops.py) with `--engine chromium` and `--engine webkit`. Inspect the gap before press, the narrowest bridge, release and interruption. Reject square edges, fuzzy icons, drift, clipping, page-wide filters, duplicate actions or continuous work after settling. Check touch scroll, quick re-grab, keyboard and disabled controls.

Technique references include [Lucas Bebber on SVG filters](https://css-tricks.com/gooey-effect/), [Inigo Quilez on smooth minimum](https://iquilezles.org/articles/smin/) and [Apple's Liquid Glass session](https://developer.apple.com/videos/play/wwdc2025/284/).
