// Compare ASCII digit strings without losing leading zeroes or grouping.
export function digitMatches(display, query, prefixLength = 0) {
  const digits = display.replace(/\D/g, "");
  let needle = query.replace(/\D/g, "");
  const start = Math.min(
    digits.length,
    Math.max(0, Math.trunc(prefixLength) || 0),
  );
  const pasted =
    query.trimStart().startsWith("+") || needle.length > digits.length - start;
  if (start && pasted && needle.startsWith(digits.slice(0, start))) {
    needle = needle.slice(start);
  }
  if (!needle) return [];
  const ranges = [];
  for (
    let i = digits.indexOf(needle, start);
    i >= 0;
    i = digits.indexOf(needle, i + 1)
  ) {
    const last = ranges.at(-1);
    if (last && last[1] >= i) last[1] = i + needle.length;
    else ranges.push([i, i + needle.length]);
  }
  return ranges;
}

// Use a dedicated label. Ranges count digits, with an exclusive end.
export function markDigits(label, display, ranges, prefixLength = 0) {
  const nodes = [];
  let i = 0;
  let previous, run;
  for (const char of display) {
    const numeric = /[0-9]/.test(char);
    const role =
      numeric && ranges.some(([a, b]) => a <= i && i < b)
        ? "match"
        : i < prefixLength
          ? "prefix"
          : "rest";
    if (role !== previous) {
      run = document.createTextNode("");
      if (role === "rest") nodes.push(run);
      else {
        const part = document.createElement(role === "match" ? "mark" : "span");
        part.setAttribute("data-digit-" + role, "");
        part.append(run);
        nodes.push(part);
      }
      previous = role;
    }
    run.appendData(char);
    if (numeric) i++;
  }
  label.replaceChildren(...nodes);
}
