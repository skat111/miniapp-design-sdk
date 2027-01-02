---
name: telegram-mini-app-design
description: Design, build, improve or audit a responsive website or Telegram Mini App. Use for English or Russian UI and frontend requests about a website, landing page, store, portfolio, web dashboard, сайт, лендинг, интернет-магазин, Telegram Web App, TMA, миниапп or мини-приложение. Choose Website mode for a normal browser and Mini App mode for Telegram. Skip backend-only work, chat-only bots and unrelated native apps.
---

# Website and Telegram Mini App design

## One design language for both modes

The default for both websites and Mini Apps is the same restrained, Apple-inspired interface. The destination changes navigation, sizing and integration. Preserve this visual language across the two. A user's explicit direction, established brand or a targeted fix takes precedence.

- Use a white or near-black canvas, crisp system typography, generous but purposeful space, one active tint and recognizable subject matter. Let content and precise controls lead. Keep titles readable at ordinary sizes. Avoid poster-sized custom lettering, loud full-page color, decorative illustrations, heavy outlines, grain, badges and generic marketing blocks unless the brief specifically calls for them.
- Put quiet Liquid Glass on the controls people actually use. A selected lens moves under stable labels. A compact menu opens from its button, an item grows into its details and the return lands on the same item. Choose the interactions the task needs. Keep lists and text sharp, motion interruptible and the interface usable with motion and transparency reduced.
- Inspect the first useful view and a real action together. If removing a decorative header, slogan or generic icon makes the task clearer, remove it. Preserve the subject's own artwork and identity. Never substitute a showcase of effects for working navigation.

## Choose the surface first

Use the user's explicit mode or infer it from where the finished product runs. Respect the current task and product. Choose one route per deliverable and read its guide before designing or editing.

| Destination | Required guide |
| --- | --- |
| **Website** or **режим сайта**. A public site, landing page, shop, portfolio, editorial page, documentation, account or browser application. Includes a website promoting a Telegram bot, with Telegram login or a t.me link. | Read [Website development](references/website.md) and [browser controls](references/web.md). Use adaptive layouts, native links and the website review. |
| **Mini App** or **режим мини-аппа**. A Telegram Mini App, TMA, Telegram Web App or interface launched inside Telegram. Includes a local browser preview of that product. | [Telegram Mini App development](references/mini-app.md). Use the host contract, Telegram interactions and Mini App review. |
| Both a website and a Mini App | Apply each guide to its own entry point. Share data, brand assets and suitable components. Isolate host initialization, navigation, layout and tests. Verify the browser entry without Telegram. |

A small screen, a glass effect, an installed SDK or the skill's name alone cannot identify the host. For an ambiguous existing project inspect routing, entry points, launch requirements and the affected page. For a new unqualified web page default to Website. Ask only if the answer changes the implementation and the available evidence cannot settle it.

## Shared practice

- Work in the user's project. Honor the existing framework, language, content, audience and scope. For an audit, inspect the rendered experience and report findings before making unrequested changes. For a focused fix keep the pass local.
- Use real subject matter, legible typography, intentional proportions and restrained motion. Make the main action work and show its outcome. Keep keyboard, touch and reduced motion usable. Inspect the result, including one difficult state, before delivery.
- Never put the middle dot U+00B7 in authored UI, including entities, escapes, localization, CSS or accessible labels. Separate facts with spacing or natural language. Preserve user content.
- Resolve linked resources from the file containing the link. Run bundled tools by absolute path when outside the skill. Load only relevant guides and assets. Report what actually ran, disclose simulations and name important untested conditions.
- When maintaining the skill, run [check_skill.py](scripts/check_skill.py) and the affected browser tests. Keep both routes self-contained in this installation.
