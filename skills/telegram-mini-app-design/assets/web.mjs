// Browser controls. The app owns URLs, choice state and browser history.
const webMotion = matchMedia("(prefers-reduced-motion: reduce)");
const allowed = (el) =>
  !webMotion.matches &&
  !document.hidden &&
  !!el.animate &&
  !el.closest('[data-tma-quality="4"]');
const selected =
  ':scope > :is(a,button):is([aria-current]:not([aria-current="false"]),[aria-selected="true"],[aria-pressed="true"])';

export function bindWebSwitch(root) {
  if (root.hasAttribute("data-web-ready")) throw new Error("Already bound");
  const lens = document.createElement("i");
  lens.setAttribute("data-web-lens", "");
  lens.setAttribute("aria-hidden", "true");
  root.prepend(lens);
  let move,
    current,
    done = false;
  function paint() {
    if (done) return;
    const next = root.querySelector(selected);
    if (!next || !next.offsetWidth) {
      move?.cancel();
      current = null;
      root.removeAttribute("data-web-ready");
      lens.hidden = true;
      return;
    }
    const a = next.getBoundingClientRect(),
      b = root.getBoundingClientRect();
    const x = a.left - b.left - root.clientLeft + root.scrollLeft;
    const y = a.top - b.top - root.clientTop + root.scrollTop;
    const animate = current && next !== current && allowed(root);
    const old = animate ? lens.getBoundingClientRect() : null;
    move?.cancel();
    lens.hidden = false;
    root.setAttribute("data-web-ready", "");
    Object.assign(lens.style, {
      left: x + "px",
      top: y + "px",
      width: a.width + "px",
      height: a.height + "px",
    });
    if (old && old.width) {
      const dx = old.left + old.width / 2 - a.left - a.width / 2;
      const dy = old.top + old.height / 2 - a.top - a.height / 2;
      move = lens.animate(
        [
          {
            transform: `translate(${dx}px,${dy}px) scale(${old.width / a.width},${old.height / a.height})`,
          },
          {
            transform: `translate(${dx * 0.45}px,${dy * 0.45}px) scale(1.09,.96)`,
            offset: 0.34,
          },
          { transform: "none" },
        ],
        { duration: 320, easing: "cubic-bezier(.2,.78,.28,1)" },
      );
    }
    current = next;
  }
  const state = new MutationObserver(paint);
  const sizes = new ResizeObserver(paint);
  sizes.observe(root);
  for (const el of root.querySelectorAll(":scope > :is(button,a)"))
    sizes.observe(el);
  state.observe(root, {
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-current", "aria-selected", "aria-pressed", "dir"],
  });
  const stop = () => move?.cancel();
  webMotion.addEventListener("change", stop);
  paint();
  return {
    refresh: paint,
    destroy() {
      done = true;
      move?.cancel();
      sizes.disconnect();
      state.disconnect();
      webMotion.removeEventListener("change", stop);
      root.removeAttribute("data-web-ready");
      lens.remove();
    },
  };
}

// Animate the continuous sheet from its source. Text gets its own opacity
// and short focus change, with no scaling. The dialog owns focus and inertness.
export function bindWebPanel(panel, onDismiss) {
  const body = panel.querySelector("[data-web-body]");
  if (!body || !onDismiss)
    throw new TypeError("Provide data-web-body and a dismiss callback");
  let source,
    run = [],
    direction = 0,
    token = 0,
    copy,
    start,
    end;
  function clear() {
    for (const animation of run) animation.cancel();
    copy?.remove();
    start?.removeAttribute("data-web-moving");
    end?.removeAttribute("data-web-moving");
    copy = start = end = null;
    run = [];
  }
  // An optional shared thumbnail stays sharp while the supporting text focuses.
  function carryImage(close, opts, b) {
    start = source.querySelector("img[data-web-focal]");
    end = body.querySelector("img[data-web-focal]");
    if (!start || !end || !start.naturalWidth || start.src !== end.src) return;
    const r = start.getBoundingClientRect(),
      to = end.getBoundingClientRect();
    if (
      !r.width ||
      !r.height ||
      !to.width ||
      !to.height ||
      to.top < b.top ||
      to.bottom > b.bottom ||
      Math.abs(r.width / r.height - to.width / to.height) > 0.02
    )
      return;
    const from = {
      transform: `translate(${r.left - to.left}px,${r.top - to.top}px) scale(${r.width / to.width})`,
    };
    const atRest = { transform: "none" };
    copy = document.createElement("img");
    copy.src = start.currentSrc || start.src;
    copy.alt = "";
    copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, {
      position: "absolute",
      pointerEvents: "none",
      zIndex: "3",
      transformOrigin: "0 0",
      left: to.left - b.left + "px",
      top: to.top - b.top + "px",
      width: to.width + "px",
      height: to.height + "px",
      borderRadius: getComputedStyle(end).borderRadius,
      objectFit: getComputedStyle(end).objectFit,
    });
    panel.append(copy);
    start.setAttribute("data-web-moving", "");
    end.setAttribute("data-web-moving", "");
    run.push(copy.animate(close ? [atRest, from] : [from, atRest], opts));
  }
  function finish(close) {
    ++token;
    clear();
    direction = 0;
    panel.removeAttribute("data-web-closing");
    if (close && panel.open) panel.close();
  }
  function settle() {
    finish(direction === -1);
  }
  function motion(close) {
    const seq = ++token;
    const a = source?.isConnected && source.getBoundingClientRect();
    const b = panel.getBoundingClientRect();
    if (
      !a ||
      !a.width ||
      !b.width ||
      a.bottom <= 0 ||
      a.top >= innerHeight ||
      a.right <= 0 ||
      a.left >= innerWidth ||
      !allowed(panel)
    )
      return finish(close);
    panel.toggleAttribute("data-web-closing", close);
    if (run.length && direction !== (close ? -1 : 1)) {
      for (const effect of run) effect.reverse();
    } else {
      clear();
      const dx = a.left + a.width / 2 - b.left - b.width / 2,
        dy = a.top + a.height / 2 - b.top - b.height / 2;
      const w = Math.min(a.width / b.width, 1.15),
        h = Math.min(a.height / b.height, 1);
      // Hide the stationary text before its backing and thumbnail move away.
      // A shared timeline keeps the same ordering on interrupted reversals.
      const duration = close ? 290 : 340;
      const delay = close ? 68 : 0;
      const opts = {
        delay,
        duration: duration - delay,
        easing: "cubic-bezier(.22,.74,.24,1)",
        fill: "both",
      };
      const from = {
        transform: `translate(${dx}px,${dy}px) scale(${w},${h})`,
        opacity: 0.35,
        borderRadius: `${Math.min(18 / w, b.width / 2)}px / ${Math.min(18 / h, b.height / 2)}px`,
      };
      const to = {
        transform: "none",
        opacity: 1,
        borderRadius: getComputedStyle(panel).borderRadius,
      };
      const blurred = {
        opacity: 0,
        filter: "blur(3px)",
        transform: "translateY(2px)",
      };
      const clearText = { opacity: 1, filter: "none", transform: "none" };
      try {
        const sheet = panel.animate(close ? [to, from] : [from, to], {
          ...opts,
          pseudoElement: "::before",
        });
        // Older engines silently target the dialog instead of the pseudo-element.
        if (sheet.effect.pseudoElement !== "::before") {
          sheet.cancel();
          return finish(close);
        }
        run.push(sheet);
        carryImage(close, opts, b);
        run.push(
          body.animate(
            close
              ? [clearText, { ...blurred, offset: delay / duration }, blurred]
              : [blurred, { ...blurred, offset: 0.55 }, clearText],
            { duration, fill: "both" },
          ),
        );
      } catch {
        return finish(close);
      }
    }
    direction = close ? -1 : 1;
    Promise.all(run.map((a) => a.finished)).then(
      () => {
        if (seq === token) finish(close);
      },
      () => {},
    );
  }
  const cancel = (e) => {
    e.preventDefault();
    if (direction !== -1) onDismiss();
  };
  let outside = false;
  const beyond = (e) => {
    const b = panel.getBoundingClientRect();
    return (
      e.target === panel &&
      (e.clientX < b.left ||
        e.clientX > b.right ||
        e.clientY < b.top ||
        e.clientY > b.bottom)
    );
  };
  const down = (e) => {
    outside = beyond(e);
  };
  const click = (e) => {
    if (outside && beyond(e)) cancel(e);
    outside = false;
  };
  panel.addEventListener("cancel", cancel);
  panel.addEventListener("pointerdown", down);
  panel.addEventListener("click", click);
  webMotion.addEventListener("change", settle);
  window.addEventListener("resize", settle);
  return {
    show(el) {
      source = el;
      if (!panel.open) {
        panel.showModal();
        body.scrollTop = 0;
      }
      motion(false);
    },
    hide() {
      if (panel.open && direction !== -1) motion(true);
    },
    destroy() {
      finish(true);
      panel.removeEventListener("cancel", cancel);
      panel.removeEventListener("pointerdown", down);
      panel.removeEventListener("click", click);
      webMotion.removeEventListener("change", settle);
      window.removeEventListener("resize", settle);
    },
  };
}
