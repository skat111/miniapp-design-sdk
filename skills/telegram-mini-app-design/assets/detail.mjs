// A row and its destination share one moving outline. No screenshots, clones,
// per-row listeners or layout reads during playback.
const clamp = (x) => Math.min(1, Math.max(0, x));
const px = (value) => Math.round(value * 100) / 100 + "px";
function portion(t, start, end) {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
}

function intersection(a, b) {
  if (!a || !b) return null;
  const left = Math.max(a.left, b.left),
    top = Math.max(a.top, b.top);
  const right = Math.min(a.right, b.right),
    bottom = Math.min(a.bottom, b.bottom);
  if (right - left < 2 || bottom - top < 2) return null;
  return { left, top, right, bottom };
}

// A heading can be much wider than its glyphs. Match the ink on one line,
// and use the surface alone for wrapped or clipped labels.
function anchor(node) {
  if (!node?.isConnected) return null;
  const box = node.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  if (!node.textContent.trim() || node.querySelector("svg,img"))
    return { box, ink: box };
  const range = document.createRange();
  range.selectNodeContents(node);
  const ink = range.getBoundingClientRect();
  if (
    !ink.width ||
    !ink.height ||
    ink.width > box.width + 2 ||
    [...range.getClientRects()].some(
      (r) => r.height && r.height < ink.height * 0.68,
    )
  )
    return null;
  return { box, ink };
}

export function bindDetail(panel, { onBack, under } = {}) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const flat = matchMedia(
    "(prefers-reduced-transparency: reduce), (forced-colors: active)",
  );
  const life = new AbortController();
  const options = { signal: life.signal };
  let active,
    scene,
    players = [],
    start = 1,
    end = 1,
    dragging = false,
    dead = false;
  function quiet() {
    return (
      reduced.matches ||
      document.hidden ||
      !panel.animate ||
      !!panel.closest('[data-tma-quality="4"]')
    );
  }
  function measure() {
    const { row, from, to, valid } = active;
    const box = panel.getBoundingClientRect();
    const source =
      row?.isConnected &&
      (!valid || valid(row)) &&
      intersection(box, row.getBoundingClientRect());
    if (
      !source ||
      panel.closest('[data-tma-quality="3"]') ||
      !CSS.supports("clip-path", "inset(0px round 8px)")
    ) {
      return { fade: true, tracks: [[panel, (t) => ({ opacity: t })]] };
    }
    const top = source.top - box.top,
      left = source.left - box.left;
    const bottom = box.bottom - source.bottom,
      right = box.right - source.right;
    const r = Math.min(19, (source.bottom - source.top) / 2);
    const tracks = [
      [
        panel,
        (t) => {
          // Width gets a small head start. The corners soften, then disappear.
          const y = 1 - t,
            x = y * (1 - 0.52 * t);
          const radius = r * y + 78 * t * y;
          return {
            clipPath:
              "inset(" +
              [top * y, right * x, bottom * y, left * x].map(px).join(" ") +
              " round " +
              px(radius) +
              ")",
          };
        },
      ],
    ];
    if (under && !under.contains(panel) && !flat.matches)
      tracks.push([under, (t) => ({ opacity: 1 - portion(t, 0.1, 0.95) })]);
    const a = anchor(from),
      b = anchor(to);
    let follow = 0;
    if (
      a &&
      b &&
      row.contains(from) &&
      panel.contains(to) &&
      intersection(source, a.ink) &&
      intersection(box, b.ink)
    ) {
      const scale = Math.min(
        a.ink.width / b.ink.width,
        a.ink.height / b.ink.height,
      );
      const dx =
        a.ink.left +
        a.ink.width / 2 -
        b.box.left -
        (b.ink.left + b.ink.width / 2 - b.box.left) * scale;
      const dy =
        a.ink.top +
        a.ink.height / 2 -
        b.box.top -
        (b.ink.top + b.ink.height / 2 - b.box.top) * scale;
      // Lower rows travel past the final text position. Keep the text below
      // the moving bottom edge instead of fading it through the cover.
      follow = Math.max(0, dy + b.box.height * (scale - 1));
      tracks.push(
        [from, () => ({ opacity: 0 })],
        [
          to,
          (t) => ({
            transformOrigin: "0 0",
            transform:
              "translate(" +
              px(dx * (1 - t)) +
              "," +
              px(dy * (1 - t)) +
              ") scale(" +
              (scale + (1 - scale) * t) +
              ")",
          }),
        ],
      );
    }
    let blur = !flat.matches && !panel.closest('[data-tma-quality="2"]');
    for (const el of panel.querySelectorAll(
      "[data-detail-reveal],[data-detail-fade]",
    )) {
      if (el.contains(to)) continue;
      const rect = el.getBoundingClientRect();
      const below = follow && rect.top >= b.box.bottom - 1;
      const chrome = el.dataset.detailFade === "chrome";
      const soft =
        blur &&
        el.hasAttribute("data-detail-reveal") &&
        rect.width * rect.height <=
          Math.min(110000, box.width * box.height * 0.52);
      if (soft) blur = false;
      tracks.push([
        el,
        (t) => {
          const opacity = chrome ? portion(t, 0.9, 1) : portion(t, 0.31, 0.97);
          const frame = { opacity };
          if (soft) frame.filter = "blur(" + px(4 * (1 - opacity)) + ")";
          if (below)
            frame.transform = "translateY(" + px(follow * (1 - t)) + ")";
          return frame;
        },
      ]);
    }
    return { tracks };
  }

  function progress() {
    const t = players[0]?.effect.getComputedTiming().progress ?? 0;
    return start + (end - start) * t;
  }
  function stop() {
    if (players.length) players[0].onfinish = null;
    for (const a of players) a.cancel();
    players = [];
  }
  function finish(close) {
    if (!active) return;
    stop();
    dragging = false;
    scene = null;
    panel.removeAttribute("data-detail-moving");
    if (close) {
      const row = active.row;
      const scrollTop = panel.scrollTop;
      panel.hidden = true;
      active = null;
      onBack?.(row, scrollTop);
    }
  }
  // Sample only the geometry, not the clock. The browser handles timing, even
  // on high-refresh screens. Restart from the current pose on interruption.
  function render(a, b, scrub = false) {
    stop();
    start = a;
    end = b;
    dragging = scrub;
    const duration = scrub
      ? 1000
      : (scene.fade ? 145 : b ? 380 : 310) * Math.sqrt(Math.abs(b - a));
    panel.setAttribute("data-detail-moving", "");
    for (const [node, frame] of scene.tracks) {
      const frames = Array.from({ length: 11 }, (_, i) =>
        frame(a + ((b - a) * i) / 10),
      );
      const animation = node.animate(frames, {
        duration,
        fill: "both",
        easing: scrub
          ? "linear"
          : b
            ? "cubic-bezier(.22,.74,.19,1)"
            : "cubic-bezier(.32,.08,.20,1)",
      });
      players.push(animation);
      if (scrub) animation.pause();
    }
    if (!scrub) {
      const first = players[0];
      first.onfinish = () => {
        if (first === players[0]) finish(!b);
      };
    }
  }
  function settle(commit) {
    if (!active || dead) return;
    const goal = commit ? 0 : 1;
    if (quiet()) return finish(commit);
    if (!dragging && end === goal && (players.length || !commit)) return;
    const p = players.length ? progress() : 1;
    if (Math.abs(goal - p) < 0.001) return finish(commit);
    scene ??= measure();
    render(p, goal);
  }
  function seek(t) {
    if (!active || dead || quiet()) return;
    if (!dragging) {
      scene ??= measure();
      render(0, 1, true);
    }
    for (const a of players) a.currentTime = clamp(t) * 1000;
  }
  function open(row, { from, to, scrollTop = 0, valid } = {}) {
    if (dead || active) return;
    active = { row, from, to, valid };
    panel.hidden = false;
    panel.scrollTop = scrollTop;
    active.top = panel.scrollTop;
    if (quiet()) return finish(false);
    scene = measure();
    render(0, 1);
  }

  function interrupt() {
    if (players.length) finish(!dragging && end === 0);
  }
  window.addEventListener("resize", interrupt, options);
  document.addEventListener("visibilitychange", interrupt, options);
  reduced.addEventListener?.("change", interrupt, options);
  panel.addEventListener(
    "scroll",
    () => {
      if (
        players.length &&
        !dragging &&
        end === 1 &&
        panel.scrollTop !== active.top
      )
        finish(false);
    },
    { ...options, passive: true },
  );
  return {
    open,
    close: () => settle(true),
    seek,
    settle,
    get progress() {
      return players.length ? progress() : active ? 1 : 0;
    },
    destroy() {
      dead = true;
      life.abort();
      stop();
      scene = active = null;
      panel.removeAttribute("data-detail-moving");
    },
  };
}
