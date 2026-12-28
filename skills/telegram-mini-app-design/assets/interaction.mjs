// Optional, framework-independent helpers. Attach only to elements you own.
const motions = new WeakMap();
export const reduced = () =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export function settle(node, frames, options = {}) {
  if (!node) return;
  motions.get(node)?.cancel();
  if (reduced() || !node.animate) return;
  const animation = node.animate(frames, {
    duration: 260,
    easing: "cubic-bezier(.18,.8,.2,1)",
    ...options,
  });
  motions.set(node, animation);
  const clear = () => {
    if (motions.get(node) === animation) motions.delete(node);
  };
  animation.finished.then(clear, clear);
  return animation;
}

// Read before committing a layout change. Call the returned function after layout.
export function captureLayout(root, selector = "[data-motion-key]") {
  const first = new Map();
  if (!root || reduced()) return () => {};
  for (const el of root.querySelectorAll(selector)) {
    const box = el.getBoundingClientRect();
    if (box.width && box.height) first.set(el.dataset.motionKey, box);
  }
  const oldScroll = root.scrollTop;
  return () => {
    const targets = [...root.querySelectorAll(selector)];
    targets.forEach((el) => motions.get(el)?.cancel());
    const pairs = targets.map((el) => [el, el.getBoundingClientRect()]);
    for (const [el, after] of pairs) {
      const before = first.get(el.dataset.motionKey);
      if (!before || !after.width || !after.height) continue;
      const x = before.left - after.left,
        y = before.top - after.top + oldScroll - root.scrollTop;
      if (Math.abs(x) + Math.abs(y) > 1) {
        settle(el, [
          { translate: x + "px " + y + "px" },
          { translate: "0px 0px" },
        ]);
      }
    }
  };
}

// A simple origin for menus. Apply to a wrapper, so content and canvas can stay crisp.
export function revealFrom(trigger, panel) {
  if (!trigger || !panel || reduced()) return;
  const a = trigger.getBoundingClientRect(),
    b = panel.getBoundingClientRect();
  const x = Math.max(0, Math.min(b.width, a.left + a.width / 2 - b.left));
  const y = Math.max(0, Math.min(b.height, a.top + a.height / 2 - b.top));
  const origin = x + "px " + y + "px";
  return settle(
    panel,
    [
      { transformOrigin: origin, transform: "scale(.93)", opacity: 0.25 },
      { transformOrigin: origin, transform: "scale(1)", opacity: 1 },
    ],
    { duration: 210 },
  );
}

// Drag the header with a pointer. A downward touch on the body can take over
// only if native scrolling is already at the top. An upward gesture stays native.
export function attachSheetDrag(handle, sheet, dismiss) {
  const controller = new AbortController();
  const bind = (el, type, fn, passive = true, capture = false) =>
    el.addEventListener(type, fn, {
      signal: controller.signal,
      passive,
      capture,
    });
  const original = handle.style.touchAction;
  handle.style.touchAction = "none";
  let tracking = null,
    snap,
    blockClick = false;
  function start(id, x, y, body) {
    if (tracking || sheet.dataset.leaving) return;
    const dy =
      parseFloat(getComputedStyle(sheet).translate?.split(" ")[1]) || 0;
    snap?.cancel();
    blockClick = false;
    tracking = {
      id,
      body,
      x,
      y,
      dy,
      last: performance.now(),
      lastY: y,
      speed: 0,
      height: sheet.offsetHeight,
      distance: 0,
    };
  }
  function move(x, y, e) {
    const t = tracking;
    if (!t) return;
    const dx = Math.abs(x - t.x),
      dy = y - t.y;
    if (!t.moved) {
      if (Math.max(dx, Math.abs(dy)) < 6) return;
      if (dx > Math.abs(dy) || dy < 0) {
        tracking = null;
        return;
      }
      t.moved = true;
    }
    if (e?.cancelable) e.preventDefault();
    const now = performance.now();
    const speed = (y - t.lastY) / Math.max(8, now - t.last);
    t.speed = 0.75 * speed + 0.25 * t.speed;
    t.last = now;
    t.lastY = y;
    t.distance = Math.max(0, dy + t.dy);
    sheet.style.translate = "0 " + t.distance + "px";
  }
  function finish(y, cancelled) {
    const t = tracking;
    tracking = null;
    if (!t?.moved) return;
    blockClick = true;
    const travel = y - t.y,
      releaseSpeed =
        performance.now() - t.last < 85 ? (y < t.lastY - 3 ? -1 : t.speed) : 0;
    const far = travel >= Math.min(104, Math.max(52, t.height * 0.23));
    if (
      !cancelled &&
      releaseSpeed > -0.3 &&
      (far || (travel >= 36 && releaseSpeed > 0.56)) &&
      dismiss() !== false
    )
      return;
    sheet.style.translate = "";
    if (t.distance && sheet.animate && !reduced())
      snap = sheet.animate(
        [{ translate: "0 " + t.distance + "px" }, { translate: "0 0" }],
        { duration: 190, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
  }
  bind(handle, "pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || tracking) return;
    start(e.pointerId, e.clientX, e.clientY, false);
    if (tracking)
      (e.target.closest("button") || handle).setPointerCapture(e.pointerId);
  });
  bind(handle, "pointermove", (e) => {
    if (tracking && !tracking.body && tracking.id === e.pointerId)
      move(e.clientX, e.clientY);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    bind(handle, name, (e) => {
      if (tracking && !tracking.body && tracking.id === e.pointerId)
        finish(e.clientY, name !== "pointerup");
    });
  bind(sheet, "touchstart", (e) => {
    if (e.touches.length > 1) {
      finish(0, true);
      return;
    }
    if (
      handle.contains(e.target) ||
      sheet.scrollTop > 0 ||
      e.target.closest(
        "input,textarea,[contenteditable=true],[data-copy],select",
      )
    )
      return;
    const a = e.touches[0];
    start(a.identifier, a.clientX, a.clientY, true);
  });
  bind(
    sheet,
    "touchmove",
    (e) => {
      if (!tracking?.body || e.touches.length !== 1) return;
      if (!e.cancelable || sheet.scrollTop > 0) {
        finish(0, true);
        return;
      }
      move(e.touches[0].clientX, e.touches[0].clientY, e);
    },
    false,
  );
  for (const name of ["touchend", "touchcancel"])
    bind(sheet, name, (e) => {
      if (!tracking?.body) return;
      const a = Array.from(e.changedTouches).find(
        (a) => a.identifier === tracking.id,
      );
      if (a) finish(a.clientY, name === "touchcancel");
    });
  bind(
    sheet,
    "pointerdown",
    () => {
      blockClick = false;
    },
    true,
    true,
  );
  bind(
    sheet,
    "click",
    (e) => {
      if (blockClick && e.detail !== 0) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
      blockClick = false;
    },
    false,
    true,
  );
  return () => {
    controller.abort();
    snap?.cancel();
    sheet.style.translate = "";
    handle.style.touchAction = original;
  };
}

// One quiet, nonmusical contact sound. Invoke only from a user gesture after opt-in.
let audio,
  last = -Infinity;
export function contactSound(enabled) {
  if (!enabled || document.hidden || performance.now() - last < 120) return;
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context) return;
  try {
    audio ??= new Context();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const now = audio.currentTime;
    const noise = audio.createBuffer(
      1,
      Math.ceil(audio.sampleRate * 0.034),
      audio.sampleRate,
    );
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; ++i) {
      const t = i / audio.sampleRate;
      samples[i] =
        (Math.random() * 2 - 1) *
        Math.min(1, t * 1200) *
        Math.exp(-t * 210) *
        0.075;
    }
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2300;
    source.buffer = noise;
    source.connect(filter).connect(audio.destination);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
    };
    source.start(now);
    last = performance.now();
  } catch {
    /* Optional audio must never interrupt the interaction. */
  }
}

// Bind to one ordinary button with a decorative .tma-face child. Never take pointer
// capture from scroll, drag or click handlers. Remove global listeners on release.
export function attachPress(button) {
  let live,
    frame = 0;
  function end() {
    live?.abort();
    cancelAnimationFrame(frame);
    frame = 0;
    button.removeAttribute("data-tma-press");
    button.style.removeProperty("--press-x");
    button.style.removeProperty("--press-y");
  }
  function start(e) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      reduced() ||
      button.matches(":disabled,[aria-disabled=true]") ||
      button.closest('[data-tma-quality="4"]')
    )
      return;
    end();
    live = new AbortController();
    const box = button.getBoundingClientRect();
    const listen = (target, type, fn) =>
      target.addEventListener(type, fn, { passive: true, signal: live.signal });
    let x, y;
    function draw() {
      frame = 0;
      button.style.setProperty("--press-x", x + "px");
      button.style.setProperty("--press-y", y + "px");
    }
    function follow(move) {
      if (e.pointerId !== move.pointerId) return;
      x = move.clientX - box.left;
      y = move.clientY - box.top;
      if (x < 0 || y < 0 || x > box.width || y > box.height) {
        end();
        return;
      }
      if (!frame) frame = requestAnimationFrame(draw);
    }
    button.dataset.tmaPress = "";
    follow(e);
    listen(window, "pointermove", follow);
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
      listen(window, name, (event) => {
        if (event.pointerId === e.pointerId) end();
      });
    listen(window, "blur", end);
    listen(document, "visibilitychange", end);
  }
  button.addEventListener("pointerdown", start, { passive: true });
  return () => {
    end();
    button.removeEventListener("pointerdown", start);
  };
}

// Save per view AND query. Call restore after the rows mount and before focus.
export function scrollPositions() {
  const offsets = new Map();
  return {
    save(key, panel) {
      offsets.set(key, panel.scrollTop);
    },
    restore(key, panel) {
      panel.scrollTop = offsets.get(key) ?? 0;
    },
    clear() {
      offsets.clear();
    },
  };
}

// Use after a committed, user-initiated choice. Keep the bridge optional outside Telegram.
export function selectionFeedback(previous, next, bridge, enabled) {
  if (enabled && !Object.is(previous, next)) bridge?.selectionChanged?.();
}
