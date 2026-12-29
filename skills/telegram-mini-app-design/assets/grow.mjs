// One surface, from an action to a short modal task and back.
const growInstances = new WeakMap();
const growMotion = matchMedia("(prefers-reduced-motion: reduce)");
const clampGrow = (x, lo = 0, hi = 1) => Math.min(Math.max(x, lo), hi);
const phase = (x, a, b) => clampGrow((x - a) / (b - a));
const growFocus = (el) => el?.focus({ preventScroll: true });
class GrowAxis {
  constructor(pull, drag, epsilon = 0.002) {
    this.epsilon = epsilon;
    this.pull = pull;
    this.drag = drag;
    this.set(0);
  }
  set(x) {
    this.x = this.target = x;
    this.v = 0;
  }
  step() {
    this.v += (this.target - this.x) * this.pull - this.v * this.drag;
    this.x += this.v;
    if (Math.abs(this.target - this.x) + Math.abs(this.v) * 14 < this.epsilon)
      this.set(this.target);
  }
  get still() {
    return this.x === this.target && this.v === 0;
  }
}
export class Grow {
  constructor(
    root,
    { onAction, onBack, onClose, onOpen, width = 366, guard = 500 } = {},
  ) {
    const shell = root.querySelector(":scope > dialog");
    const key = shell?.querySelector(":scope > [data-grow-key]");
    const panel = shell?.querySelector(":scope > [data-grow-window]");
    const content = panel?.querySelector(":scope > [data-grow-content]");
    const action = panel?.querySelector(":scope > [data-grow-action]");
    if (!key || !content || !action || growInstances.has(root) || shell.open)
      throw new Error("Expected one unmounted Grow surface");
    if (!Number.isFinite(width) || width < 148 || !Number.isFinite(guard))
      throw new Error("Invalid Grow options");
    Object.assign(this, {
      root,
      shell,
      key,
      panel,
      content,
      action,
      onAction,
      onBack,
      onClose,
      onOpen,
      width,
      guard: Math.max(500, guard),
    });
    // Width leads height. The measured content height can change mid-flight.
    this.wide = new GrowAxis(0.0046, 0.098);
    this.tall = new GrowAxis(0.0026, 0.07);
    this.press = new GrowAxis(0.006, 0.085);
    this.height = new GrowAxis(0.004, 0.1, 0.15);
    this.axes = [this.wide, this.tall, this.press, this.height];
    this.open = false;
    this.busy = false;
    this.events = new AbortController();
    const on = (el, type, fn, options = {}) =>
      el.addEventListener(type, fn, { ...options, signal: this.events.signal });
    shell.setAttribute("role", "presentation");
    key.setAttribute("aria-haspopup", "dialog");
    panel.inert = true;
    on(key, "pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0 || shell.open || key.disabled) return;
      this.press.target = 1;
      this.wake();
    });
    for (const type of [
      "pointerup",
      "pointercancel",
      "pointerleave",
      "lostpointercapture",
    ])
      on(key, type, () => this.release());
    on(window, "blur", () => this.release());
    on(key, "click", (e) => {
      e.preventDefault();
      this.show();
    });
    on(shell, "cancel", (e) => {
      e.preventDefault();
      this.back();
    });
    on(shell, "close", () => {
      if (!shell.open && this.open) this.reset();
    });
    on(shell, "keydown", (e) => {
      if (e.key === "Enter" && e.repeat) e.preventDefault();
      if (
        shell.hasAttribute("data-grow-opening") &&
        (e.key === "Enter" || e.key === " ") &&
        e.target.matches("button")
      )
        e.preventDefault();
    });
    const outside = (e) => {
      const r = shell.getBoundingClientRect();
      return (
        e.target === shell &&
        (e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom)
      );
    };
    on(shell, "pointerdown", (e) => {
      this.outside = outside(e);
    });
    on(shell, "click", (e) => {
      if (this.open && this.outside && outside(e)) this.close();
      this.outside = false;
    });
    // Block a press that started before the deadline, even when released later.
    on(action, "pointerdown", () => {
      this.blockedPress = !this.ready();
    });
    on(action, "keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !this.ready())
        e.preventDefault();
    });
    on(
      action,
      "click",
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.detail && this.blockedPress) return;
        this.commit();
      },
      { capture: true },
    );
    on(growMotion, "change", () => this.wake());
    this.resize = new ResizeObserver(() => this.measure());
    this.resize.observe(root);
    this.resize.observe(panel);
    growInstances.set(root, this);
  }
  release() {
    if (!this.press.target) return;
    this.press.target = 0;
    this.wake();
  }
  show() {
    if (
      this.disposed ||
      this.shell.open ||
      this.key.disabled ||
      !this.root.getClientRects().length
    )
      return;
    const { shell, key, panel } = this;
    this.open = true;
    this.wide.target = this.tall.target = 1;
    this.press.target = 0;
    this.outside = false;
    // The compressed first row can briefly cross the original tap point.
    // Keep every newly revealed target out of hit testing during opening.
    shell.setAttribute("data-grow-opening", "");
    this.lock();
    this.session = new AbortController();
    const layout = () => this.measure();
    const options = { signal: this.session.signal, passive: true };
    window.addEventListener("resize", layout, options);
    window.visualViewport?.addEventListener("resize", layout, options);
    window.visualViewport?.addEventListener("scroll", layout, options);

    key.inert = true;
    panel.inert = false;
    shell.removeAttribute("role");
    shell.showModal();
    this.content.scrollTop = 0;
    this.measure(true);
    this.paint();
    this.onOpen?.(this);
    this.wake();
  }
  // Update the contents in place and keep the bottom action stationary.
  update({ label, focus } = {}) {
    if (this.disposed) return;
    if (label !== undefined) this.action.textContent = label;
    if (!this.open) return;
    this.lock();
    this.content.scrollTop = 0;
    this.measure();
    this.reveal?.cancel();
    if (!growMotion.matches && this.tall.x > 0.6)
      this.reveal = this.content.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 165,
        delay: 45,
        fill: "backwards",
        easing: "ease-out",
      });
    growFocus(focus);
  }
  lock() {
    this.until = performance.now() + this.guard;
    this.action.setAttribute("aria-disabled", "true");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.shell.removeAttribute("data-grow-opening");
      if (this.open && !this.busy) this.action.removeAttribute("aria-disabled");
    }, this.guard);
  }
  ready() {
    return (
      this.open &&
      !this.busy &&
      performance.now() >= this.until &&
      !this.action.disabled
    );
  }
  async commit() {
    if (!this.ready()) return false;
    this.busy = true;
    this.action.setAttribute("aria-disabled", "true");
    try {
      const done = await this.onAction?.(this);
      if (done === true && !this.disposed) this.close(true);
      return done === true;
    } finally {
      this.busy = false;
      if (this.ready()) this.action.removeAttribute("aria-disabled");
    }
  }
  back() {
    if (!this.open) return false;
    if (!this.busy && !this.onBack?.(this)) this.close();
    return true;
  }
  close(completed = false) {
    if (!this.open || (this.busy && !completed)) return;
    this.open = false;
    this.completed = completed === true;
    this.wide.target = this.tall.target = this.press.target = 0;
    if (this.panel.contains(document.activeElement))
      document.activeElement.blur();
    this.panel.inert = true;
    this.reveal?.cancel();
    this.wake();
  }
  measure(first = false) {
    if (!this.shell.open) return;
    const r = this.root.getBoundingClientRect();
    const vv = window.visualViewport;
    const vx = vv?.offsetLeft || 0,
      vy = vv?.offsetTop || 0;
    const vw = vv?.width || innerWidth,
      vh = vv?.height || innerHeight;
    const css = getComputedStyle(this.shell);
    const px = (key) => parseFloat(css.getPropertyValue("--grow-" + key)) || 0;
    const pad = px("gap"),
      radius = px("radius");
    const top = vy + Math.max(12, px("top"));
    const bottom = vy + vh - Math.max(12, px("bottom"));
    const maxW = Math.max(1, vw - 24),
      limit = Math.max(1, bottom - top);
    const big = Math.min(this.width, maxW);
    this.shell.style.setProperty("--grow-width", big + "px");
    this.shell.style.setProperty("--grow-limit", limit + "px");
    this.shell.toggleAttribute("data-grow-short", limit < 362);
    const h = this.panel.offsetHeight;
    if (first) this.height.set(h);
    else this.height.target = h;
    this.layout = { r, top, bottom, vx, vw, maxW, big, limit, pad, radius };
    if (this.open && this.content.contains(document.activeElement)) {
      const field = document.activeElement.getBoundingClientRect();
      const bounds = this.content.getBoundingClientRect();
      if (field.bottom > bounds.bottom)
        this.content.scrollTop += field.bottom - bounds.bottom + 4;
      if (field.top < bounds.top)
        this.content.scrollTop += field.top - bounds.top - 4;
    }
    this.wake();
  }
  wake() {
    if (this.disposed) return;
    if (growMotion.matches || document.hidden) {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
      for (const s of this.axes) s.set(s.target);
      this.paint();
      return;
    }
    if (this.frameId) return;
    this.last = performance.now();
    this.frameId = requestAnimationFrame((t) => this.tick(t));
  }
  tick(time) {
    this.frameId = 0;
    // Integrate in fixed 4 ms steps and discard long background-tab gaps.
    this.last = Math.max(time - 48, this.last);
    while (time - this.last >= 4) {
      for (const s of this.axes) s.step();
      this.last += 4;
    }
    this.paint();
    if (this.axes.some((s) => !s.still))
      this.frameId = requestAnimationFrame((t) => this.tick(t));
  }
  paint() {
    const { key, panel, shell, wide, tall, press, height, layout: l } = this;
    const t = clampGrow(tall.x);
    const extra = growMotion.matches
      ? 0
      : 20 * press.x * (1 - phase(t, 0, 0.5));
    if (!shell.open) {
      shell.style.transform = extra
        ? "scale(" + (1 + extra / 148) + "," + (1 + extra / 100) + ")"
        : "";
      return;
    }
    if (!this.open && wide.still && tall.still) {
      this.reset();
      return;
    }
    const { r, pad, radius } = l;
    const w = clampGrow(
      r.width + (l.big - r.width) * wide.x + extra,
      1,
      l.maxW,
    );
    const h = clampGrow(
      r.height + (height.x - r.height) * tall.x + extra / 2,
      1,
      l.limit,
    );
    const x = clampGrow(
      r.left + (r.width - w) / 2,
      l.vx + 12,
      l.vx + l.vw - 12 - w,
    );
    // Move the outer bottom down by the inset, leaving the action in place.
    const base = clampGrow(r.bottom + pad * t + extra / 4, l.top + h, l.bottom);
    Object.assign(shell.style, {
      transform: "none",
      left: x + "px",
      top: base - h + "px",
      width: w + "px",
      height: h + "px",
      borderRadius: Math.min(h / 2, radius - pad * (1 - t)) + "px",
    });
    shell.style.setProperty("--grow-shade", t);
    shell.style.setProperty("--grow-cover", 1 - phase(t, 0.12, 0.76));
    const a = 1 - phase(t, 0.02, 0.34),
      b = phase(t, 0.22, 0.78);
    key.style.opacity = a;
    panel.style.opacity = b;
    // Keep the first line inside the growing edge without distorting type.
    // Once the shell is open only the contents scale when switching steps.
    const fit = Math.min(1, w / l.big, h / Math.max(1, height.x));
    panel.style.transform = "translateX(-50%) scale(" + fit + ")";
    const floor = 2 * pad + r.height;
    const inside = clampGrow(
      (height.x - floor) / Math.max(1, height.target - floor),
    );
    this.content.style.transform = inside < 1 ? "scale(" + inside + ")" : "";
    key.style.filter = a > 0 && a < 1 ? "blur(" + (1 - a) * 5 + "px)" : "";
    panel.style.filter = b > 0 && b < 1 ? "blur(" + (1 - b) * 5 + "px)" : "";
  }
  reset() {
    this.session?.abort();
    clearTimeout(this.timer);
    this.reveal?.cancel();
    this.open = false;
    for (const axis of this.axes) axis.set(0);
    this.panel.inert = true;
    this.key.inert = false;
    this.shell.close();
    this.shell.removeAttribute("data-grow-short");
    this.shell.removeAttribute("data-grow-opening");
    this.shell.setAttribute("role", "presentation");
    for (const prop of [
      "left",
      "top",
      "width",
      "height",
      "border-radius",
      "transform",
      "--grow-shade",
      "--grow-cover",
      "--grow-width",
      "--grow-limit",
    ])
      this.shell.style.removeProperty(prop);
    for (const el of [this.key, this.panel]) {
      el.style.opacity = "";
      el.style.filter = "";
    }
    this.panel.style.transform = "";
    this.content.style.transform = "";
    this.action.removeAttribute("aria-disabled");
    growFocus(this.key);
    this.onClose?.(!!this.completed);
    this.completed = false;
  }
  destroy() {
    this.disposed = true;
    this.events.abort();
    this.resize.disconnect();
    cancelAnimationFrame(this.frameId);
    if (this.shell.open) this.reset();
    this.shell.style.transform = "";
    this.key.removeAttribute("aria-haspopup");
    growInstances.delete(this.root);
  }
}
