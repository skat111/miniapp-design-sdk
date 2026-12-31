// Vertical reflow for a bounded list. Sample the current visual position
// before cancelling our animations so a second change can interrupt the first.
const running = new WeakMap();

function settle(list) {
  const flight = running.get(list);
  if (!flight) return;
  const { effects, anchor } = flight;
  if (anchor) {
    list.removeAttribute("data-check-glide");
    anchor.removeAttribute("data-check-travel");
  }
  running.delete(list);
  for (const effect of effects) effect.cancel();
}

export function glide(list, change, anchor) {
  const quiet =
    document.hidden ||
    !list.animate ||
    list.closest('[data-tma-quality="4"]') ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (quiet) {
    settle(list);
    return change();
  }
  const rows = [...list.children];
  const before = rows.map((row) => row.getBoundingClientRect().top);
  settle(list);
  const result = change();
  const shifts = rows.map((row, i) =>
    row.parentElement === list
      ? before[i] - row.getBoundingClientRect().top
      : 0,
  );
  const effects = new Set();
  for (const [i, dy] of shifts.entries()) {
    if (Math.abs(dy) < 0.25) continue;
    const animation = rows[i].animate(
      [
        { transform: "translateY(" + dy + "px)" },
        { transform: "translateY(0px)" },
      ],
      { duration: 320, easing: "ease", composite: "add" },
    );
    effects.add(animation);
    animation.onfinish = animation.oncancel = () => {
      effects.delete(animation);
      if (!effects.size && running.get(list)?.effects === effects) settle(list);
    };
  }
  if (effects.size) {
    running.set(list, { effects, anchor });
    if (anchor) {
      list.setAttribute("data-check-glide", "");
      anchor.setAttribute("data-check-travel", "");
    }
  }
  return result;
}

export function bindChecklist(
  list,
  { storageKey, moveCompleted = true, onChange, onStorageError } = {},
) {
  const original = [...list.children];
  const fields = new Map(),
    ids = new Set();
  for (const row of original) {
    const id = row.dataset.id;
    const field = row.querySelector('input[type="checkbox"]');
    if (!field || !id || ids.has(id))
      throw new TypeError(
        "Each checklist row needs a unique data-id and a checkbox",
      );
    fields.set(row, field);
    ids.add(id);
  }
  const initial = original
    .filter((r) => fields.get(r).checked)
    .map((r) => r.dataset.id);
  let done = [],
    dead = false;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const stop = () => settle(list);
  function order() {
    if (!moveCompleted) return original;
    const ranks = new Map(done.map((id, i) => [id, i]));
    const active = [],
      complete = [];
    for (const row of original) {
      const index = ranks.get(row.dataset.id);
      if (index === undefined) active.push(row);
      else complete[index] = row;
    }
    return active.concat(complete);
  }
  function persist() {
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(done));
      } catch (error) {
        onStorageError?.(error);
      }
    }
  }
  function apply(values, animate, anchor) {
    done = [...new Set(values.filter((id) => ids.has(id)))];
    const wanted = order();
    const update = () => {
      const checked = new Set(done);
      for (const row of original) {
        const input = fields.get(row);
        const value = checked.has(row.dataset.id);
        if (input.checked !== value) input.checked = value;
      }
      if (!moveCompleted) return;
      if (anchor) {
        // Keep the toggled input mounted. This preserves focus and its two CSS strokes.
        const current = [...list.children];
        const from = current.indexOf(anchor),
          to = wanted.indexOf(anchor);
        if (from < to) anchor.before(...current.slice(from + 1, to + 1));
        else if (from > to) anchor.after(...current.slice(to, from));
      } else {
        const focus = list.contains(document.activeElement)
          ? document.activeElement
          : null;
        wanted.forEach((row, i) => {
          if (list.children[i] !== row)
            list.insertBefore(row, list.children[i] || null);
        });
        if (focus && focus !== document.activeElement)
          focus.focus({ preventScroll: true });
      }
    };
    if (animate && moveCompleted) glide(list, update, anchor);
    else {
      stop();
      update();
    }
  }
  function restore() {
    if (dead) return;
    let values = initial;
    if (storageKey) {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (Array.isArray(saved)) values = saved;
      } catch (error) {
        onStorageError?.(error);
      }
    }
    apply(values, false);
  }
  function changed(event) {
    const input = event.target;
    const row = input.closest("li");
    if (!row || fields.get(row) !== input || input.disabled) return;
    const previous = done.slice();
    const id = row.dataset.id;
    const next = done.filter((value) => value !== id);
    if (input.checked) next.unshift(id);
    apply(next, true, row);
    persist();
    onChange?.({
      id,
      checked: input.checked,
      previous,
      completed: done.slice(),
    });
  }
  function reset(event) {
    queueMicrotask(() => {
      if (!dead && !event.defaultPrevented) {
        apply(
          original
            .filter((row) => fields.get(row).checked)
            .map((row) => row.dataset.id),
          false,
        );
        persist();
      }
    });
  }
  const form = list.closest("form");
  restore();
  list.addEventListener("change", changed);
  form?.addEventListener("reset", reset);
  motion.addEventListener("change", stop);
  document.addEventListener("visibilitychange", stop);
  return {
    restore,
    completed: () => done.slice(),
    setCompleted(values, { animate = true } = {}) {
      if (dead) return;
      apply(values, animate);
      persist();
    },
    destroy() {
      dead = true;
      stop();
      list.removeEventListener("change", changed);
      form?.removeEventListener("reset", reset);
      motion.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", stop);
    },
  };
}
