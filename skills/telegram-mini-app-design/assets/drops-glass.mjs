// Optional WebGL 2 surface. The host owns the canvas, gestures and frame clock.
const dropsVertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 v = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  uv = vec2(v.x, 1.0 - v.y);
  gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
}`;

const dropsFragment = `
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform vec2 size;
uniform float density;
uniform int count;
uniform vec4 shape[6];
uniform vec2 state[6];
#ifdef PHOTO
uniform sampler2D backdrop;
const float fog = 2.9;
#else
const float fog = 2.4;
#endif

void main() {
  vec2 point = uv * size;
  float sum = 0.0, shine = 0.0, radius = 0.0;
  float blue = 1e4, ink = 1e4;
  vec2 gradient = vec2(0.0);
  // Exponential smooth minimum. Accumulate its analytic gradient in the
  // same pass so the bridge has a continuous normal without extra samples.
  for (int i = 0; i < count; ++i) {
    float r = min(shape[i].z, shape[i].w);
    vec2 span = shape[i].zw - r;
    vec2 local = point - shape[i].xy;
    vec2 offset = local - clamp(local, -span, span);
    float len = length(offset);
    float d = len - r;
    float weight = exp(clamp(-d / fog, -60.0, 60.0));
    gradient += offset * (weight / max(len, 0.001));
    sum += weight;
    shine += weight * state[i].x;
#ifdef PHOTO
    radius += weight * r;
#else
    if (state[i].y > 0.5) blue = min(blue, d);
    else ink = min(ink, d);
#endif
  }
  if (sum < 0.25) { pixel = vec4(0.0); return; }
  gradient /= sum;
  float slope = max(0.12, length(gradient));
  float edge = -fog * log(sum) / slope;
  float alpha = 1.0 - smoothstep(-0.75, 0.75, edge * density);
  float lit = clamp(shine / sum, 0.0, 1.0);
  vec3 color;
#ifdef PHOTO
  // Leave the central image undistorted. Bend toward the interior along
  // the glass edge, softening the displacement where the drops touch.
  float t = clamp(1.0 + edge / 20.0, 0.0, 1.0);
  float bend = (radius / sum) * t * t * (0.72 + 0.38 * t * t * t * t);
  vec3 src = texture(backdrop, uv - gradient * bend / size).rgb;
  color = src * (0.76 + 0.14 * lit) + 0.065 + 0.12 * lit;
  float vertical = abs(gradient.y) / slope;
  float rim = (edge + 0.88) * 1.45;
  color += mix(-0.12, 0.38, vertical) * exp(-rim * rim);
#else
  // Let the blue key bleed into the panel only at a connected neck.
  float contact = 1.0 - smoothstep(3.2, 6.0, ink + blue);
  float reach = 4.7 * contact;
  float dye = 1.0 / (1.0 + exp(clamp((blue - reach) / 1.15, -40.0, 40.0)));
  if (blue <= ink) dye = 1.0;
  color = mix(vec3(37, 37, 39), vec3(0, 136, 252), dye) / 255.0;
  color += (1.0 - color) * (0.15 * lit + 0.055 * exp(-edge * edge));
#endif
  pixel = vec4(clamp(color, 0.0, 1.0) * alpha, alpha);
}`;

// Older WebKit can drop a composited WebGL layer after its drawing buffer
// changes size. Present the small row through 2D only on that older path.
// Reuse its context across quality changes. Modern engines draw directly.
const legacySurfaces = new WeakMap();
function drawingSurface(canvas) {
  if (typeof OffscreenCanvas !== "undefined") return canvas;
  if (legacySurfaces.has(canvas)) return legacySurfaces.get(canvas);
  const surface = document.createElement("canvas");
  surface.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    canvas.dispatchEvent(new Event("webglcontextlost"));
  });
  surface.addEventListener("webglcontextrestored", () => {
    canvas.dispatchEvent(new Event("webglcontextrestored"));
  });
  legacySurfaces.set(canvas, surface);
  return surface;
}

export function createDropGlass(canvas, image, mode) {
  const photo = mode === "glass";
  if (photo ? !image : mode !== "story")
    throw new Error("Invalid drop surface");
  const surface = drawingSurface(canvas);
  const display = surface === canvas ? null : canvas.getContext("2d");
  if (surface !== canvas && !display) throw new Error("Missing drop surface");
  const gl = surface.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) throw new Error("WebGL 2 unavailable");

  const boxes = new Float32Array(24);
  const states = new Float32Array(12);
  const program = gl.createProgram();
  const loc = (key) => gl.getUniformLocation(program, key);
  let texture, crop, size, density, count, shape, state;
  let disposed = false;

  function destroy() {
    if (disposed) return;
    disposed = true;
    gl.useProgram(null);
    if (texture) gl.deleteTexture(texture);
    if (program) gl.deleteProgram(program);
    if (crop) crop.width = crop.height = 0;
  }

  function compile(type, source) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Drop shader unavailable");
    try {
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    } finally {
      gl.deleteShader(shader);
    }
  }

  try {
    if (!program) throw new Error("Drop program unavailable");
    compile(gl.VERTEX_SHADER, dropsVertex);
    compile(
      gl.FRAGMENT_SHADER,
      "#version 300 es\n" + (photo ? "#define PHOTO\n" : "") + dropsFragment,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    size = loc("size");
    density = loc("density");
    count = loc("count");
    shape = loc("shape[0]");
    state = loc("state[0]");
    if (photo) {
      texture = gl.createTexture();
      if (!texture) throw new Error("Drop texture unavailable");
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      crop = document.createElement("canvas");
    }
  } catch (error) {
    destroy();
    throw error;
  }

  function resize(width, height, ratio = 1) {
    if (disposed || width <= 0 || height <= 0) return;
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    if (surface.width !== w) surface.width = w;
    if (surface.height !== h) surface.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(size, width, height);
    gl.uniform1f(density, ratio);
    if (!photo) return;
    try {
      // Upload only the part under this row, including its empty margins.
      const box = canvas.getBoundingClientRect();
      const rect = image.getBoundingClientRect();
      const iw = image.naturalWidth;
      const ih = image.naturalHeight;
      if (
        !iw ||
        !ih ||
        !box.width ||
        !box.height ||
        !rect.width ||
        !rect.height
      )
        throw new Error("Missing drop backdrop");
      const scale = Math.max(rect.width / iw, rect.height / ih);
      const dx = (box.left - rect.left + (iw * scale - rect.width) / 2) / scale;
      const dy = (box.top - rect.top + (ih * scale - rect.height) / 2) / scale;
      crop.width = w;
      crop.height = h;
      crop
        .getContext("2d")
        .drawImage(
          image,
          dx,
          dy,
          box.width / scale,
          box.height / scale,
          0,
          0,
          w,
          h,
        );
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, crop);
      if (gl.getError() !== gl.NO_ERROR) throw new Error("Drop upload failed");
    } catch (error) {
      destroy();
      throw error;
    }
  }

  function draw(parts) {
    if (disposed) return;
    if (parts.length > 6) throw new RangeError("At most six drops per row");
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      boxes[4 * i] = p.x;
      boxes[4 * i + 1] = p.y;
      boxes[4 * i + 2] = p.w / 2;
      boxes[4 * i + 3] = p.h / 2;
      states[2 * i] = p.light || 0;
      states[2 * i + 1] = p.blue ? 1 : 0;
    }
    gl.uniform1i(count, parts.length);
    gl.uniform4fv(shape, boxes);
    gl.uniform2fv(state, states);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (display) {
      display.globalCompositeOperation = "copy";
      display.drawImage(surface, 0, 0);
    }
  }

  return { resize, draw, destroy };
}
