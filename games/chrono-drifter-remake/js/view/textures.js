/* Procedural textures: noise painted into small canvases with a fixed colour ramp, then toon-lit. */
import * as T from 'three';

export const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y);
  let u = x - i,
    v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
export const fbm = (x, y, o = 4) => {
  let a = 0.5,
    s = 0,
    n = 0;
  for (let k = 0; k < o; k++) {
    s += a * noise(x, y);
    n += a;
    x *= 2.03;
    y *= 2.03;
    a *= 0.5;
  }
  return s / n;
};
export const rgb = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
export const mix = (a, b, k) => {
  a = rgb(a);
  b = rgb(b);
  return a.map((v, i) => v + (b[i] - v) * k);
};
/** Painted canvases are kept by key, so jumping back into an arena does not paint it again. */
const kept = new Map();
export function once(key, make) {
  if (!kept.has(key)) kept.set(key, make());
  return kept.get(key);
}
/** Paint a w×h canvas: every pixel picks a colour from `ramp` (dark to light) by f(x, y) in 0..1. */
export function paint(w, h, ramp, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d'),
    d = x.createImageData(w, h),
    R = ramp.map(rgb);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const p = R[Math.max(0, Math.min(R.length - 1, Math.floor(f(i, j) * R.length)))],
        o = (j * w + i) * 4;
      d.data[o] = p[0];
      d.data[o + 1] = p[1];
      d.data[o + 2] = p[2];
      d.data[o + 3] = 255;
    }
  x.putImageData(d, 0, 0);
  return c;
}
export const tex = (c, rx = 1, ry = 1) => {
  const t = new T.CanvasTexture(c);
  t.minFilter = T.NearestFilter;
  t.magFilter = T.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
};

export const grad = new T.DataTexture(new Uint8Array([88, 128, 176, 220, 255]), 5, 1, T.RedFormat);
grad.minFilter = grad.magFilter = T.NearestFilter;
grad.needsUpdate = true;
export const store = {};
export const M = (c, e = 0) => store[c + '_' + e] || (store[c + '_' + e] = new T.MeshToonMaterial({ color: c, gradientMap: grad, emissive: e }));
export const MT = (cv, rx, ry, o) => new T.MeshToonMaterial({ map: tex(cv, rx, ry), gradientMap: grad, ...o });
const painters = {
  tile: (r, snow) =>
    paint(64, 64, r, (x, y) => {
      const row = Math.floor(y / 8),
        e = y % 8,
        col = (x + (row % 2) * 4) % 8;
      let v = 0.55 + hash(Math.floor((x + (row % 2) * 4) / 8), row) * 0.25;
      if (e > 5) v = 0.12;
      else if (col === 0) v -= 0.25;
      else if (e < 2) v += 0.15;
      return v;
    }),
  wood: r =>
    paint(64, 64, r, (x, y) => {
      const p = Math.floor(x / 11),
        e = x % 11;
      return e === 0 ? 0.05 : 0.35 + hash(p, 3) * 0.25 + (fbm(x * 0.5, y * 0.06 + p * 9) - 0.5) * 0.9;
    }),
  stone: r => paint(64, 64, r, (x, y) => 0.5 + (fbm(x / 9, y / 9) - 0.5) * 1.5 + (fbm(x / 3, y / 5 + 9, 2) - 0.5) * 0.4),
  cloth: r => paint(64, 64, r, (x, y) => 0.55 + (fbm(x / 6, y / 26) - 0.5) * 1.5),
  leaf: r => paint(64, 64, r, (x, y) => 0.5 + (noise(x / 3, y / 2.2) - 0.5) * 0.9 + (fbm(x / 12, y / 12) - 0.5)),
  scale: r =>
    paint(64, 64, r, (x, y) => {
      const s = 8,
        row = Math.floor(y / 5),
        cx = ((x + (row % 2) * 4) % s) - 4,
        cy = y % 5;
      return cy > 3 - Math.abs(cx) * 0.1 && Math.abs(cx) < 3 ? 0.15 : 0.45 + 0.12 * (4 - cy) + hash(row, Math.floor((x + (row % 2) * 4) / s)) * 0.15;
    }),
  lame: r =>
    paint(64, 64, r, (x, y) => {
      const e = y % 8;
      return e > 6 ? 0.05 : x % 5 === 0 ? 0.3 : e < 2 ? 0.95 : 0.62;
    }),
  straw: r => paint(64, 64, r, (x, y) => 0.45 + (hash(x, Math.floor(y / 14)) - 0.5) * 0.5 + (y % 12 === 0 ? -0.3 : 0))
};
/** The same painters, remembered per kind and colour ramp. */
export const TX = Object.fromEntries(Object.entries(painters).map(([kind, f]) => [kind, (ramp, ...rest) => once(kind + ramp + rest, () => f(ramp, ...rest))]));
