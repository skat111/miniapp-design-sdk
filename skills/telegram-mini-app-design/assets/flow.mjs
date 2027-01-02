// Button-to-panel motion. Import flow.css once. No external runtime.
const cap = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const lerp = (a, b, t) => a + (b - a) * t;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const active = new Set();
let previous = 0,
  raf = 0,
  current = null,
  seq = 0;
function schedule(flow) {
  active.add(flow);
  if (raf) return;
  previous = performance.now();
  raf = requestAnimationFrame(tick);
}
function tick(time) {
  const elapsed = cap((time - previous) / 1000, 0, 0.048);
  previous = time;
  for (const flow of active) if (flow.frame(elapsed)) active.delete(flow);
  raf = active.size ? requestAnimationFrame(tick) : 0;
}
function stop(flow) {
  active.delete(flow);
  if (!active.size && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
}
class Spring {
  x = 0;
  v = 0;
  step(target, dt, freq, damping) {
    this.v +=
      ((target - this.x) * freq * freq - 2 * freq * damping * this.v) * dt;
    this.x += this.v * dt;
  }
  snap(x) {
    this.x = x;
    this.v = 0;
  }
  near(x) {
    return Math.abs(this.x - x) < 0.0015 && Math.abs(this.v) < 0.036;
  }
}
// Signed distance to a rounded rectangle. Blend the two fields with
// Iñigo Quílez's polynomial smooth minimum, https://iquilezles.org/articles/smin/
function distance(x, y, box) {
  const dx = Math.abs(x - box.x) - box.w * 0.5 + box.r;
  const dy = Math.abs(y - box.y) - box.h * 0.5 + box.r;
  if (dx <= 0 || dy <= 0) return Math.max(dx, dy) - box.r;
  return Math.sqrt(dx * dx + dy * dy) - box.r;
}
const rays = Array.from({ length: 160 }, (_, i) => [
  Math.cos((i * Math.PI) / 80),
  Math.sin((i * Math.PI) / 80),
]);
function outline(a, b, k, step) {
  // March from the outside so the little lobe stays visible beside the panel.
  const extent =
    Math.max(a.w + a.h, Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + b.w + b.h) +
    k;
  let points = "";
  for (let i = 0; i < rays.length; i += step) {
    const [dx, dy] = rays[i];
    let r = extent;
    for (let n = 0; n < 28; n++) {
      const x = a.x + r * dx,
        y = a.y + r * dy;
      const u = distance(x, y, a),
        v = distance(x, y, b);
      const h = k > 0 ? Math.max(0, 1 - Math.abs(u - v) / k) : 0;
      const delta = Math.min(u, v) - k * h * h * 0.25;
      r -= delta;
      if (delta < 0.045) break;
    }
    points +=
      (i ? "L" : "M") +
      (a.x + r * dx).toFixed(2) +
      " " +
      (a.y + r * dy).toFixed(2);
  }
  return points + "Z";
}
const focus = (el) => el?.focus({ preventScroll: true });
const field = "input,textarea,select,[contenteditable=true]";
const focusable =
  'button:enabled,input:enabled,textarea:enabled,select:enabled,a[href],[tabindex="0"]';
const remember = (el, keys) => {
  const values = keys.map((key) => el.getAttribute(key));
  return () =>
    keys.forEach((key, i) =>
      values[i] === null
        ? el.removeAttribute(key)
        : el.setAttribute(key, values[i]),
    );
};
const controllers = new WeakMap();
export class Flow {
  constructor(
    node,
    {
      speed = 22,
      bounce = 0.8,
      neck = 1,
      side = "auto",
      align = "auto",
      inset = 8,
      onChange,
    } = {},
  ) {
    if (controllers.has(node)) throw Error("Flow already attached");
    this.root = node;
    this.key = node.querySelector(":scope > [data-flow-key]");
    this.panel = node.querySelector(":scope > [data-flow-panel]");
    const { key, panel } = this;
    if (!key || !panel)
      throw Error("Expected sibling [data-flow-key] and [data-flow-panel]");
    if (![speed, bounce, neck, inset].every(Number.isFinite))
      throw new TypeError("Expected finite motion options");
    this.opts = {
      speed: cap(speed, 8, 42),
      bounce: cap(bounce, 0.3, 1),
      neck: cap(neck, 0, 3),
      inset: Math.max(0, inset),
      side,
      align,
      onChange,
    };
    this.resetKey = remember(key, ["style", "aria-controls", "aria-expanded"]);
    this.resetPanel = remember(panel, ["style", "inert", "id", "aria-hidden"]);
    this.unlisten = new AbortController();
    this.p = new Spring();
    this.sag = new Spring();
    this.lift = new Spring();
    this.direction = new Spring();
    this.open = false;
    if (!panel.id) {
      let id;
      do {
        id = "tma-flow-" + ++seq;
      } while (document.getElementById(id));
      panel.id = id;
    }
    key.setAttribute("aria-controls", panel.id);
    key.setAttribute("aria-expanded", "false");
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
    const skin = (this.skin = document.createElement("div"));
    skin.setAttribute("data-flow-skin", "");
    skin.setAttribute("aria-hidden", "true");
    // A clip alone can let the rectangular backdrop sampling area paint
    // outside the silhouette in accelerated Chrome. Mask the filtered layer
    // with the same live contour. Keep a plain clip for older WebViews.
    let maskId;
    do {
      maskId = "tma-flow-mask-" + ++seq;
    } while (document.getElementById(maskId));
    skin.innerHTML =
      '<svg aria-hidden="true"><path/><defs><mask maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><path fill="white"/></mask></defs></svg><i></i>';
    this.shadow = skin.querySelector("svg > path");
    this.mask = skin.querySelector("mask > path");
    this.mask.parentNode.id = maskId;
    this.glass = skin.lastElementChild;
    this.glass.style.setProperty("--flow-mask", "url(#" + maskId + ")");
    node.prepend(skin);
    const listen = (el, name, fn, opts = {}) =>
      el.addEventListener(name, fn, { ...opts, signal: this.unlisten.signal });
    // Let the browser distinguish a tap from a pan on scrolling rows.
    const tap = node.dataset.flow === "tap";
    if (!tap) listen(key, "pointerdown", (e) => this.begin(e));
    listen(key, "click", (e) => {
      e.preventDefault();
      if (tap || !e.detail) {
        this.turn(!this.open);
        if (this.open) this.focusFirst();
      }
    });
    listen(node, "keydown", (e) => this.navigate(e));
    // WebKit can focus a tabindex=-1 section on mouse down, closing the
    // panel before the tapped choice receives its native click.
    listen(panel, "mousedown", (e) => {
      if (e.button === 0 && e.target.closest("button:enabled")) e.preventDefault();
    });
    listen(node, "focusout", (e) => {
      if (this.open && e.relatedTarget && !node.contains(e.relatedTarget))
        this.turn(false, false);
    });
    listen(panel, "click", (e) => {
      if (!this.open || this.gesture) return;
      const btn = e.target.closest("button:enabled");
      if (
        btn?.matches("[data-flow-choice],[data-flow-close],[data-flow-confirm]")
      )
        this.turn(false);
    });
    this.observer = new ResizeObserver(() => {
      if (this.open && !this.measure()) this.turn(false, false);
    });
    this.observer.observe(key);
    this.observer.observe(panel);
    const bounds = node.closest("[data-flow-bounds]");
    if (bounds) this.observer.observe(bounds);
    controllers.set(node, this);
  }

  measure() {
    const { root, key, panel, opts } = this;
    // Key transforms must never feed back into the next layout measurement.
    const base = root.getBoundingClientRect();
    const a = {
      left: base.left + root.clientLeft + key.offsetLeft,
      top: base.top + root.clientTop + key.offsetTop,
      width: key.offsetWidth,
      height: key.offsetHeight,
    };
    a.right = a.left + a.width;
    a.bottom = a.top + a.height;
    if (!a.width || !a.height) return false;
    const clip = root.closest("[data-flow-bounds]")?.getBoundingClientRect();
    const vv = window.visualViewport;
    const x0 = vv?.offsetLeft || 0,
      y0 = vv?.offsetTop || 0;
    const l = Math.max(clip?.left ?? 0, x0) + opts.inset;
    const t = Math.max(clip?.top ?? 0, y0) + opts.inset;
    const r =
      Math.min(clip?.right ?? innerWidth, x0 + (vv?.width || innerWidth)) -
      opts.inset;
    const b =
      Math.min(clip?.bottom ?? innerHeight, y0 + (vv?.height || innerHeight)) -
      opts.inset;
    const bx = base.left + root.clientLeft,
      by = base.top + root.clientTop;
    panel.style.maxWidth = Math.max(1, r - l) + "px";
    const up =
      opts.side === "up" ||
      (opts.side === "auto" &&
        b - a.top < Math.min(panel.scrollHeight, a.bottom - t));
    const left =
      opts.align === "end" ||
      (opts.align === "auto" && a.left + a.right > l + r);
    panel.style.maxHeight =
      Math.max(a.height, up ? a.bottom - t : b - a.top) + "px";
    const w = panel.offsetWidth,
      h = panel.offsetHeight;
    const x = cap(left ? a.right - w : a.left, l, Math.max(l, r - w)) - bx;
    const y = cap(up ? a.bottom - h : a.top, t, Math.max(t, b - h)) - by;
    panel.style.left = x + "px";
    panel.style.top = y + "px";
    const radius = parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0;
    this.a = {
      x: a.left + a.width / 2 - bx,
      y: a.top + a.height / 2 - by,
      w: a.width,
      h: a.height,
      r: Math.min(a.width, a.height) / 2,
    };
    this.b = {
      x: x + w / 2,
      y: y + h / 2,
      w,
      h,
      r: Math.min(w / 2, h / 2, radius),
    };
    this.origin = { x: bx + x, y: by + y };
    this.small = !!root.closest(
      '[data-tma-quality="3"],[data-tma-quality="4"]',
    );
    if (!active.has(this) && root.dataset.flowState === "open") this.rest();
    return true;
  }

  turn(on, restore = true) {
    if (this.disposed || this.open === !!on) return;
    if (on) {
      if (this.key.disabled || !this.key.getClientRects().length) return;
      current?.turn(false, false);
      this.root.dataset.flowState = "opening";
      this.panel.inert = false;
      this.panel.removeAttribute("aria-hidden");
      this.panel.scrollTop = 0;
      this.measure();
      current = this;
      this.session = new AbortController();
      const opts = { signal: this.session.signal, capture: true };
      document.addEventListener(
        "pointerdown",
        (e) => {
          if (!this.root.contains(e.target)) this.turn(false, false);
        },
        opts,
      );
      document.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "Escape" && !e.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            this.turn(false);
          }
        },
        opts,
      );
      const reflow = () => {
        if (this.open && !this.measure()) this.turn(false, false);
      };
      window.addEventListener("resize", reflow, opts);
      window.visualViewport?.addEventListener("resize", reflow, opts);
      window.visualViewport?.addEventListener("scroll", reflow, opts);
      document.addEventListener(
        "scroll",
        (e) => {
          if (!this.panel.contains(e.target)) reflow();
        },
        { ...opts, passive: true },
      );
      window.addEventListener("blur", () => this.turn(false, false), {
        signal: this.session.signal,
      });
      document.addEventListener(
        "visibilitychange",
        () => {
          if (document.hidden) this.turn(false, false);
        },
        opts,
      );
      reduced.addEventListener?.("change", () => this.finish(), opts);
    } else {
      this.session?.abort();
      this.resetGesture(true);
      this.panel.dispatchEvent(new Event("flowdismiss"));
      if (current === this) current = null;
      this.open = false;
      this.root.dataset.flowState = "closing";
      if (restore && this.root.isConnected) focus(this.key);
      else if (this.panel.contains(document.activeElement))
        document.activeElement.blur();
      this.panel.inert = true;
      this.panel.setAttribute("aria-hidden", "true");
    }
    this.open = !!on;
    this.key.setAttribute("aria-expanded", String(this.open));
    if (
      reduced.matches ||
      document.hidden ||
      !this.a ||
      !CSS.supports("clip-path", 'path("M0 0L1 0L1 1Z")')
    )
      this.finish();
    else {
      this.paint();
      schedule(this);
    }
    this.opts.onChange?.(this.open);
  }

  frame(dt) {
    if (reduced.matches || !this.root.isConnected) {
      this.finish();
      return true;
    }
    const {
      p,
      sag,
      lift,
      direction,
      open,
      opts: { speed, bounce },
    } = this;
    const target = Number(open);
    const n = Math.max(1, Math.ceil(dt * 240)),
      step = dt / n;
    for (let i = 0; i < n; ++i) {
      p.step(
        target,
        step,
        open ? speed : speed * 0.62,
        open ? bounce : Math.min(1, bounce + 0.03),
      );
      direction.step(target, step, 42, 1);
      const drag = open ? 1.9 * p.v : -0.9 * p.v * cap(p.x) ** 1.6;
      sag.step(cap(drag / speed), step, open ? 45 : 70, 1);
      lift.step(open ? 0 : (1.6 * p.v) / speed, step, 26, 0.8);
    }
    if (
      p.near(target) &&
      direction.near(target) &&
      sag.near(0) &&
      lift.near(0)
    ) {
      this.finish();
      return true;
    }
    this.paint();
    return false;
  }
  finish() {
    stop(this);
    this.p.snap(+this.open);
    this.direction.snap(+this.open);
    this.sag.snap(0);
    this.lift.snap(0);
    this.rest();
  }
  rest() {
    if (this.open) {
      this.root.dataset.flowState = "open";
      const { x, y, w, h } = this.b;
      this.place(x - w / 2, y - h / 2, w, h);
    } else delete this.root.dataset.flowState;
    this.glass.style.clipPath = "";
    for (const node of [this.key, this.panel]) {
      node.style.opacity = "";
      node.style.filter = "";
      node.style.transform = "";
    }
  }
  place(x, y, w, h) {
    Object.assign(this.skin.style, {
      left: x + "px",
      top: y + "px",
      width: w + "px",
      height: h + "px",
    });
  }
  paint() {
    const { a, b, key, panel, opts } = this;
    // Keep a small amount of spring overshoot without pushing content offscreen.
    const u = cap(this.p.x, 0, 1.055),
      q = cap(u),
      opening = cap(this.direction.x);
    const w = lerp(0.85 * a.r, b.w, u),
      h = lerp(0.85 * a.r, b.h, u);
    const x = lerp(a.x, b.x, u),
      y = lerp(a.y, b.y, u);
    const sign = b.y < a.y ? -1 : 1,
      dy = Math.abs(b.y - a.y);
    const tailY = lerp(a.y, b.y, 0.37 * q);
    const sag = cap(
      this.sag.x * dy,
      0,
      Math.max(0, h / 2 - Math.abs(y - tailY)),
    );
    const size = 1 - 0.34 * q;
    const tail = {
      x: lerp(a.x, b.x, 0.37 * q),
      y: tailY + sign * this.lift.x * a.r,
      w: a.w * size,
      h: a.h * size,
      r: a.r * size,
    };
    const drop = {
      x,
      y: y + sign * sag,
      w,
      h,
      r: Math.min(b.r + sag, w / 2, h / 2),
    };
    const join =
      opts.neck *
      a.r *
      1.2 *
      cap(q / (0.05 * Math.max(1, opts.neck))) *
      cap((1 - q) / 0.45);
    // Keep the filter bounded to this popover. Compute the path in local coordinates.
    const padding = Math.ceil(join * 0.25) + 2;
    const left = Math.min(drop.x - w / 2, tail.x - tail.w / 2) - padding;
    const top = Math.min(drop.y - h / 2, tail.y - tail.h / 2) - padding;
    this.place(
      left,
      top,
      Math.max(drop.x + w / 2, tail.x + tail.w / 2) + padding - left,
      Math.max(drop.y + h / 2, tail.y + tail.h / 2) + padding - top,
    );
    key.style.transform =
      "translate(" +
      (tail.x - a.x) +
      "px," +
      (tail.y - a.y) +
      "px) scale(" +
      size +
      ")";
    key.style.opacity = lerp((1 - q) ** 0.6, 1 - cap(q / 0.2), opening);
    // Text disappears before the returning lobe can squash the glyphs.
    const alpha = lerp(cap((q - 0.77) / 0.2), cap((q - 0.3) / 0.7), opening);
    panel.style.opacity = alpha;
    panel.style.filter =
      this.small || alpha < 0.01 || alpha > 0.98
        ? ""
        : "blur(" + 7 * (1 - alpha) + "px)";
    panel.style.transform =
      "translate(" +
      (drop.x - b.x) +
      "px," +
      (drop.y - b.y) +
      "px) scale(" +
      w / b.w +
      "," +
      h / b.h +
      ")";
    drop.x -= left;
    drop.y -= top;
    tail.x -= left;
    tail.y -= top;
    const path = outline(drop, tail, join, this.small ? 2 : 1);
    this.shadow.setAttribute("d", path);
    this.mask.setAttribute("d", path);
    this.glass.style.clipPath = 'path("' + path + '")';
  }

  // Some touch browsers retarget the mouse sequence to a newly revealed row.
  // Stop that one sequence, never the next genuine press or keyboard activation.
  guardRelease(e) {
    this.guard?.abort();
    const guard = (this.guard = new AbortController());
    const opts = { capture: true, signal: guard.signal };
    const clear = () => guard.abort();
    const block = (next) => {
      if (
        !next.isTrusted ||
        !next.detail ||
        Math.hypot(next.clientX - e.clientX, next.clientY - e.clientY) > 16
      )
        return;
      next.preventDefault();
      next.stopImmediatePropagation();
      if (next.type === "click") clear();
    };
    for (const name of ["mousedown", "mouseup", "click"])
      document.addEventListener(name, block, opts);
    document.addEventListener("pointerdown", clear, opts);
    const timeout = setTimeout(clear, 480);
    guard.signal.addEventListener("abort", () => clearTimeout(timeout), {
      once: true,
    });
  }
  begin(e) {
    if (
      this.disposed ||
      !e.isPrimary ||
      e.button !== 0 ||
      this.open ||
      this.gesture
    )
      return;
    const { key, panel } = this;
    e.preventDefault();
    key.setPointerCapture(e.pointerId);
    this.turn(true);
    if (!this.open) return;
    const range = panel.querySelector(
      'input[type="range"][data-flow-range]:enabled',
    );
    // WebKit can retarget pointerup after the trigger becomes transparent.
    // The short-lived listeners follow exactly one pointer across both surfaces.
    const tracking = new AbortController();
    const options = { capture: true, signal: tracking.signal };
    this.gesture = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      range,
      width: range?.clientWidth || 1,
      value: range?.value,
      sign: range && getComputedStyle(range).direction === "rtl" ? -1 : 1,
      tracking,
    };
    document.addEventListener(
      "pointermove",
      (event) => this.move(event),
      options,
    );
    document.addEventListener(
      "pointerup",
      (event) => this.release(event),
      options,
    );
    for (const type of ["pointercancel", "lostpointercapture"])
      document.addEventListener(
        type,
        (event) => {
          if (this.gesture?.id === event.pointerId) this.turn(false);
        },
        options,
      );
  }
  mark(button) {
    if (this.hot === button) return;
    this.hot?.removeAttribute("data-flow-hot");
    this.hot = button;
    if (button) button.setAttribute("data-flow-hot", "");
  }
  move(e) {
    const g = this.gesture;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) < 8) return;
    g.moved = true;
    if (g.range) {
      const input = g.range,
        min = input.min === "" ? 0 : Number(input.min),
        max = input.max === "" ? 100 : Number(input.max);
      const next = +g.value + (dx * (max - min) * g.sign) / g.width;
      const before = input.value;
      input.value = String(cap(next, min, max));
      if (input.value !== before)
        input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(
        new CustomEvent("flowrange", {
          detail: {
            active: true,
            overflow:
              ((next - cap(next, min, max)) * g.width) / (max - min || 1),
          },
        }),
      );
      return;
    }
    const hit = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("button[data-flow-choice]:enabled:not([data-flow-confirm])");
    this.mark(
      hit && this.panel.contains(hit) && (this.p.x > 0.3 || reduced.matches)
        ? hit
        : null,
    );
  }
  resetGesture(cancel) {
    const g = this.gesture;
    this.gesture = null;
    this.mark(null);
    if (!g) return;
    g.tracking.abort();
    if (g.range && g.moved)
      g.range.dispatchEvent(
        new CustomEvent("flowrange", { detail: { active: false } }),
      );
    if (this.key.hasPointerCapture(g.id)) this.key.releasePointerCapture(g.id);
    if (cancel && g.range && g.range.value !== g.value) {
      g.range.value = g.value;
      g.range.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }
  release(e) {
    const g = this.gesture;
    if (!g || g.id !== e.pointerId) return;
    this.guardRelease(e);
    this.move(e);
    const choice = this.hot;
    this.resetGesture(false);
    if (choice) {
      choice.click();
      return;
    }
    if (g.range && g.moved) {
      if (g.range.value !== g.value)
        g.range.dispatchEvent(new Event("change", { bubbles: true }));
      this.turn(false);
      return;
    }
    if (
      g.moved &&
      !this.panel.contains(document.elementFromPoint(e.clientX, e.clientY))
    ) {
      this.turn(false);
      return;
    }
    const input = this.panel.querySelector("[data-flow-focus]:enabled");
    focus(input || this.key);
  }
  controls() {
    return Array.from(this.panel.querySelectorAll(focusable)).filter(
      (node) => node.getClientRects().length,
    );
  }
  focusFirst() {
    focus(
      this.panel.querySelector("[data-flow-focus]:enabled") ||
        this.controls()[0],
    );
  }
  navigate(e) {
    if (
      e.isComposing ||
      e.target.matches(field) ||
      !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)
    )
      return;
    e.preventDefault();
    if (!this.open) this.turn(true);
    const list = this.controls(),
      index = list.indexOf(document.activeElement),
      n = list.length;
    if (!n) return;
    const i =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? n - 1
          : e.key === "ArrowDown"
            ? (index + 1) % n
            : index < 0
              ? n - 1
              : (index + n - 1) % n;
    list[i].focus();
  }
  destroy() {
    if (this.disposed) return;
    this.turn(false, false);
    this.disposed = true;
    this.guard?.abort();
    stop(this);
    this.observer.disconnect();
    this.unlisten.abort();
    this.skin.remove();
    delete this.root.dataset.flowState;
    this.resetKey();
    this.resetPanel();
    controllers.delete(this.root);
  }
}
export function closeActiveFlow() {
  if (!current) return false;
  current.turn(false);
  return true;
}
