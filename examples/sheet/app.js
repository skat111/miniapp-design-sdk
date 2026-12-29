const $ = (s) => document.querySelector(s);
const host = telegramUI();
observePerformance(document.documentElement);
function paint(dark) {
  document.documentElement.classList.toggle("dark", dark);
  $("#theme use").setAttribute("href", dark ? "#SunIcon" : "#MoonIcon");
  $("#theme").setAttribute("aria-label", dark ? "Белая тема" : "Тёмная тема");
  host.syncChrome(dark);
}
paint(host.isDark());
const theme = themeMotion(paint);
host.onTheme((value) => theme.set(value));
$("#theme").onclick = (e) => theme.toggle(e.currentTarget);

const clubs = [
  ["Липовый парк", "Парковая аллея, 7", 1500, "Хард", "Открытый корт", 53, 45],
  ["Северный", "Школьная улица, 4", 1200, "Грунт", "Открытый корт", 23, 16],
  ["Маяк", "Улица Мастеров, 15", 1800, "Хард", "Под крышей", 80, 28],
  [
    "Речной",
    "Сосновая набережная, 2",
    1400,
    "Искусственная трава",
    "Под крышей",
    20,
    74,
  ],
  ["Линия", "Малая улица, 9", 1600, "Грунт", "Открытый корт", 78, 84],
];
const money = (n) => n.toLocaleString("ru-RU") + " ₽";
const dateText = (d, opts) => d.toLocaleDateString("ru-RU", opts);
const clock = (n) => String(n).padStart(2, "0") + ":00";
const booking = new Map();
let selected = 0,
  day = 0,
  hour = null,
  dates = [],
  releaseBack = () => {};
function goBack() {
  if (!modal.back()) base.back();
}
function syncBack() {
  releaseBack();
  releaseBack = host.back(
    $("#times").open || base.state !== "low" ? goBack : null,
  );
}
const base = bindSheet($("#places"), { onChange: syncBack });
const modal = bindSheet($("#times"), { onChange: syncBack });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#times").open && !e.defaultPrevented)
    base.back();
});
function button(label, cls, action) {
  const el = document.createElement("button");
  el.className = cls;
  el.innerHTML = label;
  el.onclick = action;
  return el;
}
const pins = clubs.map(([name, , price, , , x, y], i) => {
  const pin = button(money(price), "pin glass", () => choose(i));
  pin.style.setProperty("--x", x + "%");
  pin.style.setProperty("--y", y + "%");
  pin.setAttribute("aria-label", name + ", " + money(price) + " за час");
  $("#pins").append(pin);
  return pin;
});
function choose(i) {
  selected = i;
  const [name, address, price, surface, hall] = clubs[i];
  $("#name").textContent = name;
  $("#price").textContent = money(price) + "/ч";
  $("#address").textContent = address;
  $("#surface").textContent = surface;
  $("#gear").textContent = i % 2 ? "Свой" : "Включён";
  $("#hall").textContent = hall;
  const saved = booking.get(i);
  $("#receipt").hidden = !saved;
  if (saved)
    $("#receipt").innerHTML =
      '<svg aria-hidden="true"><use href="#CheckIcon"/></svg>Запись в демо на ' +
      saved.summary;
  $("#reserve").textContent = saved ? "Изменить время" : "Выбрать время";
  pins.forEach((pin, n) => pin.setAttribute("aria-pressed", String(n === i)));
  const near = $("#near");
  near.replaceChildren();
  clubs.forEach(([title, address, rate], n) => {
    if (n === i) return;
    const label =
      "<span><strong>" +
      title +
      "</strong><small>" +
      address +
      "</small></span><span>" +
      money(rate) +
      "/ч</span>";
    near.append(
      button(label, "alternative", () => {
        choose(n);
        base.to("low");
        pins[n].focus({ preventScroll: true });
      }),
    );
  });
}
function update() {
  for (const [i, b] of [...$("#days").children].entries())
    b.setAttribute("aria-pressed", String(i === day));
  for (const b of $("#hours").children)
    b.setAttribute("aria-pressed", String(+b.dataset.hour === hour));
  const label = dateText(dates[day], { day: "numeric", month: "long" });
  $("#summary").textContent =
    hour === null ? label : label + ", " + clock(hour) + "–" + clock(hour + 1);
  $("#confirm").disabled = hour === null;
}
function showDay(i) {
  day = i;
  const times = $("#hours");
  times.replaceChildren();
  for (const n of [8, 10, 12, 15, 18, 20]) {
    const b = button(clock(n), "choice", () => {
      hour = n;
      update();
    });
    b.dataset.hour = n;
    times.append(b);
  }
  update();
}
$("#reserve").onclick = (e) => {
  $("#when").textContent = clubs[selected][0];
  $("#total").textContent = money(clubs[selected][2]);
  const saved = booking.get(selected);
  const today = new Date();
  dates = Array.from(
    { length: 5 },
    (_, i) =>
      new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1 + i),
  );
  const days = $("#days");
  days.replaceChildren();
  dates.forEach((date, i) => {
    const label =
      "<small>" +
      dateText(date, { weekday: "short" }) +
      "</small>" +
      date.getDate();
    const b = button(label, "choice", () => {
      if (day !== i) {
        hour = null;
        showDay(i);
      }
    });
    b.setAttribute(
      "aria-label",
      dateText(date, { weekday: "long", day: "numeric", month: "long" }),
    );
    days.append(b);
  });
  const index = dates.findIndex((d) => d.getTime() === saved?.date);
  hour = index >= 0 ? saved.hour : null;
  showDay(index >= 0 ? index : 0);
  modal.open(innerHeight < 552 ? "full" : "mid", e.currentTarget);
  syncBack();
};
$("#confirm").onclick = () => {
  if (hour === null) return;
  booking.set(selected, {
    date: dates[day].getTime(),
    hour,
    summary: $("#summary").textContent,
  });
  $("#confirm").disabled = true;
  choose(selected);
  base.to("mid");
  modal.close();
};
choose(0);
syncBack();
host.ready();
