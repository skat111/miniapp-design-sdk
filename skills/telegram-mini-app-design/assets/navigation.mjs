// No observers or frame loops are needed while navigation is idle.
function quietNavigation(node) {
  return (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !!node.closest('[data-tma-quality="4"]')
  );
}
function navigationEvents(root) {
  const life = new AbortController();
  const listen = (element, type, fn, capture = false) =>
    element.addEventListener(type, fn, { signal: life.signal, capture });
  // Cancel the compatibility click after a drag, never a keyboard activation.
  let blocked = false;
  listen(
    root,
    "pointerdown",
    () => {
      blocked = false;
    },
    true,
  );
  listen(
    root,
    "click",
    (e) => {
      if (blocked && e.detail) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      blocked = false;
    },
    true,
  );
  return {
    listen,
    block() {
      blocked = true;
    },
    destroy() {
      life.abort();
    },
  };
}

// Keep one set of mounted panels. Native fields and application state survive a switch.
export function bindDock(nav, { onChange, onRepeat } = {}) {
  const tabs = [...nav.querySelectorAll(':scope > [role="tab"]')];
  const panels = tabs.map((t) =>
    nav.ownerDocument.getElementById(t.getAttribute("aria-controls")),
  );
  const lens = nav.querySelector(":scope > [data-dock-lens]");
  const disabled = (t) => !t || t.matches(":disabled,[aria-disabled=true]");
  if (
    !lens ||
    tabs.length < 2 ||
    panels.includes(null) ||
    new Set(panels).size !== tabs.length ||
    tabs.every(disabled)
  ) {
    throw new Error(
      "Provide a dock lens and at least two tabs with distinct panels.",
    );
  }
  const ev = navigationEvents(nav);
  const positions = new Map();
  let selected = tabs.findIndex(
    (t) => t.getAttribute("aria-selected") === "true" && !disabled(t),
  );
  if (selected < 0) selected = tabs.findIndex((t) => !disabled(t));
  let rtl = getComputedStyle(nav).direction === "rtl",
    finger,
    frame = 0,
    dead = false;
  const slot = (i) => (rtl ? tabs.length - 1 - i : i);
  nav.style.setProperty("--dock-count", String(tabs.length));
  nav.dataset.liveDock = "";
  function paint(x, stretch = 0, pressed = false) {
    lens.style.transform =
      "translateX(" +
      x * 100 +
      "%)" +
      (pressed
        ? " scale(" + (1.025 + stretch) + "," + (1.06 - stretch * 0.4) + ")"
        : "");
  }
  function show() {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === selected));
      tab.tabIndex = i === selected ? 0 : -1;
      panels[i].hidden = i !== selected;
    });
    paint(slot(selected));
  }
  function release() {
    const t = finger;
    finger = null;
    cancelAnimationFrame(frame);
    frame = 0;
    lens.removeAttribute("data-following");
    if (t?.button.hasPointerCapture?.(t.id))
      t.button.releasePointerCapture(t.id);
    if (t?.drag) ev.block();
    return t;
  }
  function cancel() {
    if (!finger) return;
    ev.block();
    release();
    paint(slot(selected));
  }
  function select(index) {
    if (dead || !Number.isInteger(index) || disabled(tabs[index])) return;
    if (finger) release();
    if (index === selected) {
      paint(slot(index));
      panels[index].scrollTo({
        top: 0,
        behavior: quietNavigation(nav) ? "instant" : "smooth",
      });
      onRepeat?.(index);
      return;
    }
    const prev = selected;
    const moveFocus =
      panels[prev].contains(document.activeElement) ||
      nav.contains(document.activeElement);
    positions.set(prev, panels[prev].scrollTop);
    selected = index;
    show();
    if (positions.has(index)) panels[index].scrollTop = positions.get(index);
    if (moveFocus) tabs[index].focus({ preventScroll: true });
    onChange?.(index, prev);
  }
  function begin(e) {
    if (!e.isPrimary) {
      cancel();
      return;
    }
    const button = e.target.closest('[role="tab"]');
    if (finger || e.button !== 0 || disabled(button) || !tabs.includes(button))
      return;
    const r = nav.getBoundingClientRect();
    const first = tabs[0].getBoundingClientRect();
    rtl = getComputedStyle(nav).direction === "rtl";
    if (!first.width) return;
    finger = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      last: e.clientX,
      time: e.timeStamp,
      left: first.left - slot(0) * first.width,
      width: first.width,
      box: r,
      button,
      quiet: quietNavigation(nav),
      plain: !!nav.closest('[data-tma-quality="3"]'),
    };
    button.setPointerCapture(e.pointerId);
    if (!finger.quiet && tabs[selected] === button)
      paint(slot(selected), 0, true);
  }
  function move(e) {
    const t = finger;
    if (!t || t.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - t.x),
      dy = Math.abs(e.clientY - t.y);
    if (!t.drag) {
      if (Math.max(dx, dy) < 6) return;
      if (dy > dx) {
        ev.block();
        cancel();
        return;
      }
      t.drag = true;
    }
    t.stretch = t.plain
      ? 0
      : Math.min(
          0.075,
          (Math.abs(e.clientX - t.last) / Math.max(8, e.timeStamp - t.time)) *
            0.038,
        );
    t.last = e.clientX;
    t.time = e.timeStamp;
    if (!frame && !t.quiet)
      frame = requestAnimationFrame(() => {
        frame = 0;
        lens.dataset.following = "";
        const x = Math.max(
          0,
          Math.min(tabs.length - 1, (t.last - t.left) / t.width - 0.5),
        );
        paint(x, t.stretch, true);
      });
  }
  function end(e) {
    if (!finger || finger.id !== e.pointerId) return;
    const t = release();
    const r = t.box;
    const inside =
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top - 12 &&
      e.clientY <= r.bottom + 12;
    const next = slot(
      Math.max(
        0,
        Math.min(tabs.length - 1, Math.floor((e.clientX - t.left) / t.width)),
      ),
    );
    if (!inside) {
      ev.block();
    }
    if (t.drag && inside && next !== selected && !disabled(tabs[next]))
      select(next);
    else paint(slot(selected));
  }
  ev.listen(nav, "pointerdown", begin);
  ev.listen(nav, "pointermove", move);
  ev.listen(nav, "pointerup", end);
  for (const name of ["pointercancel", "lostpointercapture"])
    ev.listen(nav, name, (e) => {
      if (finger?.id === e.pointerId) cancel();
    });
  ev.listen(window, "blur", cancel);
  ev.listen(window, "resize", cancel);
  ev.listen(document, "visibilitychange", cancel);
  ev.listen(nav, "click", (e) => {
    const i = tabs.indexOf(e.target.closest('[role="tab"]'));
    if (i >= 0) select(i);
  });
  ev.listen(nav, "keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const sign = rtl ? -1 : 1;
    const delta = { ArrowLeft: -sign, ArrowRight: sign, Home: 1, End: -1 }[
      e.key
    ];
    if (!delta) return;
    e.preventDefault();
    let next = e.key === "Home" ? -1 : e.key === "End" ? tabs.length : selected;
    for (let i = 0; i < tabs.length; i++) {
      next = (next + delta + tabs.length) % tabs.length;
      if (!disabled(tabs[next])) break;
    }
    if (next !== selected) select(next);
  });
  show();
  return {
    select,
    get index() {
      return selected;
    },
    destroy() {
      dead = true;
      cancel();
      ev.destroy();
      positions.clear();
      delete nav.dataset.liveDock;
      nav.style.removeProperty("--dock-count");
      lens.style.removeProperty("transform");
    },
  };
}

// Opt in only when the host does not already handle this edge. Never intercept
// the system back gesture, block vertical scrolling or alter browser history.
export function bindEdgeBack(
  detail,
  { under, onBack, enabled = () => false, edge = 24, transition } = {},
) {
  if (!transition && typeof onBack !== "function")
    throw new Error("Provide an onBack callback or a detail transition.");
  const ev = navigationEvents(detail);
  let finger,
    frame = 0,
    slide,
    parallax,
    dead = false,
    saved;
  function paint(x, w) {
    if (transition) return transition.seek(1 - x / w);
    detail.style.translate = x + "px 0";
    if (under) under.style.translate = (x - w) * 0.16 + "px 0";
  }
  function endTracking() {
    const t = finger;
    finger = null;
    cancelAnimationFrame(frame);
    frame = 0;
    if (t?.drag) ev.block();
    if (t && detail.hasPointerCapture(t.id)) detail.releasePointerCapture(t.id);
    return t;
  }
  function reset() {
    if (slide) slide.onfinish = null;
    slide?.cancel();
    parallax?.cancel();
    slide = parallax = null;
    if (saved) {
      detail.style.translate = saved.front;
      if (under) under.style.translate = saved.back;
      saved = null;
    }
  }
  function cancel() {
    const t = endTracking();
    reset();
    if (t?.drag) transition?.settle(false);
  }
  function settleBack(commit, x, w) {
    if (transition) return transition.settle(commit);
    const finish = () => {
      reset();
      if (commit && !dead) onBack();
    };
    if (
      quietNavigation(detail) ||
      !detail.animate ||
      w <= 0 ||
      Math.abs((commit ? w : 0) - x) < 1
    ) {
      finish();
      return;
    }
    const dest = commit ? w : 0;
    const opts = {
      duration: Math.round(120 + (115 * Math.abs(dest - x)) / w),
      easing: "cubic-bezier(.2,.8,.25,1)",
      fill: "both",
    };
    const run = (node, from, to) =>
      node.animate(
        [{ translate: from + "px 0" }, { translate: to + "px 0" }],
        opts,
      );
    if (under) parallax = run(under, (x - w) * 0.16, (dest - w) * 0.16);
    slide = run(detail, x, dest);
    slide.onfinish = finish;
  }
  function close() {
    if (dead || detail.hidden) return;
    if (transition) {
      endTracking();
      return transition.close();
    }
    const x = slide
      ? parseFloat(getComputedStyle(detail).translate) || 0
      : finger?.amount || 0;
    cancel();
    settleBack(true, x, detail.getBoundingClientRect().width);
  }
  ev.listen(detail, "pointerdown", (e) => {
    if (!e.isPrimary) {
      if (finger) cancel();
      return;
    }
    if (
      finger ||
      e.button !== 0 ||
      !enabled() ||
      e.defaultPrevented ||
      e.target.closest(
        "button,a,input,select,textarea,[contenteditable],[role=slider],[data-copy],[data-no-back]",
      )
    )
      return;
    const box = detail.getBoundingClientRect();
    const x = e.clientX - box.left;
    if (x < 0 || x > edge || !box.width) return;
    // Avoid starting a native mouse text-drag inside this narrow, opted-in edge.
    if (e.pointerType === "mouse" && e.cancelable) e.preventDefault();
    const start = slide
      ? parseFloat(getComputedStyle(detail).translate) || 0
      : 0;
    reset();
    finger = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      last: e.clientX,
      time: e.timeStamp,
      width: box.width,
      speed: 0,
      start,
      amount: start,
      quiet: quietNavigation(detail),
    };
  });
  ev.listen(detail, "pointermove", (e) => {
    const t = finger;
    if (!t || t.id !== e.pointerId) return;
    const dx = e.clientX - t.x,
      dy = Math.abs(e.clientY - t.y);
    if (!t.drag) {
      if (Math.max(Math.abs(dx), dy) < 7) return;
      if (dx <= dy * 1.2 || !enabled()) {
        cancel();
        return;
      }
      detail.setPointerCapture(t.id);
      t.drag = true;
      if (transition) t.start = (1 - transition.progress) * t.width;
      else
        saved = { front: detail.style.translate, back: under?.style.translate };
    }
    t.amount = Math.max(0, Math.min(t.width, dx + t.start));
    t.speed = (e.clientX - t.last) / Math.max(8, e.timeStamp - t.time);
    t.last = e.clientX;
    t.time = e.timeStamp;
    if (!frame && !t.quiet)
      frame = requestAnimationFrame(() => {
        frame = 0;
        paint(t.amount, t.width);
      });
  });
  function release(e) {
    // Implicit touch capture can transfer from a child to the detail while dragging.
    if (e.type === "lostpointercapture" && e.target !== detail) return;
    if (finger?.id !== e.pointerId) return;
    const t = endTracking();
    if (!t.drag) return;
    const speed =
      e.timeStamp - t.time < 85 ? (e.clientX < t.last - 3 ? -1 : t.speed) : 0;
    const travel = Math.max(0, Math.min(t.width, e.clientX - t.x + t.start));
    const commit =
      e.type === "pointerup" &&
      enabled() &&
      speed > -0.3 &&
      (travel >= t.width * 0.38 || (travel >= 42 && speed > 0.55));
    settleBack(commit, t.amount, t.width);
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    ev.listen(detail, name, release);
  ev.listen(window, "pointerup", (e) => {
    if (finger?.id === e.pointerId && !finger.drag) cancel();
  });
  ev.listen(window, "resize", cancel);
  ev.listen(window, "blur", cancel);
  ev.listen(document, "visibilitychange", cancel);
  return {
    close,
    cancel,
    destroy() {
      dead = true;
      cancel();
      ev.destroy();
    },
  };
}
