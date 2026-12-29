// Switch between the app's two existing palettes. The host owns theme state.
export function themeMotion(
  apply,
  {
    duration = 460,
    read = () => document.documentElement.classList.contains("dark"),
  } = {},
) {
  const root = document.documentElement;
  const quiet = matchMedia(
    "(prefers-reduced-motion: reduce), (forced-colors: active)",
  );
  let target = !!read(),
    job = null,
    timer = 0,
    seq = 0,
    disposed = false,
    glyph = null;
  // During a root snapshot some WebViews dispatch touches to <html>.
  // Only recover a deliberate second press entirely inside the original control.
  let finger = null;
  const inside = (e) =>
    area &&
    e.target === root &&
    e.isPrimary &&
    e.button === 0 &&
    e.clientX >= area.left &&
    e.clientX <= area.right &&
    e.clientY >= area.top &&
    e.clientY <= area.bottom;
  let area, button;
  function begin(e) {
    finger = inside(e) ? e.pointerId : null;
  }
  function end(e) {
    const match = finger === e.pointerId && inside(e);
    finger = null;
    if (match) set(!target, button);
  }
  const clear = () => {
    clearTimeout(timer);
    document.removeEventListener("pointerdown", begin, true);
    document.removeEventListener("pointerup", end, true);
    finger = null;
    area = button = null;
    glyph?.removeAttribute("data-tma-theme-icon");
    glyph = null;
    delete root.dataset.tmaThemeMotion;
    for (const name of ["x", "y", "size", "left", "top", "time"])
      root.style.removeProperty("--tma-" + name);
  };
  const stop = () => {
    ++seq;
    job?.skipTransition();
    job = null;
    clear();
  };
  const settle = () => {
    stop();
    if (!!read() !== target) apply(target);
  };
  const set = (dark, source) => {
    if (disposed) return Promise.resolve();
    dark = !!dark;
    if (dark === target && (job || !!read() === target))
      return job?.finished || Promise.resolve();
    // If the user taps again mid-wave, run the same mask backwards.
    // Keep the two captured palettes intact until the last frame.
    if (job && source && !quiet.matches && !document.hidden) {
      const animations = document.getAnimations();
      const wave = animations.find((a) => a.animationName === "tma-iris");
      if (wave?.playState === "running") {
        target = dark;
        for (const anim of animations) {
          if (anim === wave || anim.animationName?.startsWith("tma-glyph-"))
            anim.reverse();
        }
        return job.finished;
      }
    }
    const interrupted = !!job;
    stop();
    const id = seq;
    target = dark;
    if (
      quiet.matches ||
      document.hidden ||
      !Number.isFinite(duration) ||
      duration <= 0
    ) {
      apply(dark);
      return Promise.resolve();
    }
    area = source?.getBoundingClientRect?.();
    const origin = area
      ? { x: area.left + area.width / 2, y: area.top + area.height / 2 }
      : source;
    const valid =
      Number.isFinite(origin?.x) &&
      Number.isFinite(origin?.y) &&
      (!area || (area.width > 0 && area.height > 0));
    const canReveal =
      valid &&
      !interrupted &&
      // Scrolled root snapshots can leave a horizontal seam in WebKit.
      // Scrolling within the shell is safe and keeps the full reveal.
      window.scrollY === 0 &&
      window.scrollX === 0 &&
      typeof document.startViewTransition === "function" &&
      CSS.supports(
        "mask-image",
        "radial-gradient(closest-side, black, transparent)",
      ) &&
      !document.querySelector(
        '[data-tma-quality="3"],[data-tma-quality="4"]',
      ) &&
      !document.querySelector("dialog[open]");
    if (!canReveal) {
      root.dataset.tmaThemeMotion = "fade";
      getComputedStyle(root).colorScheme;
      apply(dark);
      source
        ?.querySelector?.("svg")
        ?.animate?.(
          [{ transform: "rotate(-28deg) scale(.8)" }, { transform: "none" }],
          { duration: 230, easing: "ease-out" },
        );
      timer = setTimeout(clear, 240);
      return Promise.resolve();
    }
    const w = innerWidth,
      h = innerHeight;
    const x = Math.min(w, Math.max(0, origin.x)),
      y = Math.min(h, Math.max(0, origin.y));
    const r =
      Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / 0.89) + 2;
    for (const [name, value] of Object.entries({
      x,
      y,
      left: x - r,
      top: y - r,
      size: 2 * r,
    }))
      root.style.setProperty("--tma-" + name, value + "px");
    root.style.setProperty(
      "--tma-time",
      Math.min(800, Math.max(200, duration)) + "ms",
    );
    glyph = source?.querySelector?.("svg") || null;
    glyph?.setAttribute("data-tma-theme-icon", "");
    root.dataset.tmaThemeMotion = "iris";
    let applied = false;
    const update = () => {
      if (id !== seq || disposed || applied) return;
      applied = true;
      apply(dark);
    };
    try {
      job = document.startViewTransition(update);
      if (area) {
        button = source;
        document.addEventListener("pointerdown", begin, true);
        document.addEventListener("pointerup", end, true);
      }
    } catch {
      clear();
      update();
      return Promise.resolve();
    }
    job.ready.catch(() => {});
    return job.finished.finally(() => {
      if (id !== seq) return;
      job = null;
      clear();
      if (!applied || !!read() !== target) apply(target);
    });
  };
  const reduce = () => {
    if (quiet.matches) settle();
  };
  const hide = () => {
    if (document.hidden) settle();
  };
  quiet.addEventListener?.("change", reduce);
  document.addEventListener("visibilitychange", hide);
  return {
    set,
    toggle: (source) => set(!target, source),
    destroy() {
      disposed = true;
      stop();
      quiet.removeEventListener?.("change", reduce);
      document.removeEventListener("visibilitychange", hide);
    },
  };
}
