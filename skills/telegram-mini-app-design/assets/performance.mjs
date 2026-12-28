// Optional, event-driven. One per app shell. The renderer owns the backing store.
export function quality(level = 0) {
  return Object.freeze({
    level,
    sampleEvery: level >= 1 ? 2 : 1,
    renderScale: level >= 2 ? 0.75 : 1,
    blurLayers: level >= 3 ? 2 : 4,
    secondary: level < 4,
  });
}

// Count repeated slow intervals, not a single GC pause. A stable recovery takes longer.
export function qualityMonitor({ budgetMs = 1000 / 60, initial = 0 } = {}) {
  if (
    !(budgetMs > 0 && Number.isFinite(budgetMs)) ||
    !Number.isInteger(initial) ||
    initial < 0 ||
    initial > 4
  )
    throw new RangeError("Invalid quality settings");
  let current = quality(initial),
    frames = 0,
    slow = 0,
    bad = 0,
    good = 0;
  return {
    get value() {
      return current;
    },
    reset() {
      frames = slow = bad = good = 0;
    },
    frame(dt) {
      if (!(dt > 0 && dt < 500)) return current;
      if (dt > budgetMs * 1.5) slow++;
      if (++frames === 24) {
        bad = slow >= 5 ? bad + 1 : 0;
        good = slow <= 1 ? good + 1 : 0;
        slow = frames = 0;
        const level =
          bad >= 2
            ? Math.min(4, current.level + 1)
            : good >= 5
              ? Math.max(0, current.level - 1)
              : current.level;
        if (level !== current.level) {
          bad = good = 0;
          current = quality(level);
        }
      }
      return current;
    },
  };
}

export function observePerformance(
  root,
  { onQuality = () => {}, ...options } = {},
) {
  const monitor = qualityMonitor(options),
    events = new AbortController();
  const original = root.getAttribute("data-tma-quality");
  let id = 0,
    previous = null,
    until = 0,
    applied;
  function apply(next) {
    if (next === applied) return;
    applied = next;
    root.dataset.tmaQuality = String(next.level);
    onQuality(next);
  }
  function tick(now) {
    id = 0;
    if (document.hidden || now > until) {
      previous = null;
      return;
    }
    if (previous !== null) apply(monitor.frame(now - previous));
    previous = now;
    if (!events.signal.aborted) id = requestAnimationFrame(tick);
  }
  function wake() {
    if (document.hidden || events.signal.aborted) return;
    if (performance.now() - until > 2000) monitor.reset();
    until = performance.now() + 520;
    if (!id) id = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(id);
    id = 0;
    previous = null;
    monitor.reset();
  }
  apply(monitor.value);
  for (const name of [
    "scroll",
    "pointerdown",
    "input",
    "keydown",
    "transitionstart",
  ])
    root.addEventListener(name, wake, {
      capture: true,
      passive: true,
      signal: events.signal,
    });
  document.addEventListener("visibilitychange", stop, {
    signal: events.signal,
  });
  return {
    wake,
    get value() {
      return applied;
    },
    destroy() {
      events.abort();
      stop();
      if (original === null) root.removeAttribute("data-tma-quality");
      else root.setAttribute("data-tma-quality", original);
    },
  };
}

// For an app-owned refraction canvas. Apply on resize or quality change,
// outside the hot drawing path. Keep CSS dimensions and layout independent.
export function setBackingSize(
  canvas,
  width,
  height,
  settings,
  dpr = devicePixelRatio,
) {
  const scale = dpr * settings.renderScale;
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  if (canvas.width === w && canvas.height === h) return false;
  canvas.width = w;
  canvas.height = h;
  return true;
}
