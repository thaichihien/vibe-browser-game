/* Hit effects. Everything is real geometry in the scene, so it is drawn as pixels like the fighters.
   Finishers resolve at the moment of impact and let their debris play on by itself. */
import * as T from 'three';
import { M, MT, TX, fbm, grad, hash, paint, tex } from './textures.js';
import { ball } from './shapes.js';
import { arc, ease } from './clock.js';

const PI = Math.PI, SPARKS = 260;
const rand = n => (Math.random() - .5) * n;
const flat = (color, opacity = 1) => new T.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, forceSinglePass: true });

/** S is the stage: { scene, clock, look, lamp, camera, boss, team, ledge, shake(n), punch(k) }. */
export function createEffects(S) {
  const { clock, look } = S;

  /* ---------- sparks ---------- */
  const parts = Array.from({ length: SPARKS }, () => ({ life: 0 })), dummy = new T.Object3D(), colour = new T.Color();
  let swarm, head = 0;

  function attach() {
    swarm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ fog: false }), SPARKS);
    swarm.frustumCulled = false;
    parts.forEach((p, i) => { p.life = 0; swarm.setColorAt(i, colour.set(0xffffff)); });
    S.scene.add(swarm);
    update(0);
  }

  /** o: up, g gravity, t seconds, s size, w/h spread, f stretch */
  function burst(x, y, z, cols, n, speed, o = {}) {
    if (clock.still) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 2 * PI, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), s = speed * (.35 + Math.random() * .9);
      swarm.setColorAt(head, colour.set(cols[i % cols.length]));
      Object.assign(parts[head], {
        x: x + rand(o.w || .3), y: y + rand(o.h || .3), z: z + rand(o.w || .3), vx: Math.cos(a) * q * s, vy: u * s + (o.up || 0), vz: Math.sin(a) * q * s,
        g: o.g ?? -9, life: 1, fade: 1 / ((o.t || .6) * (.7 + Math.random() * .6)), size: (o.s || .08) * (.6 + Math.random() * .9), stretch: o.f || 1, spin: Math.random() * 6
      });
      head = (head + 1) % SPARKS;
    }
    swarm.instanceColor.needsUpdate = true;
  }

  function update(dt) {
    parts.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt * p.fade;
        p.vy += p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < .06 && p.g < 0) { p.y = .06; p.vy *= -.35; p.vx *= .6; p.vz *= .6; }
        p.spin += dt * 9;
      }
      const s = p.life > 0 ? p.size * Math.min(1, p.life * 2.2) : 0;
      dummy.position.set(p.x || 0, p.y || 0, p.z || 0);
      dummy.rotation.set(p.spin || 0, (p.spin || 0) * .7, 0);
      dummy.scale.set(s, s * (p.stretch || 1), s);
      dummy.updateMatrix();
      swarm.setMatrixAt(i, dummy.matrix);
    });
    swarm.instanceMatrix.needsUpdate = true;
  }

  /* ---------- building blocks ---------- */
  function drop(o) {
    o.removeFromParent();
    o.traverse(q => { if (q.isMesh) { q.geometry.dispose(); [].concat(q.material).forEach(m => m.userData.once && m.dispose()); } });
  }
  /** Show an object for `ms`, animate it with f(0..1), then remove it. */
  async function temp(o, ms, f = () => {}) {
    if (clock.still) return drop(o);
    o.traverse(q => { if (q.isMesh) [].concat(q.material).forEach(m => { if (m.isMeshBasicMaterial) m.userData.once = true; }); });
    S.scene.add(o);
    await clock.tween(ms, f);
    drop(o);
  }
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); return o; };
  const group = (x, y, z, ...kids) => { const g = new T.Group(); g.position.set(x, y, z); if (kids.length) g.add(...kids); return g; };
  const spot = y => [S.boss.position.x - .5, y + S.ledge, S.boss.position.z + 1.5];
  const flash = (c, power, ms) => { S.lamp.color.set(c); S.lamp.position.set(S.boss.position.x - 1, 2.6, 2); clock.tween(ms, k => { S.lamp.intensity = clock.still ? 0 : power * .1 * (1 - k); }); };

  function ring(x, z, c, r, ms, y = 0) {
    const o = mesh(new T.RingGeometry(.82, 1, 48), flat(c, .9), x, .16 + y, z);
    o.rotation.x = -PI / 2;
    temp(o, ms, k => { o.scale.setScalar(.3 + ease(k) * r); o.material.opacity = .9 * (1 - k); });
  }
  const bossRing = (c, r, ms) => ring(S.boss.position.x, S.boss.position.z, c, r, ms, S.ledge);

  function crescent(r0, r1, a) {
    const g = new T.RingGeometry(r0, r1, 40, 1, -a / 2, a), p = g.attributes.position;
    for (let i = 0; i <= 40; i++) { const an = -a / 2 + a * i / 40, r = r0 + (r1 - r0) * arc(i / 40); p.setXY(i + 41, Math.cos(an) * r, Math.sin(an) * r); }
    return g;
  }
  function swipe(x, y, z, r, turn, c, ms, grow = .55) {
    const g = group(x, y, z, mesh(crescent(r, r * 1.5, 2.6), flat(c, .9)), mesh(crescent(r * 1.13, r * 1.36, 2.4), flat(0xffffff)));
    g.rotation.z = turn;
    temp(g, ms, k => { g.rotation.z = turn + k * 1.2; g.scale.setScalar(.7 + ease(k) * grow); g.children.forEach(m => { m.material.opacity = 1 - k * k; }); });
  }

  /** Ground splitting outward from under the boss. */
  function cracks(c) {
    const v = [];
    for (let i = 0; i < 11; i++) {
      let a = i / 11 * 2 * PI + hash(i, 3) * .5, x = 0, z = 0, w = .17;
      for (let k = 0; k < 3; k++) {
        const l = .55 + hash(i, k) * .75, nx = x + Math.cos(a) * l, nz = z + Math.sin(a) * l * .62, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
        v.push(x - px, 0, z - pz, x + px, 0, z + pz, nx, 0, nz, x + px, 0, z + pz, nx + px * .25, 0, nz + pz * .25, nx, 0, nz);
        x = nx; z = nz; w *= .5; a += (hash(k, i) - .5) * 1.3;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    const o = mesh(g, flat(c, .9), S.boss.position.x - .4, .125 + S.ledge, S.boss.position.z + .9);
    temp(o, 1700, k => { const e = Math.max(.01, Math.min(1, k * 9)); o.scale.set(e, 1, e); o.material.opacity = k > .55 ? (1 - k) * 2 : .9; });
  }

  function bolt(x, z, top, c) {
    const g = new T.Group(), pts = [], up = new T.Vector3(0, 1, 0);
    for (let px = x + .6, y = top; y > 0; y -= .55) { pts.push(new T.Vector3(px, y, z)); px += rand(.75); px += (x - px) * .3; }
    pts.push(new T.Vector3(x, .05, z));
    [[.17, c, .55], [.06, 0xffffff, 1]].forEach(([r, col, o]) => {
      const m = flat(col, o);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], s = mesh(new T.CylinderGeometry(r, r, a.distanceTo(b) * 1.06, 5), m);
        s.position.copy(a).add(b).multiplyScalar(.5);
        s.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
        g.add(s);
      }
    });
    return g;
  }

  /* The comic frame is the only full-screen flash. At most two may start within any second. */
  const flashes = [], centre = new T.Vector3();
  function comic(a, b, c, ms) {
    const now = performance.now();
    while (flashes.length && now - flashes[0] > 1000) flashes.shift();
    if (clock.still || flashes.length > 1) return;
    flashes.push(now);
    S.boss.getWorldPosition(centre);
    centre.y += 1.7;
    centre.project(S.camera);
    look.centre.value.set(centre.x * .5 + .5, centre.y * .5 + .5);
    look.comicA.value.set(a); look.comicB.value.set(b); look.comicC.value.set(c);
    look.seed.value = Math.random() * 50;
    look.comic.value = 1;
    setTimeout(() => { look.comic.value = 0; }, ms);
  }
  const tint = (c, k) => { look.tintColour.value.set(c); look.tint.value = clock.still ? 0 : k; };

  /** The shared weight of a heavy hit: zoom, shake, comic frame, and a frozen beat. */
  async function heavy(colours) {
    S.punch(.8);
    S.shake(.7);
    comic(...colours, 95);
    clock.slow(.05, 130);
    await clock.wait(14);
  }
  function aftermath(col, dust, crack, y = 1.7) {
    const [x, h, z] = spot(y);
    burst(x, h, z, col, 95, 9, { up: 3, t: 1, s: .13, f: 2.4, w: 1.2, h: 1.2 });
    burst(x, .3 + S.ledge, z, dust, 26, 4.5, { up: 5, t: 1, s: .17, w: 2 });
    bossRing(col[0], 5, 560);
    cracks(crack);
    flash(col[1], 80, 420);
  }

  /* ---------- arrows ---------- */
  const UP = new T.Vector3(0, 1, 0), hand = unit => unit.userData.W.getWorldPosition(new T.Vector3());
  /** An arrow pointing along its own +y, with a pale streak behind it when it flies. */
  function arrow(size = 1, streak = 0) {
    const g = group(0, 0, 0, mesh(new T.CylinderGeometry(.028, .028, .95, 6), M(0x8d6040)), mesh(new T.ConeGeometry(.085, .24, 4), M(0xd5dde4), 0, .56, 0), mesh(new T.BoxGeometry(.17, .22, .03), M(0xf4ecd8), 0, -.4, 0));
    if (streak) g.add(mesh(new T.ConeGeometry(.09, streak, 6), flat(0xfff3c8, .75), 0, -.45 - streak / 2, 0));
    if (streak) g.children[3].rotation.x = PI;
    g.scale.setScalar(size);
    return g;
  }
  /** Fly from a to b, rising by `high` on the way, and point along the path. */
  function fly(o, a, b, ms, high = 0) {
    const last = new T.Vector3(), way = new T.Vector3();
    const at = (k, v) => { v.lerpVectors(a, b, k); v.y += arc(k) * high; return v; };
    return temp(o, ms, k => { at(k, o.position); way.subVectors(at(k + .02, last), o.position).normalize(); o.quaternion.setFromUnitVectors(UP, way); });
  }
  const mark = y => new T.Vector3(...spot(y));

  /* ---------- finishers ---------- */

  /** Three feeler bolts under a dark sky, then one huge bolt. */
  async function storm() {
    const B = S.boss.position, z = B.z + 1.5;
    S.dark = 1;
    for (const dx of [-1.6, 1.4, -.3]) {
      temp(bolt(B.x + dx, z - .4, 8.5, 0xb79bff), 90);
      burst(B.x + dx, .3 + S.ledge, z, [0xb79bff, 0xffffff], 12, 3.5, { up: 3, t: .5, s: .08 });
      await clock.wait(75);
    }
    tint(0x5a3fae, .85);
    await clock.wait(60);
    await heavy([0x1d1238, 0xffe45a, 0xfffbe0]);
    S.dark = 0;
    const main = new T.Group();
    for (let i = 0; i < 4; i++) main.add(bolt(B.x - .4 + (i - 1.5) * .22, z, 9, i % 2 ? 0xffd83a : 0xfff3a0));
    temp(main, 300, k => { main.visible = k < .35 || Math.floor(k * 12) % 2 === 0; });
    clock.tween(420, k => tint(0x5a3fae, .85 * (1 - k)));
    aftermath([0xffe45a, 0xffffff, 0xb79bff, 0x8cc47a], [0xb9a893, 0x7a6a66], 0x3a2a1c, 1.2);
  }

  /** Roots burst from the ground, arch over the boss and squeeze. */
  async function verdant() {
    const B = S.boss.position, leaf = M(0x7fae4a), roots = group(B.x - .2, S.ledge, B.z);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 2 * PI + .2, x = Math.cos(a) * 2.7, z = Math.sin(a) * 1.7, h = 2.3 + hash(i, 4) * .9;
      const curve = new T.CatmullRomCurve3([[x * 1.1, -.2, z * 1.1], [x * 1.12, h * .55, z * 1.1], [x * .6, h, z * .65], [-x * .25, h * .72, -z * .2 + .5]].map(q => new T.Vector3(...q)));
      const r = mesh(new T.TubeGeometry(curve, 18, .15 + hash(i, 2) * .09, 7), bark);
      r.castShadow = true;
      roots.add(r);
      for (let k = 1; k < 4; k++) { const p = curve.getPoint(k / 4 + .1), l = mesh(new T.SphereGeometry(.24, 7, 5), leaf, p.x, p.y + .12, p.z); l.scale.set(1, .3, .6); l.rotation.z = rand(2); roots.add(l); }
    }
    let squeeze = 0;
    cracks(0x33401e);
    burst(B.x, .3 + S.ledge, B.z + 1.4, [0x7a5c38, 0x5a4128, 0x9fc060], 30, 3.5, { up: 4, t: .7, s: .12, w: 4 });
    temp(roots, 900, k => {
      const grow = ease(Math.min(1, k * 3.4)), fade = k > .75 ? 1 - ease((k - .75) * 4) : 1, w = 1 - squeeze * .16;
      roots.scale.set(w, Math.max(.01, grow * fade), w);
    });
    await clock.tween(290, k => tint(0x6f9a3a, ease(k) * .5));
    await heavy([0x16300f, 0xd8f08a, 0x0c1a08]);
    squeeze = 1;
    clock.tween(420, k => tint(0x6f9a3a, .5 * (1 - k)));
    aftermath([0xbfe06a, 0xf2ffd0, 0x6f9a3a, 0x8a6a3c], [0x7a5c38, 0x5a4128], 0x33401e);
  }

  function gear(r, teeth, depth, mat) {
    const s = new T.Shape(), n = teeth * 4;
    for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, q = i % 4 < 2 ? r : r * .82; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const hole = new T.Path();
    hole.absarc(0, 0, r * .3, 0, 2 * PI);
    s.holes.push(hole);
    const o = mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1, curveSegments: 10 }), mat);
    o.castShadow = true;
    return o;
  }
  /** Two giant bronze gears roll in from both sides and slam the boss between them. */
  async function forge() {
    const [x, y, z] = spot(1.6), pair = [gear(1.7, 12, .45, bronze), gear(1.45, 10, .45, brass)], g = group(x + .3, y, z, ...pair);
    let gap = 5.5;
    temp(g, 860, k => pair.forEach((o, i) => { const side = i ? 1 : -1; o.position.x = side * gap; o.rotation.z = -side * gap * .8 - k * side * 5; o.scale.setScalar(k > .8 ? Math.max(.01, (1 - k) * 5) : 1); }));
    await clock.tween(290, k => { gap = 5.5 - 4 * k * k; });
    await heavy([0x3a1c08, 0xffcf6a, 0x1c0e06]);
    clock.tween(300, k => { gap = 1.5 + ease(k) * .7; });
    aftermath([0xffb545, 0xfff0c0, 0xe0762f, 0xc58a3c], [0xb9a893, 0x7a6a66], 0x3a2418);
  }

  function blade(k) {
    const g = new T.Group(), steel = M(0xd5dde4, 0x20262c), gold = M(0xd8a94a);
    g.add(mesh(new T.BoxGeometry(.16, 1.7, .05), steel, 0, .85, 0), mesh(new T.ConeGeometry(.113, .36, 4), steel, 0, -.18, 0), mesh(new T.BoxGeometry(.5, .1, .14), gold, 0, 1.72, 0), mesh(new T.CylinderGeometry(.045, .045, .42, 6), M(0x4a3530), 0, 1.98, 0));
    g.children[1].rotation.x = PI;
    g.children[1].scale.z = .35;
    g.scale.setScalar(k);
    g.traverse(o => { o.castShadow = o.isMesh; });
    return g;
  }
  /** A rain of blades pins the ground around the boss, then one giant sword falls. */
  async function steel() {
    const B = S.boss.position;
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, r = 1.7 + hash(i, 8) * 1.1, o = blade(.8 + hash(i, 1) * .4), x = B.x - .3 + Math.cos(a) * r, z = B.z + .7 + Math.sin(a) * r * .55, late = i * .035;
      o.rotation.z = rand(.35);
      temp(o, 780, k => { const q = Math.min(1, Math.max(0, (k - late) * 7)); o.visible = k > late; o.position.set(x, S.ledge + .2 + (1 - q) * 7, z); if (k > .85) o.scale.setScalar(Math.max(.01, (1 - k) * 6)); });
    }
    await clock.wait(270);
    await heavy([0x26303c, 0xf2f6fa, 0x10161e]);
    const [x, , z] = spot(0), big = blade(2.6);
    temp(big, 520, k => { big.position.set(x, S.ledge + .5 + Math.max(0, .12 - k) * 30, z); if (k > .8) big.scale.setScalar(Math.max(.01, (1 - k) * 13)); });
    aftermath([0xe8eef4, 0xffffff, 0x9fb0bd, 0xd8a94a], [0xb9a893, 0x7a6a66], 0x2a2c34);
  }

  /* ---------- everything the stage can call ---------- */
  const library = {
    storm, verdant, forge, steel,
    slash() {
      const [x, y, z] = spot(1.7);
      swipe(x, y, z, 1.05, .7, 0xa8dcff, 260);
      burst(x, y, z, [0xffffff, 0xcfe8ff, 0xffe9a8], 20, 4.5, { up: 1.5, t: .5, s: .07, f: 2.2 });
    },
    /** The arrow on the string while an archer draws. */
    nock({ unit, ms }) {
      const o = arrow(.9), way = new T.Vector3();
      temp(o, ms, k => { unit.userData.R.getWorldPosition(way); o.position.copy(hand(unit)); way.subVectors(o.position, way).normalize(); o.quaternion.setFromUnitVectors(UP, way); o.position.addScaledVector(way, .3 - k * .35); });
    },
    /** A plain shot. Resolves when it hits. */
    async arrow({ unit }) {
      await fly(arrow(1.15, 1.7), hand(unit), mark(1.7), 130, .25);
      const [x, y, z] = spot(1.7);
      burst(x, y, z, [0xffffff, 0xffe9a8, 0xcfe8ff], 22, 5, { up: 1.5, t: .5, s: .07, f: 2.6 });
      const o = mesh(new T.RingGeometry(.8, 1, 28), flat(0xfff3c8, .9), x, y, z);
      temp(o, 220, k => { o.scale.setScalar(.2 + ease(k) * .9); o.material.opacity = 1 - k; });
    },
    /** Straight up into the clouds, to call the storm. */
    async skyshot({ unit }) {
      const a = hand(unit), b = a.clone().add(new T.Vector3(1.2, 8, 0));
      burst(a.x, a.y, a.z, [0xffe45a, 0xffffff, 0xb79bff], 14, 2.4, { up: 3, t: .4, s: .07, f: 2 });
      await fly(arrow(1.15, 2.4), a, b, 120);
    },
    /** The ultimate of an archer: a fan of arrows, one after another. */
    async volley({ unit }) {
      const a = hand(unit), [x, y, z] = spot(1.7);
      S.dark = 0;
      for (let i = 0; i < 12; i++) {
        const b = new T.Vector3(x + rand(2.2), y + rand(1.5), z);
        fly(arrow(1.2, 2.2), a, b, 190, 1 + hash(i, 4) * 2.2).then(() => burst(b.x, b.y, b.z, [0xffd873, 0xff7a3a, 0xffffff], 12, 5.5, { up: 2, t: .6, s: .09, f: 2.4 }));
        if (i % 2) await clock.wait(30);
      }
      await clock.wait(110);
      S.shake(.5);
      bossRing(0xffc860, 5, 700);
      flash(0xffb050, 110, 620);
    },
    /** The critical hit of an archer: one arrow goes straight through. */
    async pierce({ unit }) {
      const a = hand(unit), b = mark(1.8), out = b.clone().add(b.clone().sub(a).normalize().multiplyScalar(6));
      fly(arrow(2.2, 4), a, out, 260);
      await clock.wait(80);
      const turn = Math.atan2(b.y - a.y, b.x - a.x), beam = group(b.x, b.y, b.z + .3, ...[[0xc9281e, .8], [0xffc24a, .48], [0xffffff, .2]].map(([c, w], i) => { const m = mesh(new T.CircleGeometry(1, 4), flat(c), 0, 0, i * .02); m.scale.set(5, w, 1); return m; }));
      beam.rotation.z = turn;
      temp(beam, 430, k => { const w = Math.max(.01, 1 - k * k); beam.scale.set(Math.min(1, .3 + k * 7), w, 1); });
      await heavy([0x8f1712, 0xffe2a0, 0x1c0b10]);
      for (const [r, ms] of [[2.6, 420], [1.5, 300]]) { const o = mesh(new T.RingGeometry(.86, 1, 40), flat(0xffc24a, .95), b.x, b.y, b.z + .2); temp(o, ms, k => { o.scale.setScalar(.2 + ease(k) * r); o.material.opacity = 1 - k; }); }
      aftermath([0xff3b2a, 0xffc24a, 0xffffff, 0x8f1712], [0xb9a893, 0x7a6a66], 0x30202a);
    },
    /** Two giant crossing cuts around a frozen red comic frame. */
    async crit() {
      const [x, y, z] = spot(1.8);
      const cut = turn => {
        const a = new T.PlaneGeometry(1, 1, 24, 1), p = a.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * Math.pow(Math.max(0, Math.cos(p.getX(i) * PI)), 1.4));
        const g = group(x, y, z + .3, mesh(a, flat(0xc9281e)), mesh(a.clone(), flat(0xffc24a)), mesh(a.clone(), flat(0xffffff)));
        g.rotation.z = turn;
        temp(g, 430, k => { const l = 7.6 * Math.min(1, k * 7), w = 1 - k * k; g.children.forEach((m, i) => { m.position.z = i * .02; m.scale.set(Math.max(.01, l * (1 - i * .07)), Math.max(.01, [.95, .6, .28][i] * w), 1); }); });
      };
      cut(.62);
      await clock.wait(80);
      cut(-.62);
      await heavy([0x8f1712, 0xffe2a0, 0x1c0b10]);
      aftermath([0xff3b2a, 0xffc24a, 0xffffff, 0x8f1712], [0xb9a893, 0x7a6a66], 0x30202a);
    },
    shatter() {
      const [x, y, z] = spot(1.8), B = S.boss.position;
      const o = mesh(new T.IcosahedronGeometry(2.1, 1), new T.MeshBasicMaterial({ color: 0xbfe4ff, wireframe: true, transparent: true, fog: false }), B.x, 1.5 + S.ledge, B.z);
      temp(o, 420, k => { o.scale.setScalar(1 + ease(k) * .5); o.material.opacity = 1 - k; });
      burst(x, y, z, [0xbfe4ff, 0x6fb4e0, 0xffffff, 0xf3cf85], 80, 7, { up: 2.5, t: 1.1, s: .15, w: 2, h: 2, f: 1.7 });
      bossRing(0xbfe4ff, 4.2, 620);
      flash(0xbfe4ff, 70, 480);
    },
    /** Light gathers on a fighter before an ultimate. */
    async charge({ unit }) {
      const { x, z } = unit.position, o = mesh(new T.CylinderGeometry(.5, .8, 9, 20, 1, true), flat(0xffcf6a, .5), x, 4.5, z);
      o.add(mesh(new T.CylinderGeometry(.22, .4, 9, 16, 1, true), flat(0xfff6d8, .7)));
      ring(x, z, 0xffd873, 2.2, 600);
      burst(x, .3, z, [0xffd873, 0xfff4cf, 0xe0762f], 44, 1.6, { up: 4.5, g: 0, t: .8, s: .08, w: 1.3, f: 2 });
      S.dark = 1;
      await temp(o, 400, k => { const s = Math.max(.01, k < .3 ? ease(k / .3) : 1 - ease((k - .3) / .7) * .85); o.scale.set(s, 1, s); o.rotation.y = k * 5; });
    },
    async ultimate() {
      const [x, y, z] = spot(1.7);
      S.dark = 0;
      for (let i = 0; i < 4; i++) {
        swipe(x, y, z, 1.7, i * .85, [0xffb03a, 0xff6a3a][i % 2], 340, .75);
        burst(x, y, z, [0xffd873, 0xff7a3a, 0xffffff], 26, 7.5, { up: 2, t: .75, s: .1, f: 2.4 });
        await clock.wait(40);
      }
      S.shake(.5);
      bossRing(0xffc860, 5, 700);
      flash(0xffb050, 110, 620);
    },
    guard() {
      S.team.forEach((g, i) => {
        if (g.userData.fallen) return;
        const edge = mesh(new T.RingGeometry(.68, .79, 6), flat(0xe2f6ff, .95)), o = mesh(new T.CircleGeometry(.77, 6), flat(0x7fd0ff, .4), g.position.x + .5, 1.15, g.position.z + .35);
        o.rotation.y = .5;
        o.add(edge);
        temp(o, 640, k => { o.scale.setScalar(Math.max(.01, ease(Math.min(1, k * 4 - i * .2 < 0 ? 0 : k * 4 - i * .2)))); o.material.opacity = .4 * (1 - k); edge.material.opacity = .95 * (1 - k * k); });
      });
    },
    heal({ unit }) {
      const { x, z } = unit.position;
      burst(x, .5, z, [0xa5e6a0, 0xf8f0b0, 0x6cc47a], 24, .7, { up: 2.2, g: .4, t: 1.1, s: .075, w: 1, h: .5 });
      ring(x, z, 0x9be695, 1.1, 620);
    },
    step({ unit }) { burst(unit.position.x, .12, unit.position.z, [0xf1e4a4, 0xd9cfb8], 9, 1.3, { up: .8, g: -3, t: .45, s: .08, w: .6, h: .1 }); },
    ko({ unit }) { burst(unit.position.x, 1, unit.position.z, [0xf3cf85, 0xffffff, 0x8fb4d8], 30, 1.2, { up: 1.8, g: .5, t: 1.3, s: .07, h: 1.6 }); },
    /** A curling wave rolls from the boss over the team. */
    wave({ big, wide }) {
      const size = big ? 1.25 : .8, s = new T.Shape();
      s.moveTo(3.4, 0);
      s.bezierCurveTo(2, .3, 1.5, 2.5, -.1, 2.75);
      s.bezierCurveTo(-1.2, 2.85, -1.75, 2.1, -1.5, 1.5);
      s.bezierCurveTo(-1.2, 2, -.6, 2, -.45, 1.45);
      s.bezierCurveTo(-.3, .8, -.7, .3, -1.5, 0);
      const geo = new T.ExtrudeGeometry(s, { depth: 4.2, bevelEnabled: true, bevelSize: .12, bevelThickness: .25, bevelSegments: 2, curveSegments: 14, steps: 1 });
      const o = group(0, 0, -.4, mesh(geo, [waveFace, M(0x3f8fa6, 0x0c2a33)]));
      for (let i = 0; i < 26; i++) { const t = hash(i, 5); ball(o, .16 + hash(i, 6) * .2, 0xf2fbfa, -1.55 + t * 1.6, 1.6 + Math.sin(t * 2.6) * 1.15, hash(i, 8) * 4.3).castShadow = false; }
      temp(o, 900, k => {
        o.position.x = wide ? 6 - k * 14.5 : 3 - k * 11.5;
        const h = Math.min(1, k * 5) * Math.min(1, (1 - k) * 4);
        o.scale.set(size, Math.max(.02, h * size), 1);
        if (Math.random() < .7) burst(o.position.x - 1.2, 2.3 * h * size, .3 + Math.random() * 3, [0xffffff, 0xcdeef0, 0x8fc9cf], 5, 2.4, { up: 1.8, t: .6, s: .1 });
      });
    },
    async fall() {
      const p = S.boss.position;
      flash(0xfff0c0, 70, 900);
      for (let i = 0; i < 4; i++) {
        burst(p.x + rand(2), 1.2 + S.ledge + Math.random() * 1.6, p.z + 1, [0xffd873, 0xffffff, 0x8fd4ff], 34, 4.5, { up: 3, g: -1, t: 1.3, s: .11 });
        bossRing(i % 2 ? 0xffd873 : 0x9fdcff, 3 + i, 600);
        await clock.wait(180);
      }
    }
  };
  const bark = MT(TX.wood([0x3a2a1c, 0x5a4128, 0x7a5c38, 0x94794c]), 1, 3);
  const bronze = MT(TX.stone([0x4e3218, 0x7a5024, 0x9c6c32, 0xbd8c48]), .5, .5), brass = MT(TX.stone([0x6b4c20, 0x94702e, 0xb8923f, 0xd9b765]), .5, .5);
  const waveFace = MT(paint(64, 64, [0x2f6f88, 0x3f8fa6, 0x63b3bd, 0x9fd8d6, 0xeefaf6], (x, y) => (1 - y / 64) * .85 + (fbm(x / 6, y / 11, 3) - .5) * .8), .33, .33, { emissive: 0x0c2a33 });
  const sample = tex(paint(2, 2, [0xffffff], () => 0));

  return {
    names: Object.keys(library), attach, update, burst,
    async play(name, info = {}) { await library[name](info); },
    /** One object of every effect material, drawn once so the first hit does not stall on shader compiles. */
    warm(draw) {
      const g = new T.Group(), geo = new T.BoxGeometry(.01, .01, .01);
      [flat(0xffffff, .5), M(0xd5dde4, 0x20262c), waveFace, new T.MeshToonMaterial({ map: sample, gradientMap: grad }), new T.MeshBasicMaterial({ wireframe: true, transparent: true, fog: false })].forEach(m => {
        const o = mesh(geo, m, 0, 1, 0);
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;
        g.add(o);
      });
      S.scene.add(g);
      draw();
      S.scene.remove(g);
      geo.dispose();
    }
  };
}
