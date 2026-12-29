const $ = (s) => document.querySelector(s);
const all = (s) => Array.from(document.querySelectorAll(s));
const items = $("#items");
const data = [
  ["Маршрут на выходные", "Утром к маяку, обратно вдоль берега", true],
  ["Книги на лето", "Ещё раз заглянуть в букинистический"],
  ["Тренировка", "Свободный корт в пятницу в 18:30"],
  ["Планы на июнь", "Билеты, гостиница и два дня у моря", true],
  ["Хлеб на закваске", "Оставить тесто на ночь в холодильнике"],
  ["Для мастерской", "Крафтовая бумага, кисти и тушь"],
  ["Август", "Записаться в школу парусного спорта", true],
  ["Завтрак в субботу", "Творог, малина и мёд"],
  ["Точки на карте", "Кофейня у вокзала, старый парк"],
  ["Идеи для фото", "Первые лучи и туман над озером"],
];
let selected = data[0],
  order = "recent",
  onlyStars = false,
  count = 0;
function draw() {
  const query = $("#query").value.toLowerCase().trim();
  const list = data.filter(
    ([title, summary, star]) =>
      (!onlyStars || star) &&
      (title + " " + summary).toLowerCase().includes(query),
  );
  if (order === "alpha") list.sort((a, b) => a[0].localeCompare(b[0], "ru"));
  if (!list.includes(selected)) selected = list[0];
  $("#delete [data-flow-key]").disabled = !selected;
  $("#delete p").textContent = selected?.[0] || "";
  $("#scope").textContent = onlyStars ? "Избранное" : "Все заметки";
  $("#total").textContent = String(list.length);
  items.replaceChildren();
  if (!list.length) items.innerHTML = '<p class="empty">Нет заметок</p>';
  for (const entry of list) {
    const btn = document.createElement("button");
    btn.innerHTML =
      '<i><svg aria-hidden="true"><use href="#CheckIcon"/></svg></i><span><strong></strong><small></small></span>' +
      (entry[2]
        ? '<svg aria-hidden="true" class="star"><use href="#StarIcon"/></svg>'
        : "");
    btn.querySelector("strong").textContent = entry[0];
    btn.querySelector("small").textContent = entry[1];
    btn.setAttribute("aria-pressed", String(selected === entry));
    btn.onclick = () => {
      selected = entry;
      for (const n of items.children)
        n.setAttribute("aria-pressed", String(n === btn));
      $("#delete p").textContent = selected[0];
    };
    items.append(btn);
  }
  all("[data-filter]").forEach((n) =>
    n.setAttribute(
      "aria-pressed",
      String((n.dataset.filter === "stars") === onlyStars),
    ),
  );
  all("[data-sort]").forEach((n) =>
    n.setAttribute("aria-pressed", String(n.dataset.sort === order)),
  );
}
const host = telegramUI();
function applyTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  $("#theme span").textContent = dark ? "Светлая тема" : "Тёмная тема";
  $("#theme use").setAttribute("href", dark ? "#SunIcon" : "#MoonIcon");
  host.syncChrome(dark);
}
all("[data-flow]").forEach(
  (el) =>
    new Flow(el, {
      onChange(open) {
        if (!open && el.id === "search") {
          $("#query").value = "";
          draw();
        }
      },
    }),
);
$("#query").oninput = draw;
all("[data-lens]").forEach((el) => new GlassControl(el));
$("#bold").onchange = (e) => items.classList.toggle("heavy", e.target.checked);
$("#scale [data-flow-range]").oninput = (e) =>
  document.documentElement.style.setProperty("--font", e.target.value + "px");
applyTheme(host.isDark());
const palette = themeMotion(applyTheme);
let pendingTheme;
host.onTheme((dark) => {
  clearTimeout(pendingTheme);
  palette.set(dark);
});
$("#theme").onclick = () => {
  // Let the menu return to its trigger before capturing the palettes.
  clearTimeout(pendingTheme);
  const key = $("#more [data-flow-key]");
  const origin = $("#more").getBoundingClientRect();
  const point = {x:origin.left+origin.width/2,y:origin.top+origin.height/2};
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) palette.toggle(key);
  else pendingTheme = setTimeout(() => palette.toggle(point), 230);
};
all("[data-sort]").forEach(
  (b) =>
    (b.onclick = () => {
      order = b.dataset.sort;
      draw();
    }),
);
all("[data-filter]").forEach(
  (b) =>
    (b.onclick = () => {
      onlyStars = b.dataset.filter === "stars";
      draw();
    }),
);
all("[data-add]").forEach(
  (b) =>
    (b.onclick = () => {
      selected = [
        (b.dataset.add === "list" ? "Новый список " : "Новая заметка ") +
          ++count,
        "Демонстрационный пример",
        onlyStars,
      ];
      data.unshift(selected);
      order = "recent";
      draw();
      items.scrollTop = 0;
    }),
);
$("#delete [data-flow-confirm]").onclick = () => {
  if (selected) {
    data.splice(data.indexOf(selected), 1);
    draw();
  }
};
draw();
host.ready();
