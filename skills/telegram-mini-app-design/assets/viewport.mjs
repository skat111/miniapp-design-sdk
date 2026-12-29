// Bind a floating header above a scroll panel. Keep its layout slot constant.
export function scrollHeader(
  panel,
  header,
  { hideAfter = 28, revealAfter = 10 } = {},
) {
  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  let top = Math.max(0, panel.scrollTop),
    travel = 0,
    frame = 0;
  let compact = false,
    shaded = false;
  function show() {
    travel = 0;
    if (compact) {
      compact = false;
      header.removeAttribute("data-tma-compact");
    }
  }
  function update(reset = false) {
    frame = 0;
    const max = Math.max(0, panel.scrollHeight - panel.clientHeight);
    const y = Math.min(max, Math.max(0, panel.scrollTop));
    const delta = y - top;
    top = y;
    if (shaded !== (y > 2)) {
      shaded = y > 2;
      header.toggleAttribute("data-tma-scrolled", shaded);
    }
    if (reset || y <= hideAfter || header.contains(document.activeElement)) {
      show();
      return;
    }
    if (delta * travel < 0) travel = 0;
    travel += delta;
    if (!compact && travel >= hideAfter) {
      compact = true;
      header.setAttribute("data-tma-compact", "");
      travel = 0;
    } else if (compact && travel <= -revealAfter) show();
  }
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(() => update());
  };
  function reset() {
    cancelAnimationFrame(frame);
    update(true);
  }
  panel.addEventListener("scroll", queue, options);
  header.addEventListener("focusin", show, options);
  window.addEventListener("resize", reset, options);
  reset();
  return {
    reset,
    destroy() {
      events.abort();
      cancelAnimationFrame(frame);
      show();
      header.removeAttribute("data-tma-scrolled");
    },
  };
}

// Track occlusion in CSS pixels. A shrinking layout already accounts for part
// or all of the keyboard. Never add that height a second time.
export function keyboardLayout(
  shell,
  { viewport = window.visualViewport, threshold = 96, readHeight } = {},
) {
  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  const measure = () => {
    const height = readHeight?.() || innerHeight;
    return Math.min(height, viewport?.height || height);
  };
  const editing = () => {
    const el = document.activeElement;
    return (
      shell.contains(el) &&
      !el.readOnly &&
      (el.isContentEditable ||
        el.matches(
          "textarea,input:not([type]),input:is([type=text],[type=search],[type=email],[type=tel],[type=url],[type=password],[type=number])",
        ))
    );
  };
  let full = measure(),
    width = innerWidth,
    frame = 0,
    active = false;
  let last = -1;
  function update() {
    frame = 0;
    const height = measure();
    const zoom = Math.abs((viewport?.scale || 1) - 1) > 0.02;
    if (Math.abs(width - innerWidth) > 36) {
      width = innerWidth;
      full = Math.max(height, innerHeight);
    }
    if (!zoom) full = Math.max(full, height);
    const focused = editing();
    const shown = !zoom && focused && full - height >= threshold;
    const covered = shown
      ? Math.max(
          0,
          Math.round(
            shell.getBoundingClientRect().bottom -
              height -
              (viewport?.offsetTop || 0),
          ),
        )
      : 0;
    if (covered !== last) {
      last = covered;
      shell.style.setProperty("--tma-keyboard-bottom", covered + "px");
    }
    if (shown !== active) {
      active = shown;
      shell.toggleAttribute("data-tma-keyboard", active);
    }
    if (!zoom && !focused) full = height;
  }
  function refresh() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  shell.addEventListener("focusin", refresh, options);
  shell.addEventListener("focusout", refresh, options);
  window.addEventListener("resize", refresh, options);
  viewport?.addEventListener("resize", refresh, options);
  viewport?.addEventListener("scroll", refresh, options);
  update();
  return {
    refresh,
    destroy() {
      events.abort();
      cancelAnimationFrame(frame);
      shell.removeAttribute("data-tma-keyboard");
      shell.style.removeProperty("--tma-keyboard-bottom");
    },
  };
}
