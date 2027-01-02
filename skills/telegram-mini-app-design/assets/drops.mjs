// Elastic material for a short, horizontal group of native controls.
// Filter the colored silhouettes only. Refraction is an optional renderer.
const bindings = new WeakMap();
let nextFilter = 0;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const spring = () => ({ value: 0, speed: 0, target: 0 });

// Closed-form underdamped motion. Stop on the exact target, even while held.
function step(s, dt, frequency, damping) {
  const offset = s.value - s.target;
  const drag = frequency * damping;
  const wave = frequency * Math.sqrt(1 - damping * damping);
  const a = Math.exp(-drag * dt),
    c = Math.cos(wave * dt),
    h = Math.sin(wave * dt) / wave;
  s.value = s.target + a * (offset * c + (s.speed + drag * offset) * h);
  s.speed =
    a * (s.speed * c - (drag * s.speed + frequency * frequency * offset) * h);
  if (Math.abs(s.value - s.target) > 0.002 || Math.abs(s.speed) > 0.04)
    return true;
  s.value = s.target;
  s.speed = 0;
  return false;
}

function colorLayer(root, nodes) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs, parent) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent?.append(el);
    return el;
  };
  let id;
  do {
    id = "tma-drops-" + ++nextFilter;
  } while (document.getElementById(id));
  const defs = svg("svg", {
    "data-drops-defs": "",
    "aria-hidden": "true",
    width: 0,
    height: 0,
  });
  const filter = svg(
    "filter",
    {
      id,
      x: "-25%",
      y: "-50%",
      width: "150%",
      height: "200%",
      "color-interpolation-filters": "sRGB",
    },
    defs,
  );
  const blur = svg("feGaussianBlur", {}, filter);
  const threshold = svg("feColorMatrix", {}, filter);
  const layer = document.createElement("div");
  layer.setAttribute("data-drops-layer", "");
  layer.setAttribute("aria-hidden", "true");
  const skins = nodes.map(() => layer.appendChild(document.createElement("i")));
  root.prepend(defs, layer);
  return {
    configure(radius, gain) {
      blur.setAttribute("stdDeviation", radius);
      threshold.setAttribute(
        "values",
        `1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${gain} ${(1 - gain) / 2}`,
      );
      // Rebind after changing a live filter in WebKit.
      layer.style.filter = "none";
      void layer.offsetWidth;
      layer.style.filter = `url(#${id})`;
    },
    resize() {
      const colors = nodes.map(({ el }) => {
        const css = getComputedStyle(el);
        return (
          css.getPropertyValue("--drop-color").trim() ||
          css.getPropertyValue("--drop-base").trim()
        );
      });
      skins.forEach((skin, i) => {
        const { box, el } = nodes[i];
        skin.style.width = box.w + "px";
        skin.style.height = box.h + "px";
        // Opacity near the filter threshold would erase disabled buttons.
        skin.style.backgroundColor = el.matches(":disabled")
          ? "#77777c"
          : colors[i];
      });
    },
    draw(parts) {
      skins.forEach((skin, i) => {
        const { x, y, w, h, light } = parts[i],
          box = nodes[i].box;
        skin.style.transform = `translate(${x - box.w / 2}px,${y - box.h / 2}px) scale(${w / box.w},${h / box.h})`;
        skin.style.filter = light > 0 ? `brightness(${1 + 0.2 * light})` : "";
      });
    },
    destroy() {
      layer.remove();
      defs.remove();
    },
  };
}

// WebKit can still synthesize a click on the previous capture owner after
// unmount. Guard only this pointer sequence, including native form submits.
function cancelPendingClick({ node, id }) {
  const guard = new AbortController();
  const options = { capture: true, signal: guard.signal };
  const clear = () => {
    guard.abort();
    clearTimeout(timeout);
  };
  const timeout = setTimeout(clear, 30000);
  window.addEventListener("pointerdown", clear, options);
  window.addEventListener(
    "pointercancel",
    (e) => {
      if (e.pointerId === id) clear();
    },
    options,
  );
  window.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerId === id) setTimeout(clear, 350);
    },
    options,
  );
  window.addEventListener(
    "click",
    (e) => {
      if (e.detail && node.el.contains(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        clear();
      }
    },
    options,
  );
}

export function bindDrops(root, options = {}) {
  if (bindings.has(root)) throw new Error("Drops already bound");
  const mode = root.dataset.drops;
  const elements = [
    ...root.querySelectorAll(":scope > button,:scope > [data-drop-fixed]"),
  ];
  if (mode === undefined || elements.length < 2 || elements.length > 6)
    throw new TypeError("Use data-drops with two to six direct controls");
  const { image, createGlass } = options;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const solid = matchMedia(
    "(forced-colors: active), (prefers-reduced-transparency: reduce), (prefers-contrast: more)",
  );
  const off = [];
  function listen(el, name, fn, capture = false) {
    el.addEventListener(name, fn, capture);
    off.push(() => el.removeEventListener(name, fn, capture));
  }
  const wrapped = [];
  const nodes = elements.map((el) => {
    const fixed = el.hasAttribute("data-drop-fixed");
    if (!fixed)
      for (const child of [...el.childNodes]) {
        if (child.nodeType !== 3 || !child.textContent.trim()) continue;
        const span = document.createElement("span");
        child.replaceWith(span);
        span.append(child);
        wrapped.push(span);
      }
    return {
      el,
      fixed,
      x: spring(),
      y: spring(),
      press: spring(),
      light: spring(),
      part: { blue: el.hasAttribute("data-drop-blue") },
    };
  });
  const parts = nodes.map((n) => n.part);
  let frame = 0,
    last = 0,
    active = null,
    block = false,
    disposed = false,
    animated = false;
  let renderer = null,
    canvas = null,
    kind = "",
    width = 0,
    height = 0,
    ratio = 1,
    lost = false;
  let blur = 8,
    sharpness = 20;
  function configure(settings = {}) {
    if (disposed) return;
    if (Number.isFinite(settings.blur)) blur = clamp(settings.blur, 1, 16);
    if (Number.isFinite(settings.sharpness))
      sharpness = clamp(settings.sharpness, 2, 40);
    renderer?.configure?.(blur, sharpness);
  }
  function render() {
    if (!renderer) return;
    for (const n of nodes) {
      const { x, y, press, light, box, part } = n;
      const side = Math.max(box.w, box.h);
      const grow = 1 + (17 * press.value) / side;
      const stretch = Math.sqrt(
        (side * grow + 1.5 * Math.abs(x.value)) /
          (side * grow + 1.5 * Math.abs(y.value)),
      );
      const shift = part.x !== box.x + x.value || part.y !== box.y + y.value;
      part.x = box.x + x.value;
      part.y = box.y + y.value;
      part.w = box.w * grow * stretch;
      part.h = (box.h * grow) / stretch;
      part.light = clamp(light.value, 0, 1);
      if (!n.fixed && shift) {
        for (const [key, value] of [
          ["--drop-x", x.value],
          ["--drop-y", y.value],
        ]) {
          if (value) n.el.style.setProperty(key, value.toFixed(2) + "px");
          else n.el.style.removeProperty(key);
        }
      }
    }
    renderer.draw(parts);
  }
  function tick(now) {
    frame = 0;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    let moving = false;
    for (const n of nodes) {
      if (n.fixed) continue;
      const held = n.press.target === 1;
      if (!held && !n.x.value && !n.y.value && !n.press.value && !n.light.value)
        continue;
      for (const s of [n.x, n.y, n.press])
        if (step(s, dt, held ? 26 : 15.7, held ? 0.63 : 0.37)) moving = true;
      if (step(n.light, dt, held ? 60 : 16, 0.99)) moving = true;
    }
    render();
    if (moving) frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (frame || !animated || disposed || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function release(cancel = false) {
    if (!active) return;
    const { node: n, id, far } = active;
    active = null;
    block = cancel || far;
    if (n.el.hasPointerCapture(id)) n.el.releasePointerCapture(id);
    for (const s of [n.x, n.y, n.press, n.light]) s.target = 0;
    wake();
  }
  function stop() {
    release(true);
    cancelAnimationFrame(frame);
    frame = 0;
    for (const n of nodes) {
      for (const s of [n.x, n.y, n.press, n.light])
        s.value = s.speed = s.target = 0;
      n.el.style.removeProperty("--drop-x");
      n.el.style.removeProperty("--drop-y");
    }
  }
  function fallback() {
    renderer?.destroy();
    renderer = null;
    kind = "";
    root.removeAttribute("data-drops-renderer");
    if (canvas) canvas.hidden = true;
  }
  function refresh() {
    if (disposed) return;
    const r = root.getBoundingClientRect();
    const level = Number(
      root.closest("[data-tma-quality]")?.dataset.tmaQuality || 0,
    );
    if (!r.width || !r.height || document.hidden) {
      animated = false;
      stop();
      return;
    }
    const boxes = nodes.map((n) => n.el.getBoundingClientRect());
    if (
      level >= 4 ||
      solid.matches ||
      boxes.some((b) => !b.width || !b.height)
    ) {
      stop();
      animated = false;
      fallback();
      return;
    }
    animated = !reduced.matches;
    if (!animated || (active && active.node.el.matches(":disabled"))) stop();
    width = root.clientWidth;
    height = root.clientHeight;
    ratio =
      Math.min(window.devicePixelRatio || 1, 2.5) * (level >= 2 ? 0.75 : 1);
    const sx = root.offsetWidth / r.width,
      sy = root.offsetHeight / r.height;
    nodes.forEach((n, i) => {
      n.part.blue = n.el.hasAttribute("data-drop-blue");
      const b = boxes[i],
        w = b.width * sx,
        h = b.height * sy;
      n.box = {
        x: (b.left - r.left) * sx - root.clientLeft + w / 2,
        y: (b.top - r.top) * sy - root.clientTop + h / 2,
        w,
        h,
      };
    });
    const glass =
      level < 3 &&
      createGlass &&
      !lost &&
      (mode === "story" ||
        (mode === "glass" && image?.complete && image.naturalWidth));
    if (glass) {
      try {
        if (kind !== "glass") {
          fallback();
          if (!canvas) {
            canvas = document.createElement("canvas");
            canvas.setAttribute("data-drops-layer", "");
            canvas.setAttribute("aria-hidden", "true");
            root.prepend(canvas);
            listen(canvas, "webglcontextlost", (e) => {
              e.preventDefault();
              lost = true;
              refresh();
            });
            listen(canvas, "webglcontextrestored", () => {
              lost = false;
              refresh();
            });
          }
          canvas.hidden = false;
          renderer = createGlass(canvas, image, mode);
          kind = "glass";
        }
        renderer.resize(width, height, ratio);
        render();
        root.dataset.dropsRenderer = "glass";
        return;
      } catch {
        fallback();
      }
    }
    if (kind !== "svg") {
      fallback();
      renderer = colorLayer(root, nodes);
      kind = "svg";
      configure();
    }
    renderer.resize();
    render();
    root.dataset.dropsRenderer = kind;
  }

  function down(e) {
    if (e.button !== 0 || !e.isPrimary || active) return;
    block = false;
    const n = nodes.find((k) => !k.fixed && k.el.contains(e.target));
    if (!n || n.el.matches(":disabled")) return;
    active = {
      node: n,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      far: false,
    };
    try {
      n.el.setPointerCapture(e.pointerId);
    } catch {
      active = null;
      return;
    }
    if (animated) {
      n.press.target = n.light.target = 1;
      wake();
    }
  }
  function move(e) {
    if (!active || e.pointerId !== active.id) return;
    const dx = e.clientX - active.x,
      dy = e.clientY - active.y;
    if (Math.hypot(dx, dy) > 8) active.far = true;
    if (!animated) return;
    const { x, y, box } = active.node;
    const pull = (distance, center, extent, limit) => {
      const room =
        distance < 0 ? center - extent / 2 : limit - center - extent / 2;
      return (
        Math.sign(distance) *
        Math.min(
          Math.max(4, room - 12),
          20 * Math.tanh(Math.abs(distance) / 330),
        )
      );
    };
    x.target = pull(dx, box.x, box.w, width);
    y.target = pull(dy, box.y, box.h, height);
    wake();
  }
  listen(root, "pointerdown", down);
  listen(root, "pointermove", move);
  listen(root, "pointerup", (e) => {
    if (active && e.pointerId === active.id) {
      move(e);
      release();
    }
  });
  for (const name of ["pointercancel", "lostpointercapture"])
    listen(root, name, (e) => {
      if (active && active.id === e.pointerId) release(true);
    });
  listen(
    root,
    "click",
    (e) => {
      if (
        block &&
        e.detail &&
        nodes.some((n) => !n.fixed && n.el.contains(e.target))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  listen(window, "blur", () => {
    stop();
    render();
  });
  listen(document, "visibilitychange", refresh);
  listen(window, "resize", refresh);
  listen(reduced, "change", refresh);
  listen(solid, "change", refresh);
  if (image)
    for (const event of ["load", "error"]) listen(image, event, refresh);
  const size = new ResizeObserver(refresh);
  const attrs = new MutationObserver(refresh);
  size.observe(root);
  if (image) size.observe(image);
  for (const n of nodes) {
    size.observe(n.el);
    attrs.observe(n.el, {
      attributes: true,
      attributeFilter: ["disabled", "class", "data-drop-blue"],
    });
  }
  for (let parent = root; parent; parent = parent.parentElement)
    attrs.observe(parent, {
      attributes: true,
      attributeFilter: ["data-tma-quality", "data-theme", "class", "dir"],
    });
  function destroy() {
    if (disposed) return;
    disposed = true;
    if (active) cancelPendingClick(active);
    off.forEach((f) => f());
    attrs.disconnect();
    size.disconnect();
    stop();
    fallback();
    canvas?.remove();
    for (const span of wrapped)
      if (span.parentElement) span.replaceWith(...span.childNodes);
    bindings.delete(root);
  }
  const api = { configure, refresh, destroy };
  bindings.set(root, api);
  configure(options);
  refresh();
  return api;
}
