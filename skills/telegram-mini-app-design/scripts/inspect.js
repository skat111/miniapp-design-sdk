(selectors) => {
  const website = selectors?.website === true;
  if (website) selectors = null;
  const targetSize = website && !navigator.maxTouchPoints ? 24 : 44;
  const root = document.documentElement;
  // Mobile engines can inflate innerWidth to match an overflowing child.
  // Use the layout viewport for document and control bounds, even at zoom.
  const layout = document.compatMode === "BackCompat" ? document.body : root;
  const viewportWidth = layout.clientWidth || innerWidth;
  const viewportHeight = layout.clientHeight || innerHeight;
  const surface = document.querySelector("dialog[open]") || document;
  const painted = (el) => {
    const r = el.getBoundingClientRect();
    return (
      r.width > 1 &&
      r.height > 1 &&
      r.bottom > 0 &&
      r.top < viewportHeight &&
      !el.closest("[hidden]") &&
      getComputedStyle(el).visibility !== "hidden"
    );
  };
  const visible = (el) =>
    painted(el) && !el.closest("[inert],[aria-hidden=true]");
  const controls = [
    ...surface.querySelectorAll(
      "button,input:not([type=hidden]),textarea,select,details>summary:first-of-type,a[href],[role=button],[role=tab],[role=switch],[role=checkbox]",
    ),
  ].filter(visible);
  const results = {
    overflow: Math.max(0, root.scrollWidth - viewportWidth),
    outside: [],
    small: [],
    covered: [],
    unlabeled: [],
    clipped: [],
    count: controls.length,
  };
  // Check decoded UI strings, including decorative text hidden from
  // assistive technology. Report the source without copying private text.
  const middleDot = String.fromCodePoint(0xb7);
  const hits = (results.middleDots = []);
  function checkCopy(el, source, value) {
    if (value?.includes(middleDot)) {
      hits.push({ element: el.localName, id: el.id, source });
    }
  }
  checkCopy(document.documentElement, "document.title", document.title);
  function scanCopy(container) {
    for (const el of container.querySelectorAll("*")) {
      if (
        el.matches("script,style,noscript,template,head *,input[type=hidden]")
      )
        continue;
      if (el.shadowRoot) scanCopy(el.shadowRoot);
      const css = style(el);
      if (css.display === "none" || css.visibility !== "visible") continue;
      if (
        !el.getClientRects().length &&
        css.display !== "contents" &&
        !el.matches("option, optgroup, svg title")
      )
        continue;
      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) checkCopy(el, "text", node.data);
      }
      for (const name of [
        "placeholder",
        "aria-placeholder",
        "aria-label",
        "aria-description",
        "aria-valuetext",
        "aria-roledescription",
        "alt",
        "title",
        "label",
      ])
        checkCopy(el, name, el.getAttribute(name));
      if (el.matches("input:is([type=button],[type=submit],[type=reset])"))
        checkCopy(el, "value", el.value);
      for (const pseudo of ["::before", "::after", "::marker"]) {
        const part = getComputedStyle(el, pseudo);
        if (
          part.content !== "none" &&
          part.content !== "normal" &&
          part.display !== "none" &&
          part.visibility === "visible"
        )
          checkCopy(el, pseudo, part.content);
      }
    }
  }
  const role = (el) => el.getAttribute("role") || el.tagName.toLowerCase();
  for (const [i, el] of controls.entries()) {
    const r = el.getBoundingClientRect(),
      id =
        role(el) +
        " #" +
        (i + 1) +
        " " +
        (el.getAttribute("aria-label") || el.innerText || el.id || "")
          .trim()
          .slice(0, 38);
    if (r.left < -1 || r.right > viewportWidth + 1) results.outside.push(id);
    // A real label can make the full row tappable around a small check or radio.
    const largeLabel =
      el.matches('input[type="checkbox"],input[type="radio"]') &&
      [...(el.labels || [])].some((label) => {
        if (!visible(label) || getComputedStyle(label).pointerEvents === "none")
          return false;
        const rect = label.getBoundingClientRect();
        if (rect.width < targetSize || rect.height < targetSize) return false;
        const hit = document.elementFromPoint(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
        );
        return (
          hit &&
          label.contains(hit) &&
          (hit === el ||
            !hit.closest("a,button,input,textarea,select,[role=button]"))
        );
      });
    const inlineLink = website && el.matches("a[href]") &&
      el.closest("p,blockquote,figcaption,dd") && getComputedStyle(el).display === "inline";
    if ((r.width < targetSize || r.height < targetSize) && !largeLabel && !inlineLink)
      results.small.push([id, Math.round(r.width), Math.round(r.height)]);
    const namedBy = (el.getAttribute("aria-labelledby") || "")
      .trim()
      .split(/\s+/)
      .some((id) => document.getElementById(id)?.textContent?.trim());
    if (
      !el.innerText?.trim() &&
      !el.getAttribute("aria-label")?.trim() &&
      !namedBy &&
      !(website && el.matches('input[type="submit"],input[type="reset"],input[type="button"]') && el.value.trim()) &&
      ![...(el.labels || [])].some((l) => l.innerText?.trim()) &&
      !el.title?.trim() &&
      ![...el.querySelectorAll("img[alt],svg title")].some((c) =>
        (c.alt || c.textContent)?.trim(),
      )
    )
      results.unlabeled.push(id);
    const x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    if (
      y >= 0 &&
      y < viewportHeight &&
      x >= 0 &&
      x < viewportWidth &&
      !el.disabled
    ) {
      const top = document.elementFromPoint(x, y);
      if (top && !el.contains(top) && !top.contains(el))
        results.covered.push(id);
    }
  }
  for (const el of surface.querySelectorAll(
    "h1,h2,h3,label,button,button span",
  )) {
    if (
      visible(el) &&
      el.clientWidth > 0 &&
      el.scrollWidth - el.clientWidth > 2 &&
      ["hidden", "clip"].includes(getComputedStyle(el).overflowX)
    )
      results.clipped.push(role(el));
  }
  const main = document.querySelector("main") || document.body;
  const title = [...surface.querySelectorAll("h1,h2")].find(visible) || main;
  results.font = getComputedStyle(title).fontFamily;
  results.background = getComputedStyle(main).backgroundColor;
  const area = selectors
    ? document.querySelector(selectors.area)
    : [...surface.querySelectorAll(".tma-empty-area")].find(visible);
  if (selectors && (!area || !visible(area)))
    throw Error("Empty-state area missing or hidden");
  if (area) {
    const rect = (key, fallback) => {
      const el = selectors?.[key]
        ? document.querySelector(selectors[key])
        : fallback;
      if (!el || !el.getClientRects().length)
        throw Error("Missing empty-state element: " + key);
      return el.getBoundingClientRect();
    };
    const a = area.getBoundingClientRect(),
      g = rect("group", area.querySelector(".tma-empty-group"));
    const top = Math.max(
      0,
      a.top,
      selectors?.header ? rect("header").bottom : 0,
    );
    const bottom = Math.min(
      viewportHeight,
      a.bottom,
      selectors?.dock ? rect("dock").top : viewportHeight,
    );
    const left = Math.max(0, a.left),
      right = Math.min(viewportWidth, a.right),
      h = bottom - top;
    if (h <= 0 || right <= left) throw Error("Empty state has no usable area");
    const dx = Math.round((g.left + g.right - left - right) / 2),
      dy = Math.round((g.top + g.bottom - top - bottom) / 2);
    const warnings = [];
    if (g.bottom > bottom + 1 && g.height <= h)
      warnings.push("Check overlap with dock or safe area");
    if (g.height > h)
      warnings.push("Verify scroll access to first line and final action");
    else if (Math.abs(dy) > Math.max(14, 0.04 * h))
      warnings.push("Review vertical centering");
    if (Math.abs(dx) > Math.max(8, 0.03 * (right - left)))
      warnings.push("Review horizontal centering");
    const info = {
      offsetX: dx,
      offsetY: dy,
      usableHeight: Math.round(h),
      warnings,
    };
    const art = selectors?.sticker
      ? document.querySelector(selectors.sticker)
      : area.querySelector(".tma-empty-sticker");
    if (selectors?.sticker && !art)
      throw Error("Missing sticker selector: " + selectors.sticker);
    if (art && !art.getClientRects().length) {
      info.stickerHidden = true;
      if (h >= 470) warnings.push("Review hidden focal sticker");
    }
    if (art?.getClientRects().length) {
      const box = rect("sticker", art);
      info.stickerSize = Math.round(Math.min(box.width, box.height));
      if (h >= 530 && info.stickerSize < Math.min(140, Math.round(h * 0.21)))
        warnings.push("Review small focal sticker");
    }
    results.emptyState = info;
  }

  // Text runs, rather than a container's entire innerText, avoid duplicate reports.
  // Compute source-over compositing for flat sRGB backgrounds and nested opacity.
  // Unknown backdrop, gradients, media and blend effects require inspection of the PNG.
  const metrics = { measured: 0, failed: [], uncertain: 0, examples: [] };
  const rgba = (s) => {
    if (!/^rgba?\(/.test(s)) return null;
    const a = s.match(/[\d.]+/g).map(Number);
    if (a.length === 3) a.push(1);
    return a.length === 4 && a.every(Number.isFinite) ? a : null;
  };
  const over = (fg, bg) => {
    const a = fg[3] + bg[3] * (1 - fg[3]);
    return a === 0
      ? [0, 0, 0, 0]
      : [0, 1, 2]
          .map((i) => (fg[i] * fg[3] + bg[i] * bg[3] * (1 - fg[3])) / a)
          .concat(a);
  };
  function lum(rgb) {
    const c = rgb
      .slice(0, 3)
      .map((n) => n / 255)
      .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const styles = new Map();
  function style(e) {
    if (!styles.has(e)) styles.set(e, getComputedStyle(e));
    return styles.get(e);
  }
  scanCopy(document);
  const positionCache = new Map();
  function positioned(parent) {
    if (!positionCache.has(parent))
      positionCache.set(
        parent,
        Array.from(parent.children).filter((el) =>
          ["absolute", "fixed"].includes(style(el).position),
        ),
      );
    return positionCache.get(parent);
  }
  function ratioFor(el, x, y) {
    const text = style(el),
      layers = document.elementsFromPoint(x, y);
    let ink = rgba(text.webkitTextFillColor || text.color),
      base = [0, 0, 0, 0];
    if (!ink) return null;
    for (let parent = el; parent; parent = parent.parentElement) {
      const s = style(parent);
      if (
        (s.mixBlendMode && s.mixBlendMode !== "normal") ||
        s.filter !== "none" ||
        s.textShadow !== "none"
      )
        return null;
      if (base[3] < 1) {
        // Sibling selection plates, absolutely positioned artwork, and
        // pseudo-elements may sit between an ancestor and its text.
        if (parent !== el) {
          const stack = layers;
          const limit = stack.indexOf(parent);
          if (
            limit >= 0 &&
            stack
              .slice(0, limit)
              .some(
                (layer) =>
                  parent.contains(layer) &&
                  !layer.contains(el) &&
                  !el.contains(layer),
              )
          )
            return null;
          for (const layer of positioned(parent)) {
            if (layer.contains(el)) continue;
            const ls = style(layer);
            if (
              !["absolute", "fixed"].includes(ls.position) ||
              ls.visibility === "hidden"
            )
              continue;
            const r = layer.getBoundingClientRect();
            if (x >= r.left && x < r.right && y >= r.top && y < r.bottom)
              return null;
          }
        }
        for (const pseudo of ["::before", "::after"]) {
          const ps = getComputedStyle(parent, pseudo);
          if (
            !["none", "normal"].includes(ps.content) &&
            ps.display !== "none" &&
            (ps.backgroundImage !== "none" ||
              (rgba(ps.backgroundColor)?.[3] ?? 1) > 0)
          )
            return null;
        }
        const color = rgba(s.backgroundColor);
        if (
          !color ||
          s.backgroundImage !== "none" ||
          (s.backdropFilter && s.backdropFilter !== "none") ||
          (s.webkitBackdropFilter && s.webkitBackdropFilter !== "none") ||
          parent.matches("[data-glass-ready]")
        )
          return null;
        ink = over(ink, color);
        base = over(base, color);
      }
      ink[3] *= Number(s.opacity);
      base[3] *= Number(s.opacity);
    }
    const fallback = style(root).colorScheme;
    if (base[3] < 1 && fallback !== "normal") return null;
    const white = [255, 255, 255, 1];
    const a = lum(over(ink, white)),
      b = lum(over(base, white));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }
  const textNodes = document.createTreeWalker(
    surface === document ? document.body : surface,
    NodeFilter.SHOW_TEXT,
  );
  const range = new Range(),
    seenText = new Set(),
    typeHints = [];
  for (let n = textNodes.nextNode(); n; n = textNodes.nextNode()) {
    const el = n.parentElement;
    if (
      !el ||
      seenText.has(el) ||
      !n.data.trim() ||
      el.closest(
        "script,style,noscript,svg,template,[hidden],[inert],.sr-only",
      ) ||
      !visible(el)
    )
      continue;
    range.selectNodeContents(n);
    const rect = range.getBoundingClientRect();
    if (
      rect.bottom <= 0 ||
      rect.top >= viewportHeight ||
      rect.right <= 0 ||
      rect.left >= viewportWidth ||
      !rect.height
    )
      continue;
    if (el.closest(":disabled,[aria-disabled=true]")) continue;
    const x = Math.min(
      viewportWidth - 1,
      Math.max(0, rect.left + rect.width / 2),
    );
    const y = Math.min(
      viewportHeight - 1,
      Math.max(0, rect.top + rect.height / 2),
    );
    const top = document.elementFromPoint(x, y);
    if (top && !el.contains(top) && !top.contains(el)) continue;
    seenText.add(el);
    const label =
      el.localName +
      (el.id ? "#" + el.id : "") +
      " " +
      n.data.trim().replace(/\s+/g, " ").slice(0, 42);
    const s = style(el),
      size = parseFloat(s.fontSize),
      weight = parseInt(s.fontWeight);
    const required = size >= 24 || (weight >= 700 && size >= 18.6666) ? 3 : 4.5;
    const ratio = ratioFor(el, x, y);
    if (ratio === null) {
      metrics.uncertain++;
      if (metrics.examples.length < 5) metrics.examples.push(label);
    } else {
      metrics.measured++;
      if (ratio < required)
        metrics.failed.push({ label, ratio: +ratio.toFixed(2), required });
    }
    if (
      size < 11 ||
      (size < 13 &&
        !el.closest("nav,[role=tab],[role=tablist],small,time,sup,sub"))
    )
      typeHints.push({ label, size });
  }
  results.contrast = metrics;
  results.typeHints = typeHints;
  results.designHints = [];
  const hint = (code, detail) => results.designHints.push({ code, detail });
  const inView = (sel) => [...surface.querySelectorAll(sel)].filter(painted);
  // Compare siblings in one inventory, including mounted rows below the fold.
  // A repeated quote is a prompt to inspect the data, never proof of a tariff.
  const inventories = new Map();
  const rowSelector =
    "li,tr,article,[role=row],[role=listitem],.row,[data-catalog-row]";
  const unit =
    /^(?:stars?|usdt|ton|gram|usd|eur|rub|₽|€|\$|руб\.?|зв[её]зд[аы]?)$/iu;
  const rendered = (el) =>
    !el.closest("[hidden],[inert],[aria-hidden=true]") &&
    el.getClientRects().length > 0 &&
    style(el).visibility === "visible" &&
    el.checkVisibility?.({ opacityProperty: true }) !== false;
  const onScreen = (el) => {
    const r = el.getBoundingClientRect();
    return rendered(el) && painted(el) && r.right > 0 && r.left < viewportWidth;
  };
  // Observations only. Colourful and monochrome designs use the same test.
  // Reuse the visible text samples from the contrast pass, including nested labels.
  const sizes = new Set(),
    weights = new Set(),
    titles = new Map(),
    copy = new Map(),
    actions = new Map();
  for (const el of seenText) {
    if (!rendered(el)) continue;
    const css = style(el);
    const size = parseFloat(css.fontSize);
    sizes.add(size);
    weights.add(css.fontWeight);
    const type = [size, css.fontWeight, css.fontFamily].join("|");
    const action = el.closest("button,a[href],[role=button]");
    if (action) {
      if (
        !action.matches(":disabled,[aria-disabled=true]") &&
        !actions.has(action)
      )
        actions.set(
          action,
          [
            type,
            css.color,
            style(action).backgroundColor,
            style(action).backgroundImage,
          ].join("|"),
        );
      continue;
    }
    const block = el.closest("h1,h2,h3,[role=heading],p");
    if (!block) continue;
    const group = block.matches("p") ? copy : titles;
    const parent = block.parentElement;
    if (!group.has(parent)) group.set(parent, new Set());
    group.get(parent).add(type);
  }
  const direction = (results.artDirection = {
    sizesPx: [...sizes].sort((a, b) => a - b),
    weights: [...weights].sort((a, b) => Number(a) - Number(b)),
    matchingHeadingGroups: 0,
    primaryActions: 0,
    matchingPrimaryActions: 0,
  });
  // Show opaque control colors for comparison across states. Ignore quiet
  // neutrals and artwork. A swatch is a CSS sample, never a contrast verdict.
  const swatches = new Set();
  const repeats = new Map();
  for (const action of actions.keys()) {
    if (action.closest("[data-brand]") || !onScreen(action)) continue;
    const css = style(action);
    for (const paint of [css.color, css.backgroundColor]) {
      const rgb = rgba(paint);
      if (!rgb || rgb[3] < 1 || swatches.size >= 8) continue;
      const channels = rgb.slice(0, 3);
      if (Math.max(...channels) - Math.min(...channels) < 38) continue;
      swatches.add(
        "#" + channels.map((v) => v.toString(16).padStart(2, "0")).join(""),
      );
    }
    // A wide identical action beside varying content can compete with it.
    // Group siblings only, retaining the count without recording their labels.
    const row = action.closest(rowSelector);
    if (!row || row === action || !row.parentElement) continue;
    const ratio =
      action.getBoundingClientRect().width / row.getBoundingClientRect().width;
    if (ratio < 0.25 || ratio > 0.65) continue;
    const text = action.innerText.trim().replace(/\s+/g, " ");
    if (!text || text === row.innerText.trim().replace(/\s+/g, " ")) continue;
    if (!repeats.has(row.parentElement))
      repeats.set(row.parentElement, new Map());
    const labels = repeats.get(row.parentElement);
    if (!labels.has(text)) labels.set(text, new Set());
    const rows = labels.get(text);
    rows.add(row);
    if (rows.size >= 3)
      direction.repeatedWideActions = Math.max(
        direction.repeatedWideActions || 0,
        rows.size,
      );
  }
  if (swatches.size) direction.controlColors = [...swatches];
  for (const [parent, types] of titles) {
    if ([...types].some((type) => copy.get(parent)?.has(type)))
      direction.matchingHeadingGroups++;
  }
  for (const [action, face] of actions) {
    if (
      !action.matches(
        '.primary,[data-primary],[data-grow-key],[data-accent-role="fill"]',
      )
    )
      continue;
    direction.primaryActions++;
    if (
      [...action.parentElement.children].some(
        (el) => el !== action && actions.get(el) === face,
      )
    )
      direction.matchingPrimaryActions++;
  }
  for (const cell of surface.querySelectorAll(
    "[data-price],.price,.cost,.amount,.money,[itemprop=price]",
  )) {
    const row = cell.closest(rowSelector);
    if (!row || !rendered(row) || !rendered(cell)) continue;
    const parent = row.parentElement;
    if (!inventories.has(parent)) inventories.set(parent, new Map());
    const group = inventories.get(parent);
    const quote = (cell.innerText || "").trim().replace(/\s+/gu, " ");
    const currency = quote.match(
      /^\d+(?: \d{3})*(?:[.,]\d+)? ?([^\d\s.,].*)$/u,
    )?.[1];
    // Ignore combined prices, extra terms, unrecognized units and blank prices.
    const amount = currency && unit.test(currency) ? quote : null;
    const action = cell.closest("button,a,[role=button]");
    const joined =
      amount &&
      action &&
      !action.matches("[aria-label],[aria-labelledby]") &&
      [...cell.children].some((child) => {
        const prev = child.previousSibling;
        return (
          prev &&
          /\d$/u.test(prev.textContent) &&
          rendered(child) &&
          /^\p{L}/u.test(child.textContent) &&
          unit.test(child.textContent) &&
          style(child).display === "inline"
        );
      });
    group.set(
      row,
      group.has(row) ? {} : { amount, joined, shown: onScreen(cell) },
    );
  }
  for (const [parent, group] of inventories) {
    const cells = [...group.values()],
      shown = cells.filter((c) => c.shown);
    if (shown.length < 2) continue;
    if (
      cells.length >= 5 &&
      cells[0].amount &&
      cells.every((c) => c.amount === cells[0].amount) &&
      [...parent.children].every(
        (row) => !row.matches(rowSelector) || !rendered(row) || group.has(row),
      )
    )
      hint(
        "repeated-price",
        cells.length +
          " matching quotes. Check the complete rate and terms before grouping.",
      );
    if (shown.filter((c) => c.joined).length >= 2)
      hint(
        "joined-price-unit",
        "Check the accessible name. A CSS margin does not separate an amount and its unit in text.",
      );
  }
  for (const el of controls) {
    if (!el.closest("[data-tma-compact]") || !onScreen(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.top >= 0 || r.bottom > r.height * 0.45 || r.bottom < 1) continue;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom / 2);
    if (hit && el.contains(hit)) {
      hint(
        "compact-header-fragment",
        "Part of a hidden control remains at the upper edge. Check the settled header and its shadow.",
      );
      break;
    }
  }
  if (
    controls.some((el) => {
      if (
        !el.matches(
          "button[data-grow-key],footer button,.primary,[data-primary]",
        ) ||
        el.matches(
          ":disabled,[aria-disabled=true],[aria-label],[aria-labelledby]",
        ) ||
        !onScreen(el)
      )
        return false;
      const value = el.innerText
        .trim()
        .match(
          /^(?:расч[её]т|сумма|итого|стоимость|total|quote|estimate)(?:\s+на)?(?:\s+|\s*:\s*)[$€₽]?\d[\d\s.,]*([^\s→›]*)\s*[→›]?$/iu,
        );
      return value && (!value[1] || unit.test(value[1]));
    })
  )
    hint(
      "unclear-primary-action",
      "A total names a value. Check that the visible label explains what tapping does.",
    );
  if (!website && surface === document) {
    const labelOf = (el) =>
      (el.innerText || el.getAttribute("aria-label") || "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();
    const active = inView(
      '[role="tab"][aria-selected="true"], nav [aria-current="page"], [role="navigation"] [aria-current="page"]',
    ).filter(
      (el) =>
        visible(el) && el.getBoundingClientRect().top > viewportHeight / 2,
    );
    const repeated = inView(
      "header h1, header h2, main > h1, [role=tabpanel] > h1",
    ).find(
      (el) =>
        visible(el) &&
        el.getBoundingClientRect().top < viewportHeight / 3 &&
        labelOf(el) &&
        active.some((tab) => labelOf(el) === labelOf(tab)),
    );
    if (repeated)
      hint("duplicate-tab-heading", repeated.innerText.trim().slice(0, 64));
  }
  for (const node of inView(
    "h1,h2,h3,h4,header,section,[data-feature],.hero,aside,b,strong,span",
  )) {
    const label = node.innerText?.trim() || "";
    if (
      label.length < 140 &&
      /номер дня|товар дня|выбор дня|featured (number|item)|deal of the day|предложение дня|👑/iu.test(
        label,
      )
    ) {
      hint("merchandising", label.slice(0, 56));
      break;
    }
  }
  if (
    !website && inView("[data-promo],.promo,.hero,[data-feature],.banner").some(
      (e) => e.querySelector("img,svg,canvas") && e.offsetHeight >= 90,
    )
  )
    hint(
      "illustrated-promotion",
      "Check that the content justifies displaced rows",
    );
  if (
    inView("img").some((e) =>
      /sim[-_ ]?card|sim[ -]?карта|сим[ -]?карт/i.test(e.alt || ""),
    ) ||
    inView('[data-icon="crown"],.crown,.sim-card,svg.sim').length
  )
    hint("decorative-mark", "Review relevance and provenance");
  if (
    inView("[data-token],.price,.cost").some(
      (e) =>
        e.querySelector("svg:not([data-brand])") &&
        !e.querySelector("img,[data-brand]"),
    )
  )
    hint("brand-source", "Verify currency mark and asset source");
  if (
    inView("h1,h2,h3").some(
      (e) => e.querySelector("svg") && parseFloat(style(e).fontSize) < 16,
    )
  )
    hint("caption-icon", "Review hierarchy and purpose of this icon");
  if (inView(".card .card,[data-card] [data-card]").length)
    hint("nested-cards", "Check grouping");
  const grab = inView(
    ".grab i,[data-sheet-bar],.sheet-handle,.tma-grip,[data-grip]",
  )[0];
  if (!website && grab) {
    const sheet = grab.closest(".sheet,[data-sheet],[role=dialog],dialog");
    if (sheet) {
      const offset = Math.round(
        grab.getBoundingClientRect().top - sheet.getBoundingClientRect().top,
      );
      results.gripInset = offset;
      if (offset < 4 || offset > 10) hint("grip-inset", offset);
      const close = [...sheet.querySelectorAll("button")].filter(
        (e) =>
          visible(e) &&
          !e.contains(grab) &&
          (/^(close|закрыть)$/i.test(e.getAttribute("aria-label") || e.title) ||
            /^[×✕✖]$/.test(e.innerText.trim())),
      );
      if (close.length)
        hint("duplicate-close", "Check for a redundant corner X");
    }
  }
  if (
    inView("header h1, header h2, main > h1").some((e) =>
      /^(привет|добро пожаловать|welcome|hello)[! ,]/iu.test(e.innerText),
    )
  )
    hint("greeting", "Review relevance to the task");
  if (!website && inView(".card,[data-card]").length >= 4)
    hint("card-list", "Compare against a single list with dividers");
  const panels = inView("[role=tabpanel],main,.sheet,[data-scroll]");
  results.panelOverflow = panels
    .filter(
      (el) =>
        el.clientWidth > 0 &&
        el.scrollWidth - el.clientWidth > 2 &&
        !["auto", "scroll"].includes(style(el).overflowX),
    )
    .map((el) => ({
      panel: el.id || el.className || el.tagName,
      px: el.scrollWidth - el.clientWidth,
    }));
  results.canvases = inView("canvas").length;
  const scene = surface === document ? main : surface;
  const bounds = scene.getBoundingClientRect();
  results.region = [bounds.left, bounds.top, bounds.right, bounds.bottom].map(
    Math.round,
  );

  return results;
};
