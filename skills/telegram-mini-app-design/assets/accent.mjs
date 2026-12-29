// Work in opaque sRGB. Measure the rounded colors that CSS will actually use.
function rgb(hex) {
  if (typeof hex !== "string" || !/^#[\da-f]{6}$/i.test(hex))
    throw new TypeError("Expected an opaque #RRGGBB color");
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

const hex = (color) =>
  "#" + color.map((n) => n.toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => a.map((v, i) => Math.round(v + t * (b[i] - v)));

function luminance(color) {
  const [r, g, b] = color.map((n) => {
    const x = n / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const black = [0, 0, 0],
  white = [255, 255, 255];
const strongest = (color) =>
  contrast(black, color) > contrast(white, color) ? black : white;

// Keep the seed when possible. The endpoint must already pass every test.
function fit(start, end, passes) {
  if (passes(start)) return start;
  let low = 0,
    high = 1;
  for (let i = 0; i < 9; i++) {
    const mid = (low + high) / 2;
    if (passes(mix(start, end, mid))) high = mid;
    else low = mid;
  }
  return mix(start, end, high);
}

export function accentPalette(
  seed,
  { dark = false, canvas = dark ? "#09090b" : "#ffffff" } = {},
) {
  const base = rgb(canvas);
  const target = strongest(base);
  const fill = fit(rgb(seed), target, (c) => contrast(c, base) >= 3);
  const tint = mix(base, fill, dark ? 0.18 : 0.11);
  const soft = fit(tint, base, (c) => contrast(target, c) >= 4.5);
  const ink = fit(
    fill,
    target,
    (c) => contrast(c, base) >= 4.5 && contrast(c, soft) >= 4.5,
  );
  return {
    ink: hex(ink),
    soft: hex(soft),
    fill: hex(fill),
    onFill: hex(strongest(fill)),
  };
}

// Call inside the app's existing theme callback, never during a scroll or drag.
export function applyAccent(scope, seed, options) {
  const colors = accentPalette(seed, options);
  for (const [name, value] of Object.entries(colors))
    scope.style.setProperty(
      "--accent-" + (name === "onFill" ? "on-fill" : name),
      value,
    );
  scope.setAttribute("data-accent", "");
  return colors;
}
