// One delegated listener per list. The overlay and its listeners live only while open.
const contextRow = "[data-context-row]";
const contextKey = "[data-context-key]";
const contextClamp = (v, min, max) => Math.max(min, Math.min(v, max));
export class ContextMenu {
  constructor(list, { items, onSelect, onOpenChange, delay = 420 }) {
    this.list = list;
    this.items = items;
    this.onSelect = onSelect;
    this.onOpenChange = onOpenChange;
    this.delay = contextClamp(delay, 300, 800);
    this.life = new AbortController();
    const opts = { signal: this.life.signal };
    list.addEventListener("pointerdown", (e) => this.begin(e), opts);
    list.addEventListener(
      "click",
      (e) => {
        const key = e.target.closest(contextKey);
        if (!key || e.defaultPrevented) return;
        e.preventDefault();
        this.open(key.closest(contextRow));
      },
      opts,
    );
    list.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
          const row = this.rowFor(e);
          if (row && this.open(row)) e.preventDefault();
        }
      },
      opts,
    );
    list.addEventListener(
      "contextmenu",
      (e) => {
        const row = this.rowFor(e);
        if (!row) return;
        if (this.finger || this.dialog || this.open(row)) e.preventDefault();
      },
      opts,
    );
  }

  rowFor(e) {
    const row = e.target.closest(contextRow);
    const control = e.target.closest(
      "a,button,input,textarea,select,[contenteditable],[data-copy],[role=switch],[data-lens]",
    );
    if (
      !row ||
      (control && !control.matches(contextKey + ",[data-context-main]")) ||
      control?.matches(":disabled,[aria-disabled=true]")
    )
      return null;
    return row;
  }

  begin(e) {
    const row = this.rowFor(e);
    if (
      !row ||
      !e.isPrimary ||
      e.button !== 0 ||
      this.dialog ||
      e.defaultPrevented
    )
      return;
    this.stop();
    const finger = (this.finger = new AbortController());
    const opts = { capture: true, signal: finger.signal };
    const cancel = () => this.close();
    const moved = (ev) =>
      Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 9;
    const timer = setTimeout(() => {
      if (!this.show(row, e.clientX)) this.stop();
    }, this.delay);
    finger.signal.addEventListener("abort", () => clearTimeout(timer), {
      once: true,
    });
    document.addEventListener(
      "pointermove",
      (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        if (!this.dialog) {
          if (moved(ev)) this.stop();
          return;
        }
        if (!this.tracking && !moved(ev)) return;
        this.tracking = true;
        const next = this.hit(ev);
        if (next === this.hover) return;
        this.hover?.removeAttribute("data-hot");
        next?.setAttribute("data-hot", "");
        this.hover = next;
      },
      opts,
    );
    document.addEventListener(
      "pointerup",
      (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const choice = this.tracking || moved(ev) ? this.hit(ev) : null;
        this.stop();
        if (!this.dialog) return;
        this.blockClick();
        if (choice && !choice.hasAttribute("data-confirm")) this.choose(choice);
      },
      opts,
    );
    document.addEventListener(
      "pointercancel",
      (ev) => {
        if (ev.pointerId === e.pointerId) cancel();
      },
      opts,
    );
    document.addEventListener("pointerdown", cancel, opts);
    document.addEventListener(
      "scroll",
      (ev) => {
        if (!this.dialog || !this.dialog.contains(ev.target)) cancel();
      },
      opts,
    );
    window.addEventListener("blur", cancel, { signal: finger.signal });
    document.addEventListener("visibilitychange", cancel, opts);
    // Keep ordinary scrolling available until the hold succeeds.
    if (e.pointerType === "touch")
      row.addEventListener(
        "touchmove",
        (ev) => {
          if (this.dialog && ev.cancelable) ev.preventDefault();
        },
        { ...opts, passive: false },
      );
  }

  stop() {
    this.finger?.abort();
    this.finger = null;
    this.hover?.removeAttribute("data-hot");
    this.hover = null;
    this.tracking = false;
  }
  blockClick() {
    this.guard?.abort();
    const guard = (this.guard = new AbortController());
    const opts = { capture: true, signal: guard.signal };
    const clear = () => guard.abort();
    const timer = setTimeout(clear, 450);
    guard.signal.addEventListener("abort", () => clearTimeout(timer), {
      once: true,
    });
    document.addEventListener("pointerdown", clear, opts);
    document.addEventListener(
      "click",
      (e) => {
        if (!e.detail) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        clear();
      },
      opts,
    );
  }
  hit(e) {
    if (!this.dialog) return null;
    const b = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("[data-context-choice]");
    return this.dialog.contains(b) && !b.disabled ? b : null;
  }

  open(row) {
    this.close();
    return this.show(row);
  }
  show(row, x) {
    if (
      !row?.isConnected ||
      !this.list.contains(row) ||
      this.life.signal.aborted
    )
      return false;
    const key = row.querySelector(contextKey);
    const choices =
      typeof this.items === "function" ? this.items(row) : this.items;
    if (
      !choices?.length ||
      !key ||
      key.matches(":disabled,[aria-disabled=true]")
    )
      return false;
    const box = row.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom <= 0 || box.top >= innerHeight)
      return false;
    const d = document.createElement("dialog");
    if (!d.showModal) return false;
    d.dataset.contextDialog = "";
    if (row.closest('.dark,[data-theme="dark"]')) d.dataset.theme = "dark";
    if (row.closest('[data-tma-quality="3"],[data-tma-quality="4"]'))
      d.dataset.contextLite = "";
    d.setAttribute(
      "aria-label",
      key.getAttribute("aria-label") || key.textContent.trim(),
    );
    const menu = document.createElement("div");
    menu.dataset.contextActions = "";
    for (const entry of choices) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.contextChoice = entry.id;
      b.disabled = !!entry.disabled;
      if (entry.confirm) b.dataset.confirm = "";
      if (entry.icon?.startsWith("#")) {
        const ns = "http://www.w3.org/2000/svg";
        const icon = document.createElementNS(ns, "svg");
        icon.setAttribute("aria-hidden", "true");
        const use = document.createElementNS(ns, "use");
        use.setAttribute("href", entry.icon);
        icon.append(use);
        b.append(icon);
      }
      b.append(document.createTextNode(entry.label));
      menu.append(b);
    }
    const first = menu.querySelector(":enabled");
    if (!first) return false;
    first.autofocus = true;
    d.append(menu);
    const clip = document.createElement("div");
    clip.dataset.contextPreview = "";
    clip.inert = true;
    clip.setAttribute("aria-hidden", "true");
    const copy = row.cloneNode(true);
    copy
      .querySelectorAll(
        "script,iframe,canvas,video,audio,form,input,textarea,select",
      )
      .forEach((el) => el.remove());
    copy.removeAttribute("id");
    copy.removeAttribute("data-context-row");
    copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    copy
      .querySelectorAll("[autofocus]")
      .forEach((el) => el.removeAttribute("autofocus"));
    clip.append(copy);
    d.append(clip);
    document.body.append(d);
    this.dialog = d;
    this.row = row;
    this.key = key;
    this.previous = document.activeElement;
    this.expanded = key.getAttribute("aria-expanded");
    key.setAttribute("aria-expanded", "true");
    d.showModal();
    const width = d.clientWidth,
      height = d.clientHeight;
    const side = 12,
      gap = 10;
    const topInset = Math.max(
      side,
      parseFloat(getComputedStyle(d).paddingTop) || 0,
    );
    const bottomInset = Math.max(
      side,
      parseFloat(getComputedStyle(d).paddingBottom) || 0,
    );
    const available = Math.max(1, height - topInset - bottomInset);
    const preview = available > box.height + gap + 132;
    const bh = preview ? box.height + gap : 0;
    clip.hidden = !preview;
    menu.style.maxHeight = available - bh + "px";
    const mh = menu.offsetHeight;
    const below =
      box.bottom + mh + gap <= height - bottomInset ||
      box.top + box.height / 2 < height / 2;
    const start = contextClamp(
      box.top - (below ? 0 : mh + gap),
      topInset,
      height - bottomInset - bh - mh,
    );
    const left = contextClamp(
      (x ?? box.right - menu.offsetWidth / 2) - menu.offsetWidth / 2,
      side,
      width - side - menu.offsetWidth,
    );
    menu.style.left = left + "px";
    menu.style.top = start + (below ? bh : 0) + "px";
    menu.style.transformOrigin = "center " + (below ? "top" : "bottom");
    if (preview) {
      const y = start + (below ? 0 : mh + gap);
      const w = Math.min(box.width, width - side * 2);
      clip.style.cssText =
        "width:" +
        w +
        "px;height:" +
        box.height +
        "px;left:" +
        contextClamp(box.left, side, width - side - w) +
        "px;top:" +
        y +
        "px;--context-from:" +
        (box.top - y) +
        "px";
    }
    const session = (this.session = new AbortController());
    const opts = { signal: session.signal };
    const dismiss = () => this.close();
    d.addEventListener(
      "click",
      (e) => {
        const b = e.target.closest("[data-context-choice]");
        if (b) this.choose(b);
        else if (e.target === d) dismiss();
      },
      opts,
    );
    d.addEventListener(
      "cancel",
      (e) => {
        e.preventDefault();
        dismiss();
      },
      opts,
    );
    d.addEventListener(
      "keydown",
      (e) => {
        if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const buttons = [...menu.querySelectorAll(":enabled")];
        const i = buttons.indexOf(document.activeElement);
        const n = buttons.length;
        buttons[
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : (i + (e.key === "ArrowUp" ? -1 : 1) + n) % n
        ].focus();
      },
      opts,
    );
    window.addEventListener("resize", dismiss, opts);
    window.addEventListener("pagehide", dismiss, opts);
    document.addEventListener("visibilitychange", dismiss, opts);
    this.onOpenChange?.(true);
    return true;
  }
  choose(b) {
    const row = this.row;
    if (!row || b.disabled) return;
    this.close();
    if (row.isConnected && this.list.contains(row))
      this.onSelect(b.dataset.contextChoice, row);
  }
  close() {
    this.stop();
    if (!this.dialog) return;
    this.session.abort();
    this.dialog.close();
    this.dialog.remove();
    if (this.expanded == null) this.key.removeAttribute("aria-expanded");
    else this.key.setAttribute("aria-expanded", this.expanded);
    const focus =
      this.previous?.isConnected && this.previous !== document.body
        ? this.previous
        : this.key;
    this.dialog = this.row = this.key = this.previous = this.session = null;
    this.onOpenChange?.(false);
    if (focus.isConnected && document.activeElement !== focus)
      focus.focus({ preventScroll: true });
  }
  destroy() {
    this.life.abort();
    this.close();
    this.guard?.abort();
  }
}
