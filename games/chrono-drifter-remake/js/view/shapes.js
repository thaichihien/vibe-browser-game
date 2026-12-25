/* Geometry helpers. Every helper adds its mesh to a parent and returns it. */
import * as T from 'three';
import { M, store } from './textures.js';

const PI = Math.PI;

export const add = (p, geo, m, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(geo, typeof m === 'number' ? M(m) : m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
};
export const ball = (p, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const o = add(p, new T.SphereGeometry(r, 18, 14), m, x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
};
export const box = (p, w, h, d, m, x, y, z) => add(p, new T.BoxGeometry(w, h, d), m, x, y, z);
export const cone = (p, r, h, m, x, y, z, n = 14) => add(p, new T.ConeGeometry(r, h, n), m, x, y, z);
export const cyl = (p, a, b, h, m, x, y, z, n = 14) => add(p, new T.CylinderGeometry(a, b, h, n), m, x, y, z);
export const lathe = (p, pts, m, sz = 1) => {
  const o = add(
    p,
    new T.LatheGeometry(
      pts.map(q => new T.Vector2(q[0], q[1])),
      20
    ),
    m
  );
  o.scale.z = sz;
  o.material.side = T.DoubleSide;
  return o;
};
/** A tapering tube through the points, radius r0 to r1. */
export function tube(p, pts, r0, r1, m, seg = 20, rad = 10, bulge = 0) {
  const cv = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))),
    g = new T.TubeGeometry(cv, seg, 1, rad),
    a = g.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg,
      c = cv.getPointAt(t),
      r = r0 + (r1 - r0) * t + bulge * Math.sin(t * PI);
    for (let j = 0; j <= rad; j++) {
      const k = i * (rad + 1) + j;
      v.fromBufferAttribute(a, k).sub(c).multiplyScalar(r).add(c);
      a.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  const o = add(p, g, m);
  ball(p, r1, m, ...pts[pts.length - 1]);
  return o;
}
/** A curved temple roof: two main slopes, with corners sweeping up. */
export function roof(p, w, d, h, ridge, lift, m, x, y, z) {
  const N = 28,
    g = new T.PlaneGeometry(2, 2, N, N);
  g.rotateX(-PI / 2);
  const a = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i),
      v = a.getZ(i),
      X = (u * w) / 2,
      Z = (v * d) / 2,
      rx = Math.max(0, (Math.abs(X) - ridge / 2) / (w / 2 - ridge / 2)),
      r = Math.max(rx, Math.abs(v));
    a.setXYZ(i, X, h * Math.pow(1 - r, 1.45) + lift * Math.pow(Math.abs(u * v), 5), Z);
    if (Math.abs(v) >= rx) uv.setXY(i, X * 0.55, r * d * 0.32);
    else uv.setXY(i, Z * 0.55, r * d * 0.32);
  }
  g.computeVertexNormals();
  const o = add(p, g, m, x, y, z);
  m.side = T.DoubleSide;
  return o;
}
/** Merge static meshes that share a material into one, to cut draw calls. */
export function merge(w) {
  w.updateMatrixWorld(true);
  const by = new Map();
  w.traverse(o => {
    if (o.isMesh && o.castShadow && o !== w.userData.water && !Array.isArray(o.material)) {
      if (!by.has(o.material)) by.set(o.material, []);
      by.get(o.material).push(o);
    }
  });
  by.forEach((L, m) => {
    const at = { position: [], normal: [], uv: [] };
    L.forEach(o => {
      const q = o.geometry.clone().applyMatrix4(o.matrixWorld),
        g = q.index ? q.toNonIndexed() : q;
      for (const k in at) at[k].push(g.attributes[k].array);
      o.parent.remove(o);
      o.geometry.dispose();
      if (q !== g) q.dispose();
    });
    const g = new T.BufferGeometry();
    for (const k in at) {
      const n = at[k].reduce((s, a) => s + a.length, 0),
        f = new Float32Array(n);
      let p = 0;
      at[k].forEach(a => {
        f.set(a, p);
        p += a.length;
      });
      g.setAttribute(k, new T.BufferAttribute(f, k === 'uv' ? 2 : 3));
    }
    const o = new T.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    w.add(o);
  });
}
/** Release a scene's graphics memory before the next one is built. */
export function free(old) {
  const keep = new Set(Object.values(store));
  old.traverse(o => {
    if (o.isLight && o.shadow) o.shadow.dispose();
    if (!o.isMesh) return;
    o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    [].concat(o.material).forEach(m => {
      if (keep.has(m)) return;
      if (m.map) m.map.dispose();
      m.dispose();
    });
  });
  old.clear();
}
