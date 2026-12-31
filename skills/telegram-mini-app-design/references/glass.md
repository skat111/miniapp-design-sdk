# Liquid Glass and Heroicons

## Exactly two themes

Use white and dark throughout. Start white with a #FFFFFF canvas, #141416 text and #57575E secondary text. Start dark with a #09090B canvas, #FAFAFA text and #B8B8BF secondary text. Keep the canvas, shadows and separators quiet. Adapt the [accent](accent.md) to each theme. Use it where the task benefits from emphasis. Avoid tinting navigation, headings, matches and actions all at once. In an image-led app the cover or photo can provide all the color. Preserve real service marks, status colors and the brand system. Include a text, shape or icon cue for each state. Never add a third theme, a colored wallpaper to simulate glass or a generic glow.

When the view has depth, let real content move behind the dock, toolbar or selected lens. Use one clipped backdrop layer, a directional inner rim and a small contact shadow. On press let the rim and tint settle with the control. On a flat background favor surface contrast over extra blur. Remove overlapping live filters, animated blur radii and per-row compositing. Preserve readable solid surfaces under reduced transparency. Test the lens over text, artwork and empty space. See [Apple on color](https://developer.apple.com/design/human-interface-guidelines/color) and [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/).

Map Telegram's light scheme to white and dark scheme to dark. Where the product follows Telegram, handle themeChanged and keep native chrome in sync when supported. A host preference or system setting can choose between the two without adding a third mode. If an app offers a manual switch, expose just white and dark. Avoid adding a theme picker to screens that do not need one.

Follow [theme transitions](theme.md) to switch palettes while keeping content and glass in place. Check the first paint, a reversal and both settled states.

## Apply Apple guidance to a web interface

Use the following primary sources when a design choice needs clarification. The web implementation and values below are project defaults. They approximate the native effects.

- [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) guides the separation of floating controls from content. Reserve the most pronounced glass for navigation and controls. Keep articles, product images, tables and ordinary list rows sharp. Use stronger frost for text over detail and clearer glass for sparse controls on predictable backdrops.
- [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) and [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) guide action prominence and stable, labeled destinations. Preserve the app's Heroicons and two themes.
- [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) and [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) guide press feedback, focus, contrast and alternatives to motion. Support reduced motion and reduced transparency independently.

## Progressive edge blur

Use the [edge styles](../assets/blur.css) when a list, map or feed slides under a fixed header, floating dock or player. Keep a plain background on static pages. For a single floating button or toolbar apply local glass within its bounds. Avoid stacking CSS glass on top of a WebGL surface doing the same work.

```html
<div class="tma-edge tma-edge-bottom" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
```

Put this element inside the positioned shell, above the scrolling view and below the dock, as a sibling of both. For the upper edge omit tma-edge-bottom. Show the top layer only after content has scrolled above the view. Show the bottom layer only while content remains below. Recheck on scroll, resizing and content changes. Size the fade to the overlap and safe area. Reserve enough final scroll padding to bring the last control fully into focus.

The four masked layers gradually increase the blur toward the edge. Tune --blur from the 22px starting value against actual text and images. Keep labels and touch targets outside the blur layers. The dark class changes the tint. Use the opaque fallback for reduced transparency and a simple fade when masking is unavailable or scrolling becomes slow.

## Compose the whole screen

Give controls a consistent, quiet material. Use the clearest rim where a control floats over content. Keep text sharp. Let real content show through floating controls. On plain surfaces, express the edge with a fine reflected rim, a subtle inner highlight and a contact shadow. Keep the direction of light, corners and press feedback consistent. Give dense content a calm reading surface. Avoid nesting layers of blur.

| Interaction | Kit component | Material and behavior |
| --- | --- | --- |
| Primary and secondary buttons | GlassButton, GlassActionButton, GlassButtonGroup | Consider an accent tint for the primary action. Keep other glass clear enough for the action to lead. Respond to press and prevent duplicate async actions. |
| Settings and values | [GlassControl](lens.md), Switch, Checkbox, RangeSlider | Grow a lens on press. Keep the compressed rail aligned with the thumb. Convey state by position, a check or a value. Support tapping the label. |
| Search and input | GlassSearch, GlassInput, GlassSelect | Frost under text. Keep labels, caret, validation and clear actions readable on focus. |
| Local filters | GlassTabs | When the product needs frequent switching, slide one lens within the group. Preserve the active filter on return. |
| Short review or confirmation | [Grow](grow.md) | Expand the initiating button around its contents. Derive the inner corner radius from the outer radius and padding. |
| Compact anchored panels | [Flow](flow.md) or an equivalent native transition | Grow from the trigger and return to it. Keep a single glass surface. |
| Content and overlays | GlassCard, GlassMenu, GlassPopover, GlassDialog, GlassToaster | Share a surface for related content. Raise frost for long copy. Restore focus after dismissal. |
| Main navigation | GlassTabBar with GlassTabBarPanel | Let one lens move between stable, labeled destinations. |

## Floating bottom capsule

For an app-owned capsule, use [the draggable dock](navigation.md) or adapt the same behavior in the existing glass kit. Avoid mounting two drag controllers on one surface.

Follow the [Apple tab bar pattern](https://developer.apple.com/design/human-interface-guidelines/tab-bars) for apps with multiple top-level destinations. Keep the capsule centered above the bottom edge with space at both sides. Prefer three to five short, stable destinations when the product has that many. Keep one-screen flows focused without inventing sections. Keep commands like Pay or Create separate from destinations.

- Use one continuous rounded body. Place a Heroicon above each short label. Move a single inset pill to the selected item, changing the symbol from outline to solid. Preserve the label and slot width during selection.
- Support taps and keyboard navigation. A cancelled drag restores selection. Sync the destination with the active view and Back. Preserve scroll and unsent form state per section. Use links with aria-current for real routes, or the kit's tab and panel semantics for same-page views.
- For the bundled 62 px bar, start with 16 px side margins, 12 px of breathing room below the bar and 16 px of clearance after the last row. Adjust to the measured bar, text scale, orientation and host. Apply the class via GlassTabBar's className. Its children are panels and belong in the page layout.

```css
.app-shell {
  --bottom-gap: calc(12px + max(env(safe-area-inset-bottom, 0px),
    var(--tg-safe-area-inset-bottom, 0px)) + var(--tg-content-safe-area-inset-bottom, 0px));
  --bar-height: 62px;
}
.app-dock {
  position: fixed;
  inset-inline: 16px;
  margin-inline: auto;
  bottom: var(--bottom-gap);
  max-width: calc(100% - 32px);
  z-index: 20;
}
.app-scroll {
  padding-bottom: calc(var(--bar-height) + var(--bottom-gap) + 16px);
  scroll-padding-bottom: calc(var(--bar-height) + var(--bottom-gap) + 16px);
}
```

Use the [Telegram insets](https://core.telegram.org/bots/webapps#safeareainset) once. Remove any part already handled by the shell. Include lateral insets in landscape. Keep the dock outside transformed scrollers. Coordinate with Telegram's bottom actions. When the soft keyboard crowds a form, temporarily tuck the dock away and keep the focused field visible. Restore it after dismissal. Test viewport changes and hardware keyboard use separately.

## Bundled source

The [React kit](../assets/liquid-glass/index.ts) comes from [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass/tree/64e81488d06060c6e5d3a4625a25d8fcf31afc0b/src/components/liquid-glass). Retain its [MIT notice](../assets/liquid-glass/LICENSE). Read only the files for the controls needed. Their headers show props and examples.

- For React 19 and Tailwind 4, reuse a compatible existing kit or copy the bundled liquid-glass directory intact into the project's components folder. Customize in wrappers with props, classes and tokens. Ensure Tailwind scans the TSX files and dark mode follows the app's theme. Use the project's package manager. The tested UI SDK pair is `@ui-sdk/core@0.1.0-beta.13` and `@ui-sdk/react@0.1.0-beta.13`.
- Use direct imports where the barrel lacks an export, such as `./glass-tab-bar`, `./controls/Switch`, `./controls/RangeSlider` and `./glass-input`. Wrap the screen with `GlassSurfaceProvider surface="hybrid"`. Compare the liquid bar with a CSS capsule and a single transform-driven lens. Use the [performance guide](performance.md) to choose the lighter path that preserves the requested appearance. Connect --tab-bar-accent and control color props to the chosen roles. Keep focus rings distinct in both themes.
- On other stacks use native controls, translucent fill, a fine light rim, backdrop blur and a restrained shadow. Provide sufficiently opaque fills when blur is unavailable. Keep pressed, checked, focus and selected states. Describe CSS glass accurately when refraction is unavailable.

## Heroicons

For currency and service identity, follow [Brand marks and sources](brand-marks.md). Use [Heroicons](https://heroicons.com/) 24 px outline for ordinary actions and solid for selected destinations and toggled favorites. Keep the same glyph and viewBox across states. Use currentColor. Skip redundant leading icons where the text and control already identify a row. Give an icon-only button an accessible name in the app language. Hide redundant icons from assistive technology. Aim for at least 44 × 44 CSS px per hit area.

- Use named imports from `@heroicons/react/24/outline` and `@heroicons/react/24/solid`. For Vue use the corresponding `@heroicons/vue` paths. Import only the symbols in use.
- For other stacks, the [outline](../assets/heroicons/outline.svg) and [solid](../assets/heroicons/solid.svg) sprite sheets were generated from @heroicons/react 2.2.0. IDs match component names such as HomeIcon. Extract only the needed symbols, or serve the files from the same origin and use `<svg width="24" height="24" aria-hidden="true"><use href="/icons/outline.svg#HomeIcon"/></svg>`. Preserve the [MIT notice](../assets/heroicons/LICENSE). For local file previews, inline the selected symbols with distinct IDs.

## Check the result

Compare the same screen in white and dark over quiet and high-detail content while scrolling. Inspect press, drag, disabled, selected and error states. Reduce transparency when contrast drops. Verify a narrow phone, long translated labels, the last scrollable row and the keyboard. Test with WebGL2 unavailable, reduced motion and increased contrast. Keep selection obvious without travel. Leave continuous live sampling off unless moving content needs it. If scrolling stutters, reduce simultaneous rendering surfaces and use the lighter fallback for repeated items.
