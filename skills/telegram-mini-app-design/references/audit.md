# State matrix and design audit

Review the real build. Record the viewport, theme, starting data, action and expected result for each important route. Cover the primary task end to end. Use isolated synthetic data. Avoid entering real credentials or submitting live actions. If only a static design is available, mark behavioral checks as pending.

## First review the actual decision

Treat the [composition studies](composition.md) as examples. Open the start, choice, result and return at the same scale. Identify the first object, the information needed to decide and the visible correction path in each. Can someone tell what changed after the animation and notification are gone? Try a wrong choice and reopen the saved state. Record any missing step. Fix loss of work, ambiguous commitment, blocked input and unreadable content before polishing motion.

## What to exercise

| State | What to verify |
| --- | --- |
| Bottom tabs | Check if a heading adds information beyond the selected label. The duplicate-tab-heading hint catches visible text matches. Review synonyms manually and keep true detail headings. Check panel names and top insets. |
| Theme | Check first paint, the soft edge halfway through both directions, a second tap mid-wave, a host change and reduced motion. Verify scroll, selection, drafts and focus. See [theme checks](theme.md#verify). |
| First use and empty | A clear next action, without invented history. Distinguish an empty result from an empty collection. |
| Loading and slow response | Keep control dimensions and focus stable. Preserve cached content. Never flash an empty screen before data arrives. |
| Catalog | Compare a common rate, a different last row, unknown terms and a filtered subset. Check the shared summary and exceptions, meaningful actions and undo. Review [catalog checks](catalog.md#review) at 320px and phone scale. |
| Scrolled | Capture after the header settles, at the end and after returning. Look for fragments, shadows, invisible hit targets, stale prices and focus behind the dock. |
| Populated and dense | Typical and long Russian labels, large values, small screens and enough rows to scroll. Verify the last actionable row clears floating chrome. |
| Editing and keyboard | Verify the active field, Save, Cancel, a failed validation, preserved draft and focus on return. Test a real keyboard when available. |
| Success and undo | Announce the final state once. Keep the screen operable mid-transition. Undo and reload to check persistence. |
| Error and offline | Stop the spinner, retain input, explain recovery. On local-only apps test unavailable storage. Never imply durable success after failed persistence. |
| Interruption | Try fast taps, reversed drag, cancellation, Back during a sheet, background/resume and old responses arriving late. |
| Accessibility | Tab and keyboard activation, names for icon controls, text enlargement, reduced motion, reduced transparency and a fallback without WebGL. |
| Host | White and dark launches, Telegram theme changes, collapsed and expanded viewport, safe areas, Back and haptics disabled. Distinguish a simulated bridge from a real client. |

Omit irrelevant states and explain meaningful gaps. Do not invent a loading screen for synchronous work.

## Native interaction checks

Use Python 3.10+ and start from the skill folder or pass absolute paths to the scripts. A static check needs only the Python standard library. Browser suites require Playwright, Pillow and the matching browser executables installed for that interpreter. Install the missing test dependencies in a dedicated environment. Use the existing environment when already configured.

```sh
python scripts/check_skill.py
python -m pip install playwright pillow
python -m playwright install chromium webkit
python scripts/check_skill.py --browser chromium
python scripts/check_skill.py --browser webkit
```

The Chromium suite includes the audit self-test. A WebKit run exercises the component tests with that engine. Both run locally. Use an empty, separate directory for screenshots and reports. Keep any real account or private data out of previews. For a focused change run just the affected scripts. Each script below accepts `--engine webkit` in addition to the Chromium default.

| Check | What to exercise together |
| --- | --- |
| [test_checklist.py](../scripts/test_checklist.py) | Check the label, both strokes, focus and movement. Interrupt, undo, reload and verify order. Check that a fixed routine stays in place. |
| [test_navigation.py](../scripts/test_navigation.py) | Scrub across three tabs, reverse and release outside. Switch with a query and a scrolled list, come back, then tap the active tab. Cancel and finish an edge return. Check host Back independently. |
| [test_sheet.py](../scripts/test_sheet.py) | Check background taps, a partial pull, held finger, fling, middle stop, full-height scroll, extra stops, cancellation, focus return and vetoed dismissal. Verify rounded glass in both themes and on the target device. |
| [test_detail.py](../scripts/test_detail.py) | Open a top and a bottom row. Inspect the rounded outline and one sharp cover or number halfway. Keep copy clear of the moving feature. Reverse, cancel, rotate, remove the source and check scroll, focus and reduced motion. |
| [test_viewport.py](../scripts/test_viewport.py) | Scroll both ways, focus and edit, rotate, hide the keyboard and preserve the caret. Check both reducing the layout and overlaying a keyboard. |
| [test_context.py](../scripts/test_context.py) | Hold a row, slide onto an action and release. A scroll, cancellation or initial release over a destructive command cannot commit it. Check the visible actions button and focus return. |
| [test_feedback.py](../scripts/test_feedback.py) | Verify heart and disclosure states, pause and swipe an undo, interrupt a save, race two loads and count bridge calls. Confirm no skeleton on a fast response and no live spinner at rest. |
| [test_lens.py](../scripts/test_lens.py) | Approach a preset slowly, cross it quickly, choose an intermediate value, drag outside and cancel. Check keyboard steps and one committed change. |

Exercise the interactions in combination. Include repeated input, feature fallbacks and a small viewport with the largest supported text. Show what happened on screen, distinguish host simulation and real hardware, and [compare performance](performance.md#interaction-cost).

## Button-to-panel transitions

For [liquid expansion](flow.md), test tap, press and slide, cancellation, a second press during return, search focus and keyboard control. Verify that an initial release cannot confirm deletion. Inspect the moving contour as well as both resting states. The companion [gesture checks](../scripts/test_flow.py) use browser input and run offline.

Check all four corners during opening and closing over high-contrast stripes inside a rounded clipping ancestor. Outside the moving glass the stripes must stay sharp. Repeat in installed Chrome with `python scripts/test_flow.py --engine chrome` when available.

For a [button that becomes a dialog](grow.md), verify the same surface expands and returns, the action centers align, the keyboard leaves fields reachable and a second activation inside 500 ms cannot commit. Include a press that begins early and ends late. Run [test_grow.py](../scripts/test_grow.py).

For [glass controls](lens.md), inspect the thumb at rest, held down, moving and pulled past either end. Verify a tap, quick flick, keyboard edit, cancelled drag and step values with [test_lens.py](../scripts/test_lens.py). Check that a hidden panel can open with both thumbs visible.

## Capture and inspect

For a trusted, self-contained local HTML preview, use [audit.py](../scripts/audit.py) with Python Playwright, Chromium and optionally Pillow for image tone analysis. Install the matching Playwright browser binaries. Use current Playwright with WebSocket routing support for WebKit. Each state starts in a fresh context. Chromium uses an offline file URL. WebKit serves the provided HTML through an intercepted request and blocks other requests. Inline assets and test data for cross-engine parity. For a development server or a real client apply the checks through the existing test workflow.

```sh
python scripts/audit.py app.html --flows work/screens.json --out work/baseline --matrix
python scripts/audit.py app.html --flows work/screens.json --out work/fallback --quick --reduced --no-webgl
python scripts/audit.py app.html --flows work/screens.json --out work/webkit --quick --engine webkit
python scripts/audit.py app.html --flows work/list.json --out work/scroll --quick --frames "#list"
```

The default captures 320×568, 390×844 and 430×932 in white and dark. Quick mode uses 390×844. Matrix mode adds 740×360 landscape, 768×1024 tablet and 1366×800 desktop with mouse. Use Chromium for the WebGL override. Without flows only the start state is captured. Use a fresh output directory for each run. Never write into the app source directory. The auditor rejects collisions with inputs, unrecognized reports and modified screenshots. Keep artifacts local. Screenshots may show entered values.

### Action outcomes

Use trusted flow JSON with lowercase keys. Adapt selectors and expected values. Pair every important tap, keyboard press or dismissal with an observable result that did not already hold. Check the final amount, selected item or saved row. An existing panel remaining visible after a click proves little.

```json
{
  "start": [],
  "checkout": [
    {"tap":"#reserve"},
    {"visible":"dialog"},
    {"tap":"[data-days='30']"},
    {"expect":{"selector":"#total","text":"3,60 GRAM"}},
    {"expect":{"selector":"#confirm","enabled":true}}
  ],
  "return": [{"tap":"#add"},{"visible":"dialog"},{"escape":true},{"hidden":"dialog"}],
  "query": [{"fill":["#search","Иван"]},{"expect":{"selector":"#results li","count":2}}],
  "last": [{"tap":"#history-tab"},{"visible":"#history-panel"},{"bottom":"#history-panel"}]
}
```

- An expectation accepts a selector and one condition. Use exact trimmed `text`, substring `contains`, `value`, boolean `enabled` or `checked`, `count`, or `"attribute":["aria-pressed","true"]`. Select one element except for counts. Count includes hidden matches unless the selector excludes them. Run one assertion per step.
- Other actions include `{"press":"Enter"}`, `{"reload":true}` and `{"wait":250}` in milliseconds up to 3000. Prefer state checks. Set the step timeout with `--timeout` in milliseconds. Use a specific result for asynchronous work.
- Without a fresh expectation after a tap, fill, press or Escape, the runner looks for changes in text, controls, navigation or accessibility state. It flags no observed response or asks for outcome verification. Hover and focus alone do not count. Time displays can change on their own. Test copy, drawing, haptics, gestures and external actions through suitable mocks or manual checks. No crawler clicks arbitrary controls.
- `--frames` optionally takes a CSS scroll container. After capture, it attempts 48 animation frame intervals over a scripted scroll and returns the previous position. Inspect sampled status, travel, median, 95th percentile and intervals over 25 ms. Keep timings separate from screenshot and device conclusions. No sample means no timing evidence.

### Triage

Open Art direction in the report while comparing the same objects across screens. The optional controlColors field shows up to eight chromatic, opaque CSS color samples from visible text actions. Artwork, transparent fills, icon-only actions and quiet neutrals can be absent. Verify real composite colors and semantic meaning by eye. The repeatedWideActions field highlights at least three sibling rows that repeat a label in a control taking 25–65% of each row. Compare a whole-row target for navigation, a separate action for commitment or more room for varying content. Both observations are prompts for judgment. Neither changes the score.

Open index.html, compare the actual PNGs and inspect results.json. The script records launch mode, engine, viewport, build digest, actions, assertions and possible defects. Read errors first. Fix the test if its selector or expectation is wrong.

- U+00B7 is forbidden in UI copy. The audit fails with `forbidden-middle-dot` even without `--strict`. Check `middleDots` for element locations. Review localization, formatted strings and states that are absent from the capture separately. Inspect images and canvas text visually.
- Failures cause a nonzero exit. These include script errors, unmet expectations, no observed response, document overflow, apparently unnamed controls, identical theme screenshots and insufficient measured text contrast. Flat sRGB text uses source-over composition and thresholds of 4.5 for ordinary text and 3 for large text. This samples visible text, excludes disabled controls and does not certify accessibility.
- Review prompts include small targets under 44 CSS px, covered centers, clipping, type size, theme polarity, promotions, possible unverified currency symbols, duplicate close controls and grip position. Mark known brand assets with data-brand only after checking the source. Review suspected layers, gradients, shadows and glass by eye. Test contrast over the busiest content, including icons and placeholders. A partially covered row should become fully reachable at the end of the list.
- Inspect every prompt. Use `--strict` to make any warning return a nonzero exit, including a static capture without an interaction. Do not silently hide prompts or imply all controls were tested.

## Empty-state check

For full-page empty states, include the empty screen in the flow matrix. The script automatically checks the example classes in [empty-state.css](../assets/empty-state.css). For other implementations add a final `emptyState` action using unique CSS selectors. For example, a panel that includes its own header and sits behind a floating bar can use this flow.

```json
{
  "favorites": [
    {"tap":"#to-saved"},
    {"visible":".saved .empty"},
    {"emptyState":{"area":".saved","header":".saved header","dock":".dock","group":".saved .empty","sticker":".saved .duck"}}
  ]
}
```

Select the region with `area` and the content-sized stack with `group`. Omit `header` and `dock` when their space is already excluded. Supply `sticker` only for intentional focal art. An existing sticker hidden by a compact layout is recorded separately. A selector that matches nothing is an error. The check runs after transitions settle. Read `emptyState` in results.json for the signed center offsets and art size in CSS pixels. A negative vertical offset means the stack is too high.

Review flags for a displaced group or a small sticker, especially in tall windows. The tolerances are visual review prompts. Intentional optical corrections are allowed. On overflow, verify that both the first line and the last action are reachable. On short screens prioritize content, legibility and scrolling. Inspect transparent art margins visually. Test both launch into the empty state and removal of the final item.

## Art direction

Open **Art direction** below each capture. Compare two different tasks at the same size and theme. Cover the names and ignore the persistent navigation. Can someone still tell which screen helps them choose, read or commit? Name one useful detail worth keeping. Examples include aligned number groups with highlighted search matches or a book cover that stays in place during expansion.

The `artDirection` data describes sampled visible text and enabled text actions. It never changes warnings, strict mode or scores. Compare the size range, weights and repeated heading treatments across screens. Matching heading groups count parents where a heading and a paragraph share a typeface, size and weight. A marked primary action (`.primary`, `data-primary`, `data-grow-key` or `data-accent-role="fill"`) is compared with sibling actions using the first sampled label's type and color and the control background. Icons, borders, glass, media, position and visual emphasis need human review.

If different tasks have the same rhythm, test a different composition. If the main action is hard to find, try changing placement, contrast or weight, or reserve an accent for it. Preserve deliberate monochrome and consistent list rows. Repeat in both themes and verify selection without relying on hue. Record what became easier to recognize or do in the visual review.

## Evidence-based assessment

Review the design hints on each captured route. `repeated-price` flags a sample of matching amounts. Verify the full rate and terms in the source before grouping. `joined-price-unit` asks for a real text separator or an accessible name. `compact-header-fragment` points to a partly visible control after collapse. `unclear-primary-action` flags a total that may be masquerading as a button label. Test the actual outcome. These are inspection prompts, so review screens that use custom markup or virtual lists manually too.

For a full audit, fill review.json beside the matching results.json after looking at the screens and trying the interactions. Preserve the generated run digest. Rerunning in the same report folder keeps earlier reviews and creates review-next.json, then review-next-2.json and so on. Use the path printed by the tool. A changed report invalidates old evidence. Scoring requires a tap, press, Escape or fill immediately followed by a passing assertion that was false before the action. A precondition or an unrelated change alone is insufficient. Describe the inspected captures and before/after differences under visual, the verified user journey under interaction and any remaining prompts under triage. Name actual Telegram clients tested under realClient. Leave it empty for browser-only tests. Give an integer from zero to the listed maximum for each category. In each evidence field cite the observed screen or action and note deductions. Missing evidence leaves the review incomplete. Score comparable alternatives with the same criteria. Keep scores advisory and report concrete fixes ahead of totals.

| Criterion | Weight | Evidence required for full marks |
| --- | ---: | --- |
| Composition | 20 | Useful content on first screen, balanced margins at all sizes, no trapped rows. |
| Typography | 15 | Loaded face, readable hierarchy, baselines, long labels and stable figures. |
| Hierarchy | 15 | The principal task is clear at a glance and stays accessible across states. |
| Identity | 15 | Product-specific layout or behavior. Verify original brand assets and remove unrequested promotions. A text-only interface can earn full marks. |
| Motion | 10 | Direction, continuity, interruption, cancellation and reduced motion checked. |
| Details | 10 | Optical alignment, corners, consistent glass, states and restrained feedback in both themes. |
| Usability | 10 | The core flow, empty state, errors and recovery work with touch and keyboard. |
| Telegram | 5 | In-client safe areas, keyboard, Back, theme and gestures verified. A simulation alone cannot earn full marks. |

Run `python scripts/audit.py --score work/review/review.json` to validate and total the reviewer assessment. Record unresolved critical defects in the blockers array. An inaccessible main action, unwanted external action, loss of a draft or data, incorrect totals, broken navigation or unreadable essential text takes priority over any score. Fix the root cause, replay the affected states, compare the captures and update the evidence. If further checks depend on a missing host or account, finish the rest and name the gap.

For [merging controls](drops.md), inspect the bridge during a drag and its disappearance on release. Check cancellation, keyboard and a tap after the gesture. Verify idle rendering stops and that removing the group mid-drag cannot submit a form.

## Maintain the checks

For an installation, run [check_skill.py](../scripts/check_skill.py) with Python 3.10+ and use [browser checks](#native-interaction-checks) when available. When revising the skill, convert repeated feedback into a decision rule with a positive example and a failing regression case where measurable. Re-run the affected components in both engines. For a significant instruction change, use an independent fresh run on a realistic prompt and inspect what it actually built. Keep private demos, captures and sticker packs out of the installation and public package. Only purpose-built teaching assets belong in the references.

Run `python scripts/selftest.py` with Playwright and Chromium after changing the audit, type, motion or quality helpers. The local fixtures exercise both defective and corrected cases. Include an intentionally failing outcome when adding a new critical interaction. Keep real customer data and credentials out of fixtures.
