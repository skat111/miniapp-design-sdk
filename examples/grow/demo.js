// Offline visual simulation. No payment API, storage or real cards.
const get = (id) => document.getElementById(id);
const number = get("number"),
  expiry = get("expiry"),
  code = get("code");
const fields = [number, expiry, code];
const sample = "4242424242424242";
const digits = (input) => input.value.replace(/\D/g, "");
let linked = false;
let editing = false;

const host = telegramUI();
function applyTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  get("theme").setAttribute(
    "aria-label",
    dark ? "Светлая тема" : "Тёмная тема",
  );
  get("theme")
    .querySelector("use")
    .setAttribute("href", dark ? "#SunIcon" : "#MoonIcon");
  host.syncChrome(dark);
}
applyTheme(host.isDark());
const palette = themeMotion(applyTheme);
host.onTheme((dark) => palette.set(dark));
get("theme").onclick = () => palette.toggle(get("theme"));

function checksum(s) {
  if (s.length !== 16) return false;
  let sum = 0;
  for (let i = 0; i < 16; ++i) {
    const n = Number(s[i]) * (i % 2 ? 1 : 2);
    sum += n > 9 ? n - 9 : n;
  }
  return sum % 10 === 0;
}
function future(s) {
  const month = Number(s.slice(0, 2));
  return (
    s.length === 4 &&
    month >= 1 &&
    month <= 12 &&
    new Date(2000 + Number(s.slice(2)), month, 1) > new Date()
  );
}
function hint(text = "Используйте только тестовые данные", bad = null) {
  get("hint").textContent = text;
  get("hint").toggleAttribute("data-error", !!bad);
  for (const el of fields) el.removeAttribute("aria-invalid");
  if (bad) {
    bad.setAttribute("aria-invalid", "true");
    bad.focus();
  }
}
function clearEntry() {
  for (const el of fields) el.value = "";
  get("visa").setAttribute("hidden", "");
  hint();
}
function format(el) {
  const count = (el.value.slice(0, el.selectionStart).match(/\d/g) || [])
    .length;
  const s = digits(el).slice(0, el === number ? 16 : el === expiry ? 4 : 3);
  el.value =
    el === number
      ? s.replace(/(\d{4})(?=\d)/g, "$1 ")
      : el === expiry
        ? s.replace(/^(\d\d)(?=\d)/, "$1/")
        : s;
  let cursor = 0;
  for (let i = 0; i < Math.min(count, s.length); i++) {
    while (/\D/.test(el.value.charAt(cursor))) cursor++;
    cursor++;
  }
  el.setSelectionRange(cursor, cursor);
  if (el === number) get("visa").toggleAttribute("hidden", !s.startsWith("4"));
  return cursor === el.value.length;
}
for (const el of fields) {
  el.oninput = () => {
    hint();
    if (!format(el)) return;
    if (el === number && digits(el).length === 16) {
      if (!checksum(digits(el))) return hint("Проверьте номер карты", el);
      if (digits(el) !== sample) return hint("Введите 4242 4242 4242 4242", el);
      expiry.focus();
    } else if (el === expiry && future(digits(el))) code.focus();
  };
  el.onkeydown = (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    if (e.repeat) return;
    if (el === number && digits(number) === sample) expiry.focus();
    else if (el === expiry && future(digits(expiry))) code.focus();
    else grow.commit();
  };
}
function order(focus = false) {
  editing = false;
  clearEntry();
  get("entry").hidden = true;
  get("order").hidden = false;
  get("method").textContent = linked ? "Visa 4242" : "Добавить";
  grow.update({
    label: linked ? "Оплатить 1 290 ₽" : "Привязать карту",
    focus: focus ? get("choose") : null,
  });
}
function enter() {
  editing = true;
  clearEntry();
  get("order").hidden = true;
  get("entry").hidden = false;
  grow.update({ label: "Привязать", focus: number });
}
const grow = new Grow(document.querySelector("[data-grow]"), {
  onOpen() {
    get("status").textContent = "Демо без списания денег";
  },
  onAction() {
    if (!editing) {
      if (linked) {
        grow.key.textContent = "Повторить";
        return true;
      }
      enter();
      return false;
    }
    if (!checksum(digits(number))) return hint("Проверьте номер карты", number);
    if (digits(number) !== sample)
      return hint("Введите 4242 4242 4242 4242", number);
    if (!future(digits(expiry))) return hint("Проверьте срок действия", expiry);
    if (digits(code).length !== 3) return hint("Введите три цифры кода", code);
    // Only a boolean representing the fixed fixture survives this step.
    linked = true;
    order(true);
  },
  onBack() {
    if (!editing) return false;
    order(true);
    return true;
  },
  onClose(done) {
    order();
    if (done) {
      get("status").textContent = "Готово. Деньги не списаны";
    }
  },
});
get("choose").onclick = enter;
get("back").onclick = () => grow.back();
get("fill").onclick = () => {
  number.value = sample;
  expiry.value = "12" + String(new Date().getFullYear() + 3).slice(-2);
  code.value = "123";
  for (const field of fields) format(field);
  hint("Тестовые данные заполнены");
  grow.action.focus({ preventScroll: true });
};
window.addEventListener("pagehide", clearEntry);
host.ready();
