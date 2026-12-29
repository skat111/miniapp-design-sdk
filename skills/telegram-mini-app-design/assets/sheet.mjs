// The browser owns touch scrolling and momentum. Pointer tracking is only
// needed for dragging with a mouse. Use one controller per mounted sheet.
export function bindSheet(
  root,
  { onChange, canDismiss, labels = {}, holdSwipes } = {},
) {
  const track = root.querySelector("[data-sheet-track]");
  const card = track?.querySelector("[data-sheet-card]");
  const body = card?.querySelector("[data-sheet-body]");
  const grip = card?.querySelector("button[data-sheet-grip]");
  const modal = root.tagName === "DIALOG";
  if (!grip || !body)
    throw new Error("Provide a sheet track, card, grip button and body.");
  // Explicit markers replace the default midpoint. Keep the two endpoints.
  const stops = [...track.querySelectorAll(":scope > [data-sheet-stop]")];
  const generated = !stops.length;
  if (generated) {
    const stop = document.createElement("i");
    stop.dataset.sheetStop = "mid";
    stop.setAttribute("aria-hidden", "true");
    track.prepend(stop);
    stops.push(stop);
  }
  const life = new AbortController();
  const listen = (node, type, fn, options) =>
    node.addEventListener(type, fn, { ...options, signal: life.signal });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const names = [
    modal ? "closed" : "low",
    ...stops.map((el) => el.dataset.sheetStop),
    "full",
  ];
  if (names.some((x) => !x) || new Set(names).size !== names.length)
    throw new Error("Give each sheet stop a unique name.");
  const last = names.length - 1;
  const originalLabel = grip.getAttribute("aria-label");
  let points = names.map(() => 0),
    index = 0,
    target = null,
    frame = 0,
    timer = 0,
    drag,
    releaseSwipes,
    opener,
    touchOrigin = null,
    flick,
    dead = false,
    tapped = false,
    wheelAt = -Infinity;
  const visible = () => !dead && (!modal || root.open);
  const quiet = () =>
    reduced.matches ||
    document.hidden ||
    !!root.closest('[data-tma-quality="4"]');
  const bound = (value) => Math.max(0, Math.min(points[last], value));
  const nearest = (y) =>
    points.reduce(
      (a, pos, b) => (Math.abs(points[a] - y) <= Math.abs(pos - y) ? a : b),
      0,
    );
  const release = () => {
    touchOrigin = null;
    flick = null;
    releaseSwipes?.();
    releaseSwipes = null;
  };
  function measure() {
    points = [
      0,
      ...stops.map((stop) => stop.offsetTop),
      Math.max(0, track.scrollHeight - track.clientHeight),
    ];
  }
  function paint() {
    frame = 0;
    if (!visible()) return;
    if (drag?.moving) track.scrollTop = drag.next;
    const max = points[last],
      y = bound(track.scrollTop);
    const full = max > 0 && max - y <= 1;
    root.style.setProperty(
      "--sheet-open",
      String(full ? 1 : max ? Math.round((y / max) * 10000) / 10000 : 0),
    );
    root.style.setProperty("--_hidden", (full ? 0 : max - y) + "px");
    if (root.hasAttribute("data-sheet-full") !== full) {
      root.toggleAttribute("data-sheet-full", full);
      if (!full) body.scrollTop = 0;
    }
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function cancelFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function label() {
    grip.setAttribute(
      "aria-label",
      modal
        ? labels.close || "Закрыть"
        : index === last
          ? labels.collapse || "Свернуть"
          : labels.expand || "Развернуть",
    );
  }
  function commit(i) {
    clearTimeout(timer);
    cancelFrame();
    // A close can interrupt opening before the first snap has settled.
    const changed = i !== index || (modal && i === 0 && opener !== null);
    index = i;
    target = null;
    root.removeAttribute("data-sheet-drag");
    label();
    if (modal && !i) {
      release();
      if (root.open) root.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = null;
      root.style.setProperty("--sheet-open", "0");
      root.removeAttribute("data-sheet-full");
    } else paint();
    if (changed) onChange?.(names[i]);
  }
  function accept(i) {
    if (!i && modal && canDismiss?.() === false) return false;
    return true;
  }
  function settled() {
    if (!visible() || drag?.moving || touchOrigin !== null || !points[last])
      return;
    const y = bound(track.scrollTop),
      i = nearest(y);
    // Ignore a scrollend belonging to the command that was just interrupted.
    if (target !== null && Math.abs(points[target] - y) > 1) return;
    if (target === null && !accept(i)) return go(index || 1);
    if (Math.abs(points[i] - y) > 1) return go(i);
    commit(i);
  }
  function afterScroll() {
    request();
    clearTimeout(timer);
    if (!drag?.moving && touchOrigin === null)
      timer = setTimeout(() => {
        if (!visible()) return;
        if (target !== null && Math.abs(track.scrollTop - points[target]) > 1)
          target = null;
        settled();
      }, 150);
  }
  function go(i, instant = false) {
    if (!visible() || i < 0 || i > last || !points[last]) return;
    if (i !== last && body.scrollTop) body.scrollTop = 0;
    target = i;
    const y = points[i];
    const direct = instant || quiet() || Math.abs(track.scrollTop - y) < 1;
    track.scrollTo({ top: y, behavior: direct ? "instant" : "smooth" });
    if (direct) commit(i);
    else afterScroll();
  }
  function abandon() {
    const d = drag;
    drag = null;
    if (d && track.hasPointerCapture(d.id)) track.releasePointerCapture(d.id);
    return d;
  }
  function to(name) {
    const i = names.indexOf(name);
    if (!visible() || i < 0 || !accept(i)) return;
    abandon();
    go(i);
  }
  function open(name = names[1], trigger = document.activeElement) {
    if (dead || !modal || root.open || names.indexOf(name) < 1) return;
    opener = trigger;
    root.showModal();
    grip.focus({ preventScroll: true });
    body.scrollTop = 0;
    measure();
    track.scrollTop = 0;
    paint();
    go(names.indexOf(name));
  }
  function back() {
    if (!visible()) return false;
    const i = target ?? index;
    if (!modal && !i) return false;
    to(names[modal ? 0 : i - 1]);
    return true;
  }
  function resize() {
    if (!visible()) return;
    const old = points;
    measure();
    if (!points[last] || points.every((p, i) => p === old[i])) return;
    abandon();
    go(target ?? index, true);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(track);
  listen(window, "resize", resize);
  listen(track, "scroll", afterScroll, { passive: true });
  listen(track, "scrollend", settled);
  listen(grip, "click", () => {
    const i = target ?? index;
    to(names[modal || i === last ? 0 : i + 1]);
  });
  listen(grip, "keydown", (e) => {
    const i = target ?? index;
    const next = {
      ArrowUp: Math.min(i + 1, last),
      ArrowDown: Math.max(i - 1, 0),
      Home: 0,
      End: last,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    to(names[next]);
  });
  listen(body, "focusin", (e) => {
    if (index === last || !visible()) return;
    const rect = e.target.getBoundingClientRect();
    if (
      e.target.matches("input,textarea,select,[contenteditable=true]") ||
      rect.bottom > track.getBoundingClientRect().bottom - 12
    )
      go(last, true);
  });
  if (modal) {
    listen(root, "cancel", (e) => {
      e.preventDefault();
      back();
    });
    listen(root, "click", (e) => {
      if (e.target === track || e.target === root) back();
    });
    listen(root, "close", () => {
      if (!root.open && (index || target)) commit(0);
    });
  }

  function cancelDrag() {
    const d = abandon();
    if (d?.moving) go(d.origin);
  }
  listen(track, "pointerdown", (e) => {
    if (!e.isPrimary) return cancelDrag();
    tapped = false;
    if (e.button || !card.contains(e.target)) return;
    const origin = target ?? index;
    if (e.pointerType !== "mouse") {
      target = null;
      return;
    }
    if (
      e.target.closest(
        "input,textarea,select,a,button:not([data-sheet-grip]),[contenteditable],[data-copy],[data-no-sheet-drag]",
      ) ||
      (body.contains(e.target) && body.scrollTop > 0)
    )
      return;
    e.preventDefault();
    drag = {
      id: e.pointerId,
      origin,
      y: e.clientY,
      last: e.clientY,
      time: e.timeStamp,
      start: track.scrollTop,
      speed: 0,
    };
  });
  listen(window, "pointermove", (e) => {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    const dy = d.y - e.clientY;
    if (!d.moving) {
      if (Math.abs(dy) < 5) return;
      if (dy > 0 && body.contains(e.target) && d.start >= points[last] - 1)
        return;
      d.moving = true;
      tapped = true;
      target = null;
      clearTimeout(timer);
      track.setPointerCapture(d.id);
      root.setAttribute("data-sheet-drag", "");
    }
    d.speed = (d.last - e.clientY) / Math.max(8, e.timeStamp - d.time);
    d.last = e.clientY;
    d.time = e.timeStamp;
    d.next = bound(d.start + dy);
    request();
  });
  listen(window, "pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const d = abandon();
    if (!d.moving) return;
    cancelFrame();
    const y = bound(d.start + d.y - e.clientY);
    track.scrollTop = y;
    const speed = e.timeStamp - d.time < 85 ? d.speed : 0;
    const i = nearest(y + Math.max(-2, Math.min(2, speed)) * 135);
    go(accept(i) ? i : d.origin);
  });
  for (const type of ["pointercancel", "lostpointercapture"])
    listen(window, type, (e) => {
      if (drag?.id === e.pointerId) cancelDrag();
    });
  listen(
    track,
    "click",
    (e) => {
      if (tapped && e.detail) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      tapped = false;
    },
    { capture: true },
  );
  listen(
    track,
    "wheel",
    (e) => {
      if (
        e.ctrlKey ||
        !e.cancelable ||
        Math.abs(e.deltaY) < 34 ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
      )
        return;
      const up = e.deltaY > 0;
      if (
        body.contains(e.target) &&
        track.scrollTop >= points[last] - 1 &&
        (up || body.scrollTop > 0)
      )
        return;
      e.preventDefault();
      if (e.timeStamp - wheelAt < 320) return;
      wheelAt = e.timeStamp;
      const i = target ?? index;
      to(names[Math.max(0, Math.min(last, i + (up ? 1 : -1)))]);
    },
    { passive: false },
  );
  // A paused finger is still dragging. Do not start a timer-based snap or
  // dismiss a dialog until it actually leaves the screen.
  listen(
    card,
    "touchstart",
    (e) => {
      clearTimeout(timer);
      touchOrigin ??= index || (modal ? 1 : 0);
      flick =
        e.touches.length === 1 &&
        (!body.contains(e.target) || body.scrollTop <= 0)
          ? {
              start: e.touches[0].clientY,
              last: e.touches[0].clientY,
              at: e.timeStamp,
              speed: 0,
            }
          : null;
      releaseSwipes ??= holdSwipes?.();
    },
    { passive: true },
  );
  // Some engines choose the closest snap even after a fast short throw.
  // Keep a passive velocity sample. Never move or cancel a touch scroll here.
  listen(
    card,
    "touchmove",
    (e) => {
      if (!flick || e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      flick.speed = (flick.last - y) / Math.max(8, e.timeStamp - flick.at);
      flick.last = y;
      flick.at = e.timeStamp;
    },
    { passive: true },
  );
  for (const type of ["touchend", "touchcancel"])
    listen(
      card,
      type,
      (e) => {
        if (e.touches.length || touchOrigin === null) return;
        const previous = touchOrigin;
        const speed =
          flick &&
          e.timeStamp - flick.at < 85 &&
          (flick.start - flick.last) * Math.sign(flick.speed) >= 48
            ? flick.speed
            : 0;
        release();
        if (e.type === "touchcancel") go(previous, true);
        else if (
          Math.abs(speed) > 0.65 &&
          previous + Math.sign(speed) >= 0 &&
          previous + Math.sign(speed) <= last &&
          (track.scrollTop - points[previous]) * Math.sign(speed) > 16 &&
          nearest(track.scrollTop) === previous
        ) {
          const next = previous + Math.sign(speed);
          go(accept(next) ? next : previous);
        } else afterScroll();
      },
      { passive: true },
    );
  function interrupt() {
    release();
    abandon();
    if (visible()) go(target ?? index, true);
  }
  listen(window, "blur", interrupt);
  listen(document, "visibilitychange", interrupt);
  listen(reduced, "change", interrupt);
  label();
  if (visible()) resize();
  return {
    open,
    to,
    back,
    close: () => to(names[0]),
    get state() {
      return names[index];
    },
    refresh: resize,
    destroy() {
      if (dead) return;
      dead = true;
      life.abort();
      observer.disconnect();
      abandon();
      cancelFrame();
      clearTimeout(timer);
      release();
      if (modal && root.open) root.close();
      if (generated) stops[0].remove();
      root.removeAttribute("data-sheet-drag");
      root.removeAttribute("data-sheet-full");
      root.style.removeProperty("--sheet-open");
      root.style.removeProperty("--_hidden");
      if (originalLabel === null) grip.removeAttribute("aria-label");
      else grip.setAttribute("aria-label", originalLabel);
    },
  };
}
