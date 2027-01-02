# Website review

Check the real site with its normal build, server and browser tooling. Use the bundled offline runner for local static files. Keep the report outside the site's public files. Inspect captures yourself and test a wrong turn as well as a successful path.

## What to verify

Check the visual language as well as the browser behavior. Compare the [layout](website-layout.jpg) and [interaction](website-interactions.jpg) studies at normal scale before signing off a substantial design. Keep the same care in spacing, optical alignment, material and feedback across brands. Derive the composition from this site's content.

- On a new screen, identify the main subject, the next usable action and the selected state. If the poster, promotional copy or repeated framing overwhelms any of them, revisit the composition. Strong identity can live in the artwork and typography within the content.
- Capture one relevant transition at rest, in motion and after return. Follow the selected object with your eye. Check the glass contour, layer order, readable glyphs and stationary hit boxes. Verify the return restores context and focus. Recheck with reduced motion and a solid surface. For a static page, inspect its real reading and link states without inventing motion.
- Check the closing frames separately. Fade labels and buttons before the material shrinks. Keep the shared thumbnail sharp until it reaches its row. Inspect the panel with backdrop blur disabled. If underlying text shows through, give reading areas a solid fill. Test touch opening and keyboard focus separately, keeping a visible ring for keyboard navigation.
- Check that the selected link and moving lens agree after resize, keyboard input, Back and a rapid reversal. A passing layout test cannot detect every missing glass surface or abrupt transition. Run the [component checks](../scripts/test_web.py) when changing the shared browser controls.

1. Compare a wide window and a compact phone. Resize through the breakpoints, including 320, 390, 768, 1024, 1440 and 1920 CSS px when appropriate. Inspect the first screen, page middle and footer. Check the actual font, images and final action. Confirm no clipped text, accidental horizontal scrolling, lost controls, unintentional empty space or hovering UI covering the content.
2. Follow real links. Open a deep URL directly, reload, use Back and Forward and return to the same selection and position. Verify anchors below sticky headers, menus, forms and focus restoration. Use Tab, Shift+Tab, Enter and Escape. Check zoomed text, reduced motion and keyboard-only completion. Try touch and a mouse. A visual change alone cannot establish that an action succeeded.
3. Check missing or slow content, long labels, empty results, form validation, retries and recovery where relevant. Confirm there are no missing assets or runtime errors. Exercise integrations with test data and authorized test endpoints only. Check actual production URLs, accessibility and performance separately if required.
4. Compare the rendered result with the brief. For an audit, reproduce and report issues without editing. During implementation, fix issues in scope and compare fresh captures. If it looks generic, improve the grouping, visual evidence or type hierarchy before adding effects. Report untested conditions. Browser emulation cannot verify a physical device.

## Offline static review

Run [audit.py](../scripts/audit.py) with Python 3.10+, Playwright with WebSocket routing support, and an installed Chromium or WebKit. Use the absolute script path outside this skill. No Telegram SDK is needed in the site. Example commands from the skill folder follow.

```sh
python -B scripts/audit.py site/index.html --site --site-root site --flows site-flows.json --out work/site-review
python -B scripts/audit.py site/index.html --site --site-root site --matrix --engine webkit --reduced --out work/site-webkit
```

- For one self-contained HTML file omit `--site-root`. For a multi-file export, pass the dedicated static output directory containing the entry file and its public assets. Only local static files are served to a synthetic origin. External requests are blocked. For a dev server, framework rewrites, service workers, APIs or authentication use the project's normal tests.
- By default `--site` checks 390 px with touch and 1440 px with a mouse in light system preference. Use `--theme dark` for dark, `--theme both` to require distinct themes, `--quick` for desktop only or `--matrix` for all six widths. Use a single preference for a fixed palette. Choose system preferences that match how the site switches themes.
- A flow file maps scenario names to steps. Each starts in a fresh browser context. Target stable selectors that actually exist. `tap` uses touch on small profiles and click on desktop. `press` uses the keyboard. Use `focused`, `visible`, `hidden` or `expect` immediately after an action. This example assumes that the first link is a skip link and the product page has a return path.

```json
{
  "keyboard": [{"press":"Tab"},{"focused":"a[href='#main']"}],
  "product": [
    {"tap":"a[href='item.html']"},
    {"visible":"#product"},
    {"back":true},
    {"visible":"#catalog"}
  ]
}
```

Browser settings affect which links Tab reaches. When a check fails, inspect the active element, focus order and keyboard preferences. Use `forward` with `true` to replay Forward after a return. Add another flow that ends on the detail page if you need to inspect its layout. Each flow captures its final state.

Review `index.html` and `results.json` in the output directory. The [site checks](../scripts/inspect_site.js) cover page semantics, zoom, fragment links and images alongside the shared layout and contrast checks. Review warnings against the rendered page, especially on photographic backgrounds. Captures without an asserted outcome are starting points for manual inspection. The tool does not crawl every URL, prove SEO results or certify accessibility. For regressions run [test_website.py](../scripts/test_website.py) separately with `--engine chromium` and `--engine webkit`.
