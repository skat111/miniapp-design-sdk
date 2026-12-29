# Glass switches and sliders

Use a switch for an immediate binary preference and a horizontal range for a continuous or stepped value. Keep the system's native input, name, form value and keyboard behavior. On press the opaque thumb expands and clears, revealing the same rail compressed around the moving center. Stretch it with velocity, then let it return to its resting size. Use the same [accent roles](accent.md) for active tracks in both themes, with a clear change in thumb position.

## Drop-in controls

Copy [lens.css](../assets/lens.css) and [lens.mjs](../assets/lens.mjs) together. Mount the wrapper once after the inputs exist. No framework or canvas is needed. The unenhanced inputs work when JavaScript is unavailable.

```html
<link rel="stylesheet" href="./lens.css">
<label class="preference">Жирный текст
  <span data-lens><input id="bold" type="checkbox" role="switch"></span>
</label>
<label class="preference">Размер
  <span data-lens><input id="size" type="range" min="14" max="24" step="1" value="17"></span>
</label>
<p id="sample">Маршрут на выходные</p>
<style>
  .preference { display:flex; align-items:center; gap:24px; justify-content:space-between }
</style>
<script type="module">
  import { GlassControl } from './lens.mjs'
  const controls = Array.from(document.querySelectorAll('[data-lens]'),
    root => new GlassControl(root))
  const sample = document.querySelector('#sample')
  const bold = document.querySelector('#bold')
  const size = document.querySelector('#size')
  function preview() {
    sample.style.fontWeight = bold.checked ? '700' : '400'
    sample.style.fontSize = size.value + 'px'
  }
  bold.addEventListener('change', preview)
  size.addEventListener('input', preview)
  preview()
</script>
```

Preview a range on `input`. Save on `change` and send at most one optional host haptic per committed choice. Cancel restores the starting value. After directly assigning `checked` or `value` from app state, call the corresponding instance's `sync()` or `sync(true)` to snap. Call `destroy()` on unmount. If a framework owns the component, mount the helper on a stable wrapper with one input, or implement the same behavior in the project's existing control. Keep one gesture owner per control.

## Magnetic range stops

Give a few meaningful presets a gentle pull while keeping intermediate values selectable. For a 1–90 day range with a one-day step, use `new GlassControl(root, { stops: [7, 14, 30, 90] })` or `data-lens-stops="7 14 30 90"` on the wrapper. Omit stops for precise entry or where no value deserves emphasis.

On a direct range gesture, a continuous curve pulls toward each valid mark within at most 14 CSS px on either side. Neighboring zones never overlap. The helper calculates positions once per gesture and derives every movement from the original touch, so a reversal releases naturally. The real input still owns its range and step. Keyboard arrows, resets, external Flow gestures and programmatic updates preserve their native values. Never fire a save or a haptic just for crossing a stop.

## Geometry and behavior

- Keep at least 44 CSS px of touch height. The switch uses a 64 × 28 track, 24 px travel and a 36 × 24 resting thumb that grows to 54 × 36 on hold. The track copy scales around the thumb center by 0.8 on switches and 0.9 on ranges. These are adjustable project defaults.
- Use `new GlassControl(root, { pressed: 36, force: 380, soft: 0.8, stretch: 0.15 })` for the default tuning. Lower damping (`soft`) produces more bounce. Keep tracking close to the finger. The range thins and stretches past its ends while its real value stays within the native limits.
- Leave about 20–24 px between a range and any labels at its ends. Check the pressed thumb at both limits. Match `--lens-page` to the underlying surface. Set `--lens-rail`, `--lens-fill` and `--lens-knob` on the wrapper for local contrast. A dark ancestor class or `data-theme="dark"` selects dark mode.
- For an anchored value editor, put the range in the [expanding panel](flow.md) and add `data-flow-range` to the input. The button then supports a continuous drag into the value. A separate switch in that panel still requires its own activation. Mark only one range for the opening gesture.
- Let vertical scrolling cancel a switch drag. Keep native label activation and focus visible to keyboard users. Test pointer cancellation, fast reversal, reduced motion, reduced transparency and forced colors. Check that the animation stops while held still and after release. Run [test_lens.py](../scripts/test_lens.py) with Chromium and again with `--engine webkit` when available.
