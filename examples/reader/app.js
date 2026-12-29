const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement,
  home = $("#home"),
  query = $("#query"),
  list = $("#books"),
  saved = $("#saved"),
  detail = $("#detail"),
  bar = $("#bar"),
  dockEl = $("#dock");
const host = telegramUI(),
  motion = matchMedia("(prefers-reduced-motion: reduce)");
const perf = observePerformance(root);
const icon = (name, solid = false) =>
  '<svg aria-hidden="true"><use href="#' +
  (solid ? "s" : "") +
  name +
  'Icon"/></svg>';
const heart = (yes) => icon("Heart", yes);
const liked = new Set(),
  reading = new Map();
try {
  const ids = JSON.parse(localStorage.getItem("reader-liked-v1"));
  if (Array.isArray(ids))
    for (const id of ids)
      if (Number.isInteger(id) && stories[id]) liked.add(id);
} catch {}
function rememberLikes() {
  try {
    localStorage.setItem("reader-liked-v1", JSON.stringify([...liked]));
    return true;
  } catch {
    return false;
  }
}
let current = null,
  origin,
  byPlace = false,
  unhook = () => {},
  prefs = { size: 18, bold: false, haptic: false };
try {
  const data = JSON.parse(localStorage.getItem("reader-v1"));
  if (data) {
    if (Number.isInteger(data.size) && data.size >= 14 && data.size <= 26)
      prefs.size = data.size;
    prefs.bold = data.bold === true;
    prefs.haptic = data.haptic === true;
  }
} catch {}
const pulse = haptics(host, () => prefs.haptic);
const toast = undoToast($("#toast"), { dock: dockEl });
const keyboard = keyboardLayout($("#reader"));
const scroll = scrollHeader(list, bar);
function applyTheme(dark) {
  root.classList.toggle("dark", dark);
  const b = $("#theme");
  b.setAttribute("aria-label", dark ? "Белая тема" : "Тёмная тема");
  b.querySelector("use").setAttribute("href", dark ? "#SunIcon" : "#MoonIcon");
  host.syncChrome(dark);
}
applyTheme(host.isDark());
const palette = themeMotion(applyTheme);
host.onTheme((dark) => palette.set(dark));
$("#theme").onclick = (e) => palette.toggle(e.currentTarget);

function cover(book) {
  const { ink, sky, sun, style, id } = book;
  const art = [
    '<path d="M0 65V47h9V33l2-5 2 5v8h7V25l1-17 1 17v16h9v-6h8v9h5V28h6v11h10v26Z"/><path d="M0 70l38-5 22 3v15H0Z"/><path fill="' +
      sky +
      '" d="M5 51Q29 36 53 51v5H5Z"/>',
    '<path d="M0 49q13 4 25-1t35-1v36H0Z"/><path d="M22 44h-12l12-25zM25 42V25l9 17zM7 46h31l-4 5H13Z"/><path fill="' +
      sky +
      '" d="M0 63L45 56 12 63l48-2L2 66Z"/>',
    '<g fill="none" stroke="' +
      ink +
      '" stroke-width="2"><path d="M60 75Q20 38 14-4M7 48Q24 50 42 57M46 59Q39 34 46 8"/></g><path d="M46 30Q31 14 43 9M46 36Q53 19 60 22M22 33Q17 18 2 21M25 42Q28 26 37 25M27 51Q13 59 12 67M47 61Q60 43 64 48M34 51Q27 67 44 79"/><circle cx="10" cy="50" r="4"/><circle cx="47" cy="9" r="6"/>',
    '<path opacity=".6" d="M0 52L24 15l21 32 15-14v50H0Z"/><path d="M0 60L34 34l26 32v17H0Z"/><path fill="' +
      sky +
      '" d="M13 51l21-17 9 10-10-4-7 12 1-7Z"/><path fill="' +
      sun +
      '" d="M6 80l18-14-3-7 12-10-8 12 5 5-11 14Z"/>',
  ][style];
  return (
    '<span class="cover" aria-hidden="true"><svg viewBox="0 0 60 82" preserveAspectRatio="xMidYMid slice"><rect width="60" height="82" fill="' +
    sky +
    '"/><circle cx="' +
    (38 + (id % 4) * 2) +
    '" cy="' +
    (22 + (id % 3) * 3) +
    '" r="' +
    (11 + (id % 5)) +
    '" fill="' +
    sun +
    '"/><g fill="' +
    ink +
    '">' +
    art +
    "</g></svg></span>"
  );
}
function row(book) {
  const yes = liked.has(book.id);
  return (
    '<article class="row" data-context-row data-id="' +
    book.id +
    '"><button class="read" data-context-main>' +
    cover(book) +
    '<span class="caption"><b>' +
    book.title +
    "</b><small>" +
    book.place +
    '</small></span></button><button class="mini like" aria-label="В избранное, ' +
    book.title +
    '" aria-pressed="' +
    yes +
    '">' +
    heart(yes) +
    '</button><button class="mini" data-context-key aria-haspopup="dialog" aria-label="Действия, ' +
    book.title +
    '">' +
    icon("EllipsisHorizontal") +
    "</button></article>"
  );
}
const count = (n) =>
  n + " " + (n === 1 ? "рассказ" : n >= 2 && n <= 4 ? "рассказа" : "рассказов");
// Keep each cover and its controls mounted. Filter only changed rows.
const normalize = (text) => text.toLowerCase().replaceAll("ё", "е").trim();
const searchTerms = stories.map((b) => normalize(b.title + " " + b.place));
const compare = new Intl.Collator("ru");
const orders = ["title", "place"].map((key) =>
  [...stories].sort((a, b) => compare.compare(a[key], b[key])),
);
const noMatch = document.createElement("div");
noMatch.className = "empty";
noMatch.innerHTML =
  "<h2>Ничего не найдено</h2><button data-clear>Очистить поиск</button>";
list.innerHTML = stories.map(row).join("");
const rows = Array.from(list.children);
let sorted;
function draw() {
  const q = normalize(query.value);
  if (sorted !== byPlace) {
    sorted = byPlace;
    list.replaceChildren(...orders[+sorted].map((b) => rows[b.id]), noMatch);
  }
  let n = 0;
  for (let i = 0; i < rows.length; i++) {
    const match = searchTerms[i].includes(q);
    if (rows[i].hidden === match) rows[i].hidden = !match;
    if (match) n++;
  }
  noMatch.hidden = !!n;
  $("#count").textContent = count(n);
  $("#viewResults").textContent = n ? "Показать " + count(n) : "Готово";
}
function drawSaved() {
  saved.innerHTML =
    [...liked]
      .reverse()
      .map((id) => row(stories[id]))
      .join("") ||
    '<div class="empty">' +
      icon("Heart") +
      "<h2>Здесь пока пусто</h2><p>Нажмите на сердце рядом с рассказом, чтобы сохранить его здесь.</p><button data-home>Выбрать рассказ</button></div>";
}
function paintLike(book, animate = true) {
  const yes = liked.has(book.id);
  const buttons = [rows[book.id].querySelector(".like")];
  if (current === book) buttons.push($("#saveStory"));
  for (const b of buttons) {
    b.setAttribute("aria-pressed", String(yes));
    b.innerHTML = heart(yes);
    if (animate && !b.closest("[hidden],[inert]"))
      animateIcon(b.firstElementChild, "heart");
  }
}
function favorite(book) {
  const temporary = "Изменения в избранном действуют до перезагрузки";
  if (liked.has(book.id)) {
    liked.delete(book.id);
    toast.show(rememberLikes() ? "Убрано из избранного" : temporary, () => {
      liked.add(book.id);
      if (!rememberLikes()) toast.show(temporary);
      paintLike(book);
      drawSaved();
      pulse("selection");
    });
  } else {
    toast.dismiss();
    liked.add(book.id);
    if (!rememberLikes()) toast.show(temporary);
  }
  paintLike(book);
  drawSaved();
  pulse("selection");
}
function setOrderOpen(open) {
  if ($("#sortMenu").hidden === !open) return;
  $("#sortMenu").hidden = !open;
  $("#sort").setAttribute("aria-expanded", String(open));
  animateIcon($("#sort svg"), "chevron");
  syncBack();
}
$("#sort").onclick = () => setOrderOpen($("#sortMenu").hidden);
$("#sortMenu").onclick = (e) => {
  const b = e.target.closest("[data-order]");
  if (!b) return;
  const next = b.dataset.order === "1";
  if (next !== byPlace) {
    byPlace = next;
    $("#sort").firstChild.nodeValue = b.textContent;
    all("[data-order]").forEach((v) =>
      v.setAttribute("aria-pressed", String(v === b)),
    );
    list.scrollTop = 0;
    draw();
    scroll.reset();
    pulse("selection");
  }
  setOrderOpen(false);
  $("#sort").focus({ preventScroll: true });
};
document.addEventListener(
  "pointerdown",
  (e) => {
    if (!e.target.closest("#sortMenu,#sort")) setOrderOpen(false);
  },
  { passive: true },
);
const orderPanel = $("#sortMenu");
list.addEventListener(
  "scroll",
  () => {
    if (!orderPanel.hidden) setOrderOpen(false);
  },
  { passive: true },
);
query.oninput = () => {
  if (list.scrollTop) list.scrollTop = 0;
  draw();
};
query.onfocus = () => {
  toast.dismiss();
  setOrderOpen(false);
};
query.onkeydown = (e) => {
  if (e.key === "Enter" && !e.isComposing) query.blur();
};
$("#viewResults").onclick = () => query.blur();

const tabs = all("#dock button"),
  symbols = ["BookOpen", "Heart", "Cog6Tooth"];
function icons(index) {
  tabs.forEach((b, i) => {
    b.querySelector("svg")?.remove();
    b.insertAdjacentHTML("afterbegin", icon(symbols[i], index === i));
  });
  if (index === 2) animateIcon(tabs[2].firstElementChild, "gear");
}
icons(0);
const dock = bindDock(dockEl, {
  onChange(index, prev) {
    query.blur();
    setOrderOpen(false);
    bar.hidden = index !== 0;
    icons(index);
    pulse("selection");
    if (!index) scroll.reset();
    const target = document.getElementById(
      tabs[index].getAttribute("aria-controls"),
    );
    target.getAnimations?.().forEach((a) => a.cancel());
    if (!motion.matches && perf.value.level < 3)
      target.animate(
        [
          {
            opacity: 0.55,
            transform: "translateX(" + Math.sign(index - prev) * 12 + "px)",
          },
          { opacity: 1, transform: "none" },
        ],
        { duration: 195, easing: "ease-out" },
      );
    if (index === 2) controls.forEach((c) => c.sync(true));
    syncBack();
  },
  onRepeat() {
    if (!dock.index) scroll.reset();
  },
});

if (host.active) detail.removeAttribute("data-edge-zone");
const storyTransition = bindDetail(detail, {
  under: home,
  onBack(row, scrollTop) {
    reading.set(current.id, scrollTop);
    home.inert = false;
    current = null;
    (origin?.isConnected
      ? origin
      : saved.querySelector("button") || tabs[dock.index]
    ).focus({
      preventScroll: true,
    });
    syncBack();
  },
});
const edge = bindEdgeBack(detail, {
  transition: storyTransition,
  enabled: () => !host.active && !detail.hidden,
});
function openStory(book, button) {
  if (current) return;
  query.blur();
  toast.dismiss();
  origin = button;
  current = book;
  $("#storyBody").innerHTML =
    cover(book) +
    '<div data-detail-reveal><h1 id="storyName">' +
    book.title +
    "</h1><small>" +
    book.place +
    "</small></div><div data-detail-fade>" +
    book.text.map((t) => "<p>" + t + "</p>").join("") +
    "</div>";
  home.inert = true;
  paintLike(book, false);
  storyTransition.open(button.closest(".row"), {
    from: button.querySelector(".cover"),
    to: $("#storyBody .cover"),
    scrollTop: reading.get(book.id) || 0,
    valid: (row) => +row.dataset.id === book.id,
  });
  syncBack();
  $("#back").focus({ preventScroll: true });
}
$("#back").onclick = () => edge.close();
$("#saveStory").onclick = () => favorite(current);
const menu = new ContextMenu(home, {
  onOpenChange: syncBack,
  items: (el) => [
    { id: "open", label: "Читать", icon: "#BookOpenIcon" },
    {
      id: "like",
      label: liked.has(+el.dataset.id) ? "Убрать из избранного" : "В избранное",
      icon: "#HeartIcon",
    },
  ],
  onSelect: (id, el) => {
    const book = stories[+el.dataset.id];
    if (id === "like") favorite(book);
    else openStory(book, el.querySelector(".read"));
  },
});
home.addEventListener("click", (e) => {
  if (e.target.closest("[data-clear]")) {
    query.value = "";
    query.oninput();
    query.focus();
    return;
  }
  if (e.target.closest("[data-home]")) {
    dock.select(0);
    return;
  }
  const el = e.target.closest("[data-context-row]");
  if (!el) return;
  const book = stories[+el.dataset.id];
  if (e.target.closest(".like")) favorite(book);
  else if (e.target.closest(".read"))
    openStory(book, e.target.closest(".read"));
});
function back() {
  if (menu.dialog) menu.close();
  else if (!$("#sortMenu").hidden) setOrderOpen(false);
  else if (current) edge.close();
  else if (query === document.activeElement) query.blur();
  else if (dock.index) dock.select(0);
}
function syncBack() {
  unhook();
  unhook = host.back(
    current || dock.index || menu.dialog || !orderPanel.hidden ? back : null,
  );
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.dialog && !e.defaultPrevented) back();
});
$("#size").value = prefs.size;
$("#bold").checked = prefs.bold;
$("#haptic").checked = prefs.haptic;
const controls = all("[data-lens]").map((el) => new GlassControl(el));
function sample() {
  $("#sample").style.setProperty("--text", $("#size").value + "px");
  $("#points").textContent = $("#size").value;
  $("#sample").style.setProperty("--weight", $("#bold").checked ? 650 : 400);
}
function applyPrefs() {
  detail.style.setProperty("--text", prefs.size + "px");
  detail.style.setProperty("--weight", prefs.bold ? 650 : 400);
}
sample();
applyPrefs();
$("#size").oninput = sample;
const save = actionButton($("#save"), {
  pulse,
  onError: () => {
    $("#status").textContent = "Не удалось сохранить настройки";
  },
});
for (const input of all("[data-lens] input")) {
  input.onchange = () => {
    save.cancel();
    $("#status").textContent = "Сохраните изменения, чтобы применить их";
    sample();
  };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
$("#save").onclick = () =>
  save.run(async () => {
    const next = {
      size: +$("#size").value,
      bold: $("#bold").checked,
      haptic: $("#haptic").checked,
    };
    // A simulated response only in the demo. No network request.
    await wait(480);
    return () => {
      localStorage.setItem("reader-v1", JSON.stringify(next));
      prefs = next;
      applyPrefs();
      $("#status").textContent = "Настройки сохранены";
    };
  });
draw();
drawSaved();
syncBack();
host.ready();
// Opt-in slow data fixture. The default local catalog renders immediately.
if (location.hash === "#slow") {
  const loading = delayedSkeleton(list, { delay: 0 });
  for (const b of all("#books button")) b.disabled = true;
  for (const el of all("#books .cover,#books b,#books small"))
    el.toggleAttribute("data-skeleton", true);
  const finish = () => {
    loading.cancel();
    for (const b of all("#books button")) b.disabled = false;
    for (const el of all("#books [data-skeleton]"))
      el.removeAttribute("data-skeleton");
    query.removeEventListener("input", finish);
    draw();
  };
  query.addEventListener("input", finish, { once: true });
  loading.run(async () => {
    await wait(1400);
    return finish;
  });
}
