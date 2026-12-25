/* Scenery shared by the arenas: sky, ground, rocks, plants and the line-up's standing pads. */
import * as T from 'three';
import { M, fbm, grad, hash, noise, once, paint, rgb, tex } from '../textures.js';
import { add, ball, cone, cyl } from '../shapes.js';
import { PLACES } from '../framing.js';

const PI = Math.PI;

/** Sky with mountain layers. `key` names the finished picture in the cache. */
export const backdrop = (key, sky, layers) => {
  const t = tex(once(key + ' sky', () => paintSky(sky, layers)));
  const m = new T.Mesh(new T.PlaneGeometry(64, 26.6), new T.MeshBasicMaterial({ map: t, fog: false }));
  m.position.set(0, 7.2, -30);
  m.scale.x = 1.35;
  return m;
};
function paintSky(sky, layers) {
  const W = 720,
    H = 300,
    c = paint(W, H, sky, (x, y) => (y / H) * 1.25 + (fbm(x / 70, y / 14, 4) - 0.5) * 0.32),
    g = c.getContext('2d'),
    d = g.getImageData(0, 0, W, H);
  layers.forEach((l, n) => {
    const R = l.ramp.map(rgb);
    for (let x = 0; x < W; x++) {
      const top = l.y - l.h * l.shape(x, n);
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) {
        const k = (y - top) / l.h;
        let v = l.shade(x, y, k, n);
        v = v < 0 ? 0 : v > 0.999 ? 0.999 : v;
        const p = R[Math.floor(v * R.length)],
          f = Math.min(1, Math.max(0, (y - l.y + l.h * 0.25) / (l.h * 0.6))) * (l.fog || 0),
          m = rgb(l.mist),
          o = (y * W + x) * 4;
        for (let q = 0; q < 3; q++) d.data[o + q] = p[q] + (m[q] - p[q]) * f;
      }
    }
  });
  g.putImageData(d, 0, 0);
  return c;
}
export const facets = (x, y, k, n) => 0.62 + (fbm((x + y * 0.7) / 16, (y - x * 0.25) / 26 + n * 7) - 0.5) * 1.9 - k * 0.25;
export const platform = (p, x, z, r, m, rim) => {
  const o = cyl(p, r, r * 1.03, 0.1, m, x, 0.05, z, 44);
  o.scale.z = 0.62;
  const q = cyl(p, r * 1.045, r * 1.06, 0.06, rim, x, 0.03, z, 44);
  q.scale.z = 0.64;
};
export function pads(w, lineup, top, rim, st) {
  const f = PLACES[lineup];
  f.pads.forEach(q => platform(w, q[0], q[1], q[2], top, rim));
  if (!f.ledge) return;
  const [x, y, z] = f.boss,
    g = new T.CylinderGeometry(3.1, 3.7, y - 0.02, 30, 5),
    a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const X = a.getX(i),
      Z = a.getZ(i),
      Y = a.getY(i),
      k = Math.abs(Y) < y / 2 - 0.05 ? 1 + (noise(X * 1.7 + 9, Y * 3 + Z * 1.7 + 9) - 0.5) * 0.28 : 1;
    a.setX(i, X * k);
    a.setZ(i, Z * k);
  }
  g.computeVertexNormals();
  const o = add(w, g, st, x, y / 2, z);
  o.scale.z = 0.66;
  const t = cyl(w, 3.12, 3.2, 0.12, top, x, y - 0.06, z, 40);
  t.scale.z = 0.66;
  [
    [-3.3, 1.5, 0.7],
    [-2.2, 2.3, 0.55],
    [3.2, 1.4, 0.8],
    [1.4, 2.5, 0.42]
  ].forEach(q => rock(w, x + q[0], z + q[1], q[2], st, top));
}
export const rock = (p, x, z, s, m, cap) => {
  const g = new T.IcosahedronGeometry(s, 2),
    a = g.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i);
    v.multiplyScalar(0.78 + noise((v.x * 2.2) / s + x * 3 + 9, (v.y * 2.2) / s + (v.z * 2) / s + 20) * 0.45);
    a.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const o = add(p, g, m, x, s * 0.4, z);
  o.scale.y = 0.85;
  if (cap) ball(p, s * 0.8, cap, x, s * 0.86, z, 1.02, 0.38, 0.95);
};
export const bush = (p, x, z, s, m, cap) => {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1,
      q = s * (0.5 + hash(i, x) * 0.3);
    ball(p, q, m, x + Math.cos(a) * s * 0.7, q * 0.8 + hash(x, i) * s * 0.3, z + Math.sin(a) * s * 0.35);
    if (cap && i % 2) ball(p, q * 0.8, cap, x + Math.cos(a) * s * 0.7, q * 1.35 + hash(x, i) * s * 0.3, z + Math.sin(a) * s * 0.35, 1, 0.45, 1);
  }
};
export const grass = (p, x, z, n, c) => {
  for (let i = 0; i < n; i++) {
    const o = cone(p, 0.028, 0.3 + hash(i, x) * 0.3, M(c[i % c.length]), x + (hash(i, z) - 0.5) * 0.7, 0.15, z + (hash(x, i + 3) - 0.5) * 0.4, 4);
    o.rotation.set((hash(i, 7) - 0.5) * 0.6, 0, (hash(i, 5) - 0.5) * 0.9);
  }
};
export function ground(key, ramp, f) {
  const mp = tex(once(key + ' ground', () => paint(900, 510, ramp, f)), 1, 2);
  mp.wrapT = T.MirroredRepeatWrapping;
  mp.offset.y = -1;
  const o = new T.Mesh(new T.PlaneGeometry(60, 68), new T.MeshToonMaterial({ map: mp, gradientMap: grad }));
  o.rotation.x = -PI / 2;
  o.scale.x = 1.2;
  o.position.z = 9;
  o.receiveShadow = true;
  return o;
}
/* Ground picture pixel to world position. */
export const wx = x => x / 15 - 30,
  wz = y => y / 15 - 25;
