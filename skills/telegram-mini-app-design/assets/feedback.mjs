// Each helper is opt-in. No animation loop, layout polling or app-wide listeners at rest.
function feedbackMotion(node) {
  return (
    !document.hidden &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !node.closest('[data-tma-quality="4"]')
  );
}

const iconRuns = new WeakMap();
export function animateIcon(svg, kind) {
  if (!svg) return;
  iconRuns.get(svg)?.cancel();
  const open = kind === "chevron" && !!svg.closest('[aria-expanded="true"]');
  if (kind === "chevron")
    svg.style.transform = open ? "rotate(180deg)" : "rotate(0deg)";
  if (!feedbackMotion(svg) || !svg.animate) return;
  let target = svg,
    frames;
  if (kind === "heart")
    frames = {
      transform: ["scale(1)", "scale(.83)", "scale(1.13)", "scale(1)"],
    };
  else if (kind === "gear")
    frames = { transform: ["rotate(0deg)", "rotate(30deg)", "rotate(0deg)"] };
  else if (kind === "chevron")
    frames = {
      transform: open
        ? ["rotate(0deg)", "rotate(180deg)"]
        : ["rotate(180deg)", "rotate(0deg)"],
    };
  else if (kind === "check") {
    target = svg.querySelector("path");
    if (!target) return;
    const length = target.getTotalLength();
    if (!length) return;
    frames = {
      strokeDasharray: [String(length), String(length)],
      strokeDashoffset: [String(length), "0"],
    };
  } else return;
  iconRuns.set(
    svg,
    target.animate(frames, {
      duration: kind === "gear" ? 310 : 245,
      easing: "ease-out",
    }),
  );
}

export function haptics(bridge, enabled = false) {
  let last = -Infinity;
  return (kind) => {
    if (
      !bridge ||
      bridge.active === false ||
      document.hidden ||
      !(typeof enabled === "function" ? enabled() : enabled)
    )
      return;
    if (kind !== "selection" && kind !== "success" && kind !== "error") return;
    const now = performance.now();
    if (now - last < 65) return;
    last = now;
    try {
      if (kind === "selection") bridge.selectionChanged?.();
      else bridge.notificationOccurred?.(kind);
    } catch {
      /* A missing host must not turn a success into an error. */
    }
  };
}

// A single undo slot. Never delegate a durable write to its timeout.
export function undoToast(root, { dock, duration = 5000 } = {}) {
  const life = new AbortController();
  const msg = document.createElement("span"),
    undo = document.createElement("button");
  undo.type = "button";
  msg.setAttribute("role", "status");
  root.classList.add("tma-toast");
  root.hidden = true;
  root.replaceChildren(msg, undo);
  let live = null,
    timer = 0,
    left = 0,
    started = 0,
    touch = null,
    run,
    blocked = false;
  const listen = (target, type, fn) =>
    target?.addEventListener(type, fn, { signal: life.signal });
  function position() {
    if (!live || !dock) return;
    const box = dock.getBoundingClientRect();
    if (box.height)
      root.style.setProperty(
        "--tma-dock-space",
        Math.max(0, innerHeight - box.top) + "px",
      );
    else root.style.removeProperty("--tma-dock-space");
  }
  const observer =
    typeof ResizeObserver === "function" && dock
      ? new ResizeObserver(position)
      : null;
  function pause() {
    if (timer) left -= performance.now() - started;
    clearTimeout(timer);
    timer = 0;
  }
  function resume() {
    if (
      !live ||
      touch ||
      document.hidden ||
      root.contains(document.activeElement) ||
      timer ||
      !Number.isFinite(left)
    )
      return;
    started = performance.now();
    timer = setTimeout(() => dismiss(), Math.max(0, left));
  }
  function dismiss(dx = 0) {
    if (!live) return;
    live = null;
    pause();
    observer?.disconnect();
    window.removeEventListener("resize", position);
    document.removeEventListener("visibilitychange", visibility);
    if (touch) blocked = true;
    touch = null;
    const from = root.style.transform || "translateX(0px)";
    root.style.removeProperty("transform");
    run?.cancel();
    root.inert = true;
    if (!feedbackMotion(root) || !root.animate) {
      root.hidden = true;
      return;
    }
    run = root.animate(
      [
        { transform: from, opacity: 1 },
        {
          transform: dx ? "translateX(" + dx + "px)" : "translateY(8px)",
          opacity: 0,
        },
      ],
      { duration: 135, easing: "ease-out" },
    );
    run.onfinish = () => {
      if (!live) root.hidden = true;
    };
  }
  function visibility() {
    if (document.hidden) pause();
    else resume();
  }
  listen(root, "focusin", pause);
  listen(root, "focusout", () => queueMicrotask(resume));
  listen(root, "pointerdown", (e) => {
    if (!live || !e.isPrimary || e.button !== 0) return;
    pause();
    run?.cancel();
    blocked = false;
    touch = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      width: root.offsetWidth,
    };
    e.target.setPointerCapture?.(e.pointerId);
  });
  listen(root, "pointermove", (e) => {
    if (touch?.id !== e.pointerId) return;
    touch.dx = e.clientX - touch.x;
    if (Math.abs(touch.dx) > 7 || Math.abs(e.clientY - touch.y) > 10)
      blocked = true;
    if (blocked) root.style.transform = "translateX(" + touch.dx + "px)";
  });
  function release(e) {
    if (touch?.id !== e.pointerId) return;
    const { dx, width } = touch;
    touch = null;
    if (e.type === "pointerup" && Math.abs(dx) > width * 0.3) {
      dismiss(Math.sign(dx) * width);
      return;
    }
    const transform = root.style.transform;
    root.style.removeProperty("transform");
    if (transform && feedbackMotion(root) && root.animate)
      run = root.animate([{ transform }, { transform: "translateX(0px)" }], {
        duration: 155,
        easing: "ease-out",
      });
    if (blocked && document.activeElement === undo) undo.blur();
    resume();
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    listen(root, name, release);
  listen(undo, "click", (e) => {
    if (!live || (blocked && e.detail)) return;
    const fn = live.fn;
    dismiss();
    fn?.();
  });
  return {
    show(text, fn, label = "Вернуть") {
      if (life.signal.aborted) return;
      pause();
      run?.cancel();
      live = { fn };
      // Replacing a message under a held finger must not undo the new item.
      if (touch) {
        blocked = true;
        if (document.activeElement === undo) undo.blur();
      }
      touch = null;
      root.style.removeProperty("transform");
      root.inert = false;
      root.hidden = false;
      msg.textContent = text;
      undo.hidden = !fn;
      undo.textContent = label;
      position();
      if (dock) observer?.observe(dock);
      window.addEventListener("resize", position, { passive: true });
      document.addEventListener("visibilitychange", visibility);
      left = duration;
      resume();
      if (feedbackMotion(root) && root.animate)
        run = root.animate(
          [
            { opacity: 0, transform: "translateY(9px) scale(.96)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 185, easing: "ease-out" },
        );
    },
    dismiss: () => dismiss(),
    destroy() {
      life.abort();
      dismiss();
      run?.cancel();
      root.hidden = true;
      root.inert = false;
      root.replaceChildren();
      root.classList.remove("tma-toast");
      root.style.removeProperty("--tma-dock-space");
    },
  };
}

// A task may return a commit function. Invoked only for the current request.
function feedbackTask(
  el,
  { delay = 140, onError, pulse, settle = 900, labels = {} },
  action,
) {
  let active = null,
    timer,
    disposed = false;
  const tag = action ? "tmaAction" : "tmaLoading";
  function reset() {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    delete el.dataset[tag];
    el.removeAttribute("aria-busy");
    if (action) el.removeAttribute("aria-disabled");
    if (action) action.textContent = "";
  }
  function cancel() {
    const prev = active;
    active = null;
    reset();
    prev?.abort();
  }
  async function run(task) {
    if (
      disposed ||
      (action &&
        (active || el.disabled || el.getAttribute("aria-disabled") === "true"))
    )
      return false;
    if (active) cancel();
    else if (timer) reset(); // Drop a previous result timer before starting a new task.
    const ticket = (active = new AbortController());
    el.setAttribute("aria-busy", "true");
    if (action) el.setAttribute("aria-disabled", "true");
    timer = setTimeout(() => {
      el.dataset[tag] = "busy";
      if (action) action.textContent = labels.busy ?? "Загрузка";
    }, delay);
    let ok = true,
      error;
    try {
      const commit = await task(ticket.signal);
      if (active !== ticket) return false;
      if (typeof commit === "function") commit();
    } catch (e) {
      ok = false;
      error = e;
    }
    if (active !== ticket) return false;
    active = null;
    clearTimeout(timer);
    if (action) {
      el.removeAttribute("aria-busy");
      el.dataset[tag] = ok ? "success" : "error";
      action.textContent = ok
        ? (labels.success ?? "Готово")
        : (labels.error ?? "Ошибка");
      timer = setTimeout(reset, settle);
      pulse?.(el.dataset[tag]);
    } else reset();
    if (!ok) onError?.(error);
    return ok;
  }
  return {
    run,
    cancel,
    destroy() {
      disposed = true;
      cancel();
    },
  };
}

export function actionButton(button, options = {}) {
  const symbol = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  symbol.setAttribute("viewBox", "0 0 24 24");
  symbol.setAttribute("aria-hidden", "true");
  for (const d of [
    "M12 3a9 9 0 1 1-9 9",
    "m5 12 4 4 10-10",
    "M12 5v9m0 4v.5",
  ]) {
    const path = document.createElementNS(symbol.namespaceURI, "path");
    path.setAttribute("d", d);
    path.setAttribute("pathLength", "1");
    symbol.append(path);
  }
  symbol.classList.add("tma-result");
  button.classList.add("tma-action");
  button.append(symbol);
  const status = document.createElement("span");
  status.className = "tma-action-status";
  status.setAttribute("role", "status");
  button.after(status);
  const api = feedbackTask(button, options, status);
  return {
    ...api,
    destroy() {
      api.destroy();
      status.remove();
      symbol.remove();
      button.classList.remove("tma-action");
    },
  };
}
export function delayedSkeleton(container, options = {}) {
  return feedbackTask(container, options, false);
}
