() => {
  const all = (selector) => [...document.querySelectorAll(selector)];
  const rendered = (el) =>
    el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility === "visible" &&
    el.checkVisibility?.({ opacityProperty: true }) !== false;
  const visible = (el) =>
    rendered(el) && !el.closest('[hidden],[inert],[aria-hidden="true"]');
  const failures = [];
  const warnings = [];
  const title = document.title.trim();
  const lang = document.documentElement.lang.trim();
  const viewport =
    all('meta[name="viewport" i]').at(-1)?.content.trim().toLowerCase() || "";
  if (!title) failures.push("site-missing-title");
  else if (
    /^(untitled(?: document)?|document|vite \+ react|react app|без названия)$/i.test(
      title,
    )
  )
    warnings.push("site-placeholder-title");
  if (!lang) failures.push("site-missing-lang");
  if (!viewport) failures.push("site-missing-viewport");
  else if (!/width\s*=\s*device-width|initial-scale\s*=/.test(viewport))
    warnings.push("site-check-viewport");
  const limit = Number(viewport.match(/maximum-scale\s*=\s*([\d.]+)/)?.[1]);
  if (/user-scalable\s*=\s*(no|0)\b/.test(viewport) || limit <= 1)
    failures.push("site-zoom-disabled");
  else if (limit < 2) warnings.push("site-zoom-limited");

  const headings = all('h1,[role="heading"][aria-level="1"]').filter(visible);
  const mains = all('main,[role="main"]').filter(visible);
  if (!document.querySelector('dialog[open],[aria-modal="true"]')) {
    if (headings.length !== 1) warnings.push("site-check-h1");
    if (mains.length !== 1) warnings.push("site-check-main");
  }
  if (all("[tabindex]").some((el) => el.tabIndex > 0 && visible(el)))
    warnings.push("site-tab-order");

  // Compare resolved addresses so <base>, query strings and links to other
  // documents work. Do not follow links or include page URLs in the report.
  const links = all(
    'a[href]:not([download],[role="button"],[aria-disabled="true"])',
  ).filter((el) => el instanceof HTMLAnchorElement && visible(el));
  const named = new Set(all("a[name]").map((el) => el.name));
  const brokenLinks = [];
  for (const [i, link] of links.entries()) {
    if (link.href.split("#")[0] !== location.href.split("#")[0]) continue;
    let id = link.hash.slice(1).split(":~:")[0];
    if (!id || /^[!/]/.test(id) || /^top$/i.test(id)) continue;
    try {
      id = decodeURIComponent(id);
    } catch {
      // A literal percent sign can belong to a real target.
    }
    if (!document.getElementById(id) && !named.has(id)) brokenLinks.push(i + 1);
  }
  if (brokenLinks.length) failures.push("site-broken-fragment");
  const target = document.querySelector(":target");
  if (target && visible(target)) {
    const r = target.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + 1);
    if (top && !target.contains(top) && !top.contains(target))
      warnings.push("site-check-anchor-overlap");
  }

  // Record DOM positions, including failed images collapsed to zero size.
  const brokenImages = [];
  const missingAlt = [];
  for (const [i, image] of [...document.images].entries()) {
    if (!rendered(image)) continue;
    if (
      image.complete &&
      !image.naturalWidth &&
      (image.currentSrc || image.getAttribute("src")?.trim() || image.srcset)
    )
      brokenImages.push(i + 1);
    if (
      image.hasAttribute("alt") ||
      !visible(image) ||
      image.matches('[role="none"],[role="presentation"]') ||
      image.getAttribute("aria-label")?.trim()
    )
      continue;
    const ids = image.getAttribute("aria-labelledby") || "";
    if (
      !ids
        .split(/\s+/)
        .some((id) => id && document.getElementById(id)?.textContent.trim())
    )
      missingAlt.push(i + 1);
  }
  if (brokenImages.length) failures.push("site-broken-image");
  if (missingAlt.length) failures.push("site-missing-alt");
  return {
    failures,
    warnings,
    titleLength: title.length,
    lang,
    viewport,
    h1Count: headings.length,
    mainCount: mains.length,
    visibleLinks: links.length,
    brokenLinks,
    brokenImages,
    missingAlt,
  };
};
