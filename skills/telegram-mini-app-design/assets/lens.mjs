// Mount one GlassControl on each [data-lens] wrapper. Its input owns the value.
const mountedLenses = new WeakMap();
const lensLimit = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const pull = (pixels, limit) =>
  (limit * pixels) / (Math.abs(pixels) + 1.4 * limit);
const calmLens = matchMedia("(prefers-reduced-motion: reduce)");
const systemLens = matchMedia("(forced-colors: active)");

class LensSpring {
  constructor(value = 0) {
    this.set(value);
  }
  set(value) {
    this.value = value;
    this.velocity = 0;
  }
  step(target, k, ratio, time) {
    this.velocity +=
      ((target - this.value) * k - this.velocity * 2 * ratio * Math.sqrt(k)) *
      time;
    this.value += this.velocity * time;
    if (
      Math.abs(this.value - target) + Math.abs(this.velocity) * 0.015 <
      0.0008
    )
      this.set(target);
  }
  resting(target) {
    return this.velocity === 0 && this.value === target;
  }
}

export class GlassControl {
  constructor(
    root,
    { pressed = 36, force = 380, soft = 0.8, stretch = 0.15, stops } = {},
  ) {
    const input = root.querySelector(
      ':scope > input[type="checkbox"], :scope > input[type="range"]',
    );
    if (!input || mountedLenses.has(root))
      throw new Error(
        "Expected an unmounted [data-lens] with one checkbox or range",
      );
    if (![pressed, force, soft, stretch].every(Number.isFinite))
      throw new TypeError("Expected finite lens options");
    this.root = root;
    this.input = input;
    this.range = input.type === "range";
    const marks =
      stops ??
      root.dataset.lensStops
        ?.trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number) ??
      [];
    if (!Array.isArray(marks) || !marks.every(Number.isFinite))
      throw new TypeError("Expected finite range stops");
    this.stops = [...new Set(marks)].sort((a, b) => a - b);
    this.options = {
      pressed: lensLimit(pressed, 24, 40),
      force: lensLimit(force, 100, 1500),
      soft: lensLimit(soft, 0.35, 1),
      stretch: lensLimit(stretch, 0, 0.2),
    };
    this.position = new LensSpring();
    this.pressure = new LensSpring();
    this.wave = new LensSpring();
    this.edge = new LensSpring();
    this.over = 0;
    this.distance = 0;
    this.art = document.createElement("span");
    this.art.setAttribute("data-lens-art", "");
    this.art.setAttribute("aria-hidden", "true");
    this.art.innerHTML =
      "<span data-lens-track></span><span data-lens-thumb><span data-lens-copy></span></span>";
    input.after(this.art);
    root.dataset.lensReady = this.range ? "range" : "switch";
    mountedLenses.set(root, this);
    this.measure();
    this.sync(true);
    this.events = new AbortController();
    const on = (node, type, handler) =>
      node?.addEventListener(type, handler, { signal: this.events.signal });
    on(root, "pointerdown", (e) => this.begin(e));
    on(root, "pointermove", (e) => this.move(e));
    on(root, "pointerup", (e) => this.finish(e));
    for (const type of ["pointercancel", "lostpointercapture"])
      on(root, type, (e) => this.finish(e, true));
    // Suppress only the wrapper's compatibility click. An enclosing label
    // and assistive activation can still reach the native control.
    on(root, "click", (e) => {
      if (e.target === root) e.preventDefault();
    });
    const sync = () => {
      if (!this.finger) this.sync();
    };
    on(input, "keydown", () => this.art.removeAttribute("data-touch"));
    on(input, "blur", () => this.art.removeAttribute("data-touch"));
    on(input, "change", sync);
    on(input, "input", sync);
    on(input, "flowrange", (e) => {
      this.external = !!e.detail?.active;
      this.over = this.external ? pull(e.detail.overflow || 0, 12) : 0;
      this.sync();
    });
    on(input.form, "reset", () => queueMicrotask(() => this.sync(true)));
    on(calmLens, "change", () => this.wake());
    on(systemLens, "change", () => this.cancel());
    this.resize = new ResizeObserver(() => this.measure());
    this.resize.observe(root);
  }

  measure() {
    const width = this.root.clientWidth;
    if (!width) return;
    this.rtl = getComputedStyle(this.input).direction === "rtl";
    this.art.dir = this.rtl ? "rtl" : "ltr";
    this.width = width;
    this.distance = this.range ? Math.max(1, width - 36) : 24;
    this.paint();
  }
  bounds() {
    const { input } = this;
    const min = Number.isFinite(Number(input.min)) ? Number(input.min) : 0;
    const max =
      input.max !== "" && Number.isFinite(Number(input.max))
        ? Number(input.max)
        : 100;
    return [min, Math.max(0, max - min)];
  }
  sync(instant = false) {
    if (this.disposed) return;
    const [min, span] = this.bounds();
    this.target = this.range
      ? lensLimit((this.input.valueAsNumber - min) / (span || 1))
      : +this.input.checked;
    if (instant) {
      this.position.set(this.target);
      this.paint();
      return;
    }
    this.wake();
  }
  begin(e) {
    if (
      e.button !== 0 ||
      !e.isPrimary ||
      this.finger ||
      this.input.matches(":disabled") ||
      systemLens.matches
    )
      return;
    e.preventDefault();
    this.measure();
    const { root, input, range, position, distance } = this;
    const box = root.getBoundingClientRect();
    const x =
      ((this.rtl ? box.right - e.clientX : e.clientX - box.left) * this.width) /
      box.width;
    const offset = (x - 18) / distance;
    root.setPointerCapture(e.pointerId);
    this.art.setAttribute("data-touch", "");
    input.focus({ preventScroll: true });
    const drag = new AbortController();
    this.finger = {
      id: e.pointerId,
      x: e.clientX,
      scale: this.width / box.width,
      start: position.value,
      value: input.value,
      magnets: this.range && this.stops.length ? this.magnets() : null,
      drag,
    };
    const cancel = () => this.cancel();
    for (const event of ["blur", "pagehide"])
      window.addEventListener(event, cancel, { signal: drag.signal });
    document.addEventListener("visibilitychange", cancel, {
      signal: drag.signal,
    });
    document.addEventListener(
      "keydown",
      (ev) => {
        if (ev.key === "Escape") cancel();
      },
      { signal: drag.signal, capture: true },
    );
    root
      .closest("[data-flow-panel]")
      ?.addEventListener("flowdismiss", cancel, { signal: drag.signal });
    if (range && Math.abs(offset - position.value) * distance > 18) {
      this.finger.start = lensLimit(offset);
      this.preview(this.finger.start);
    }
    this.wake();
  }
  // Compute disjoint attraction zones once per gesture in rail coordinates.
  magnets() {
    const [min, span] = this.bounds();
    if (!span) return null;
    const step =
      this.input.step === "any"
        ? 0
        : Number(this.input.step) > 0
          ? Number(this.input.step)
          : 1;
    const points = this.stops
      .filter((value) => {
        const n = (value - min) / (step || 1);
        return (
          value >= min &&
          value <= min + span &&
          (!step || Math.abs(n - Math.round(n)) < 1e-6)
        );
      })
      .map((value) => (value - min) / span);
    return points.map((at, i) => ({
      at,
      radius: Math.min(
        14 / this.distance,
        (at - (points[i - 1] ?? -1)) / 2,
        ((points[i + 1] ?? 2) - at) / 2,
      ),
    }));
  }
  preview(fraction) {
    const { input } = this;
    // Work from the raw gesture every time. No accumulated error on reversal.
    if (this.finger?.magnets) {
      for (const { at, radius } of this.finger.magnets) {
        const d = fraction - at;
        if (Math.abs(d) >= radius) continue;
        const t = lensLimit((Math.abs(d) / radius - 0.42) / 0.58);
        fraction = at + d * t * t * (3 - 2 * t);
        break;
      }
    }
    const [min, span] = this.bounds(),
      before = input.value;
    input.value = String(min + span * lensLimit(fraction));
    this.target = lensLimit(fraction);
    if (before !== input.value)
      input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  move(e) {
    const f = this.finger;
    if (!f || e.pointerId !== f.id) return;
    const dx = (e.clientX - f.x) * f.scale * (this.rtl ? -1 : 1);
    if (!f.moved && Math.abs(dx) < 3) return;
    f.moved = true;
    const value = f.start + dx / this.distance;
    const excess = (value - lensLimit(value)) * this.distance;
    this.over = pull(excess, this.range ? 12 : 4);
    if (this.range) this.preview(value);
    else this.target = lensLimit(value);
    this.wake();
  }
  cancel() {
    if (this.finger) this.finish({ pointerId: this.finger.id }, true);
  }
  finish(e, cancel = false) {
    const f = this.finger;
    if (!f || e.pointerId !== f.id) return;
    const { input, root } = this;
    cancel ||= input.matches(":disabled") || !input.isConnected;
    if (!cancel) this.move(e);
    this.finger = null;
    f.drag.abort();
    if (root.hasPointerCapture(f.id)) root.releasePointerCapture(f.id);
    this.over = 0;
    if (this.range) {
      if (input.value !== f.value) {
        if (cancel) input.value = f.value;
        input.dispatchEvent(
          new Event(cancel ? "input" : "change", { bubbles: true }),
        );
      }
    } else if (!cancel && (!f.moved || this.target >= 0.5 !== input.checked)) {
      input.click();
    }
    this.sync();
  }
  wake() {
    if (this.disposed) return;
    if (calmLens.matches || systemLens.matches || !this.root.isConnected) {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
      this.position.set(this.target);
      this.edge.set(0);
      this.wave.set(0);
      this.pressure.set(+(!!this.finger || !!this.external));
      this.paint();
    } else if (!this.frameId) {
      this.last = performance.now();
      this.frameId = requestAnimationFrame((t) => this.tick(t));
    }
  }
  tick(t) {
    this.frameId = 0;
    const dt = lensLimit((t - this.last) / 1000, 0, 0.05);
    this.last = t;
    const { position, pressure, edge, wave, options, target, distance } = this;
    const down = !!this.finger || !!this.external;
    const n = Math.max(1, Math.ceil(dt * 240));
    for (let i = 0; i < n; ++i) {
      const step = dt / n;
      position.step(
        target,
        down ? 4200 : this.range ? 900 : options.force,
        down || this.range ? 1 : options.soft,
        step,
      );
      edge.step(this.over, down ? 1600 : 360, down ? 0.96 : 0.7, step);
      const moving = !this.range && Math.abs(target - position.value) > 0.24;
      pressure.step(+(down || moving), 690, options.soft, step);
      const speed = Math.abs(position.velocity * distance + edge.velocity);
      wave.step(options.stretch * Math.min(1, speed / 215), 470, 0.56, step);
    }
    this.paint();
    if (
      !position.resting(target) ||
      !pressure.resting(+down) ||
      !wave.resting(0) ||
      !edge.resting(this.over)
    )
      this.frameId = requestAnimationFrame((time) => this.tick(time));
  }
  paint() {
    // Flow can mount controls while its panel is still display:none.
    if (!this.width) return;
    const {
      art,
      range,
      width,
      distance,
      position,
      edge,
      pressure,
      wave,
      options,
    } = this;
    // Stretch along velocity and compress the other axis to conserve area.
    const stress = wave.value;
    const active = lensLimit(pressure.value);
    const size = 24 + (options.pressed - 24) * active;
    // Pull both ends of a range, with less travel at the far end.
    const offset = edge.value;
    const start = range ? 15 + Math.min(offset, offset * 0.25) : 0;
    const length = range ? distance + 6 + Math.abs(offset) * 0.75 : width;
    const at = (width - distance) / 2 + position.value * distance + offset;
    const vars = {
      breadth: size * 1.5 * (1 + stress),
      depth: size / (1 + stress),
      center: at,
      thickness: range ? 6 - Math.abs(offset) / 7 : 28,
      start,
      length,
      filled: lensLimit(at - start, 0, length),
    };
    for (const [key, value] of Object.entries(vars))
      art.style.setProperty("--" + key, value.toFixed(2) + "px");
    art.style.setProperty("--amount", lensLimit(position.value).toFixed(4));
    art.style.setProperty("--clear", active.toFixed(4));
  }
  destroy() {
    this.cancel();
    this.disposed = true;
    this.events.abort();
    this.resize.disconnect();
    cancelAnimationFrame(this.frameId);
    this.art.remove();
    delete this.root.dataset.lensReady;
    mountedLenses.delete(this.root);
  }
}
