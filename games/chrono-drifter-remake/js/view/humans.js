/* Fighters, built from smooth shapes. buildHuman(look) returns a rig whose limbs the stage animates. */
import * as T from 'three';
import { M, MT, TX } from './textures.js';
import { add, ball, box, cone, cyl, lathe, tube } from './shapes.js';

const PI = Math.PI;

/** Colour ramps run dark to light. */
export const LOOKS = {
  hungdao: {
    cloth: [0x7a2a24, 0x9a3a2e, 0xb5503c, 0xc96c50],
    trim: 0xe0b45a,
    pants: [0x4c3a34, 0x62503f, 0x7d6850],
    hat: 'helm',
    armor: [0x3a2a20, 0x8e6c36, 0xb58f4a, 0xdcbd72],
    wp: 'sword',
    cape: [0x6e2420, 0x8d3229, 0xa84838],
    beard: 1,
    hair: 0x3a2d2a
  },
  sontinh: {
    cloth: [0x40552f, 0x566f3c, 0x70894c, 0x8fa462],
    trim: 0xb98a4a,
    pants: [0x574232, 0x70573f, 0x8a6f50],
    hat: 'khan',
    wp: 'axe',
    beard: 1,
    cape: [0x5c4028, 0x785637, 0x94704a],
    skin: 0xc98f68
  },
  xathu: {
    cloth: [0x2f6268, 0x417c80, 0x5b9896, 0x82b4ab],
    trim: 0xf0e2bd,
    pants: [0x5a4a42, 0x726053, 0x8d7a68],
    bun: 1,
    hat: 'khan',
    wp: 'bow',
    coat: 0.4
  },
  linhgiao: {
    cloth: [0x6a4a30, 0x86623f, 0xa27c52, 0xbb9868],
    trim: 0x9c3a30,
    pants: [0x4b423a, 0x625648, 0x7a6c5a],
    hat: 'non',
    wp: 'spear',
    skin: 0xc48a64
  }
};

export function buildHuman(d) {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const skin = M(d.skin || 0xe2ab84),
    cloth = MT(TX.cloth(d.cloth), 2, 1),
    trim = M(d.trim),
    pants = MT(TX.cloth(d.pants), 1, 1),
    hair = M(d.hair || 0x3a2b33),
    boot = M(d.boot || 0x4b3630);
  [-1, 1].forEach(s => {
    tube(
      b,
      [
        [0.11 * s, 0.92, 0],
        [0.15 * s, 0.55, 0.05 * -s],
        [0.17 * s, 0.16, 0.07 * -s]
      ],
      0.125,
      0.085,
      pants,
      10,
      10,
      0.02
    );
    tube(
      b,
      [
        [0.17 * s, 0.3, 0.07 * -s],
        [0.17 * s, 0.1, 0.07 * -s]
      ],
      0.095,
      0.09,
      boot,
      6
    );
    ball(b, 0.1, boot, 0.17 * s, 0.07, 0.07 * -s + 0.07, 1, 0.72, 1.6);
  });
  lathe(
    b,
    [
      [0.01, 0.82],
      [0.21, 0.84],
      [0.2, 1.02],
      [0.235, 1.24],
      [0.25, 1.38],
      [0.17, 1.5],
      [0.07, 1.55]
    ],
    cloth,
    0.74
  );
  if (d.coat)
    lathe(
      b,
      [
        [0.2, 1.03],
        [0.26, 0.84],
        [0.33, d.coat],
        [0.31, d.coat]
      ],
      cloth,
      0.8
    );
  cyl(b, 0.215, 0.22, 0.08, trim, 0, 1.02, 0, 18).scale.z = 0.78;
  const lap = box(b, 0.06, 0.5, 0.02, trim, -0.03, 1.27, 0.175);
  lap.rotation.z = 0.28;
  cyl(b, 0.065, 0.08, 0.12, skin, 0, 1.57, 0);
  const h = new T.Group();
  h.position.set(0, 1.78, 0.015);
  b.add(h);
  ball(h, 0.19, skin, 0, 0, 0, 0.93, 1.08, 0.96);
  ball(h, 0.12, skin, 0, -0.1, 0.045, 1, 0.9, 1);
  [-1, 1].forEach(s => {
    ball(h, 0.04, skin, 0.18 * s, -0.02, 0, 0.6, 1.2, 1);
    box(h, 0.05, 0.075, 0.02, 0x2d2130, 0.072 * s, -0.012, 0.178);
    box(h, 0.018, 0.024, 0.02, 0xffffff, 0.062 * s, 0.012, 0.186);
    box(h, 0.075, 0.018, 0.02, hair, 0.075 * s, 0.062, 0.178).rotation.z = -0.12 * s;
  });
  box(h, 0.05, 0.014, 0.02, 0xa3594d, 0, -0.12, 0.165);
  ball(h, 0.024, skin, 0, -0.055, 0.185);
  if (!d.bald) {
    ball(h, 0.205, hair, 0, 0.045, -0.03, 1, 1.02, 0.98);
    [-0.13, -0.05, 0.04, 0.12].forEach((x, i) => {
      const c = cone(h, 0.055, 0.17, hair, x, 0.125, 0.15 - Math.abs(x) * 0.3, 6);
      c.rotation.set(2.75, 0, x * 2.4);
    });
    [-1, 1].forEach(s => {
      const c = cone(h, 0.05, 0.22, hair, 0.17 * s, -0.06, 0.05, 6);
      c.rotation.x = PI;
    });
  }
  if (d.tail) {
    ball(h, 0.07, trim, 0, 0.16, -0.19);
    tube(
      h,
      [
        [0, 0.16, -0.2],
        [0, 0.1, -0.38],
        [0.03, -0.2, -0.36],
        [0.05, -0.42, -0.28]
      ],
      0.07,
      0.02,
      hair,
      14
    );
  }
  if (d.bun) {
    ball(h, 0.09, hair, 0, 0.24, -0.06);
    const p = cyl(h, 0.012, 0.012, 0.3, trim, 0, 0.25, -0.06);
    p.rotation.z = PI / 2;
  }
  // armour, scarf, hats
  if (d.armor) {
    const A = MT(TX.lame(d.armor), 2, 1);
    lathe(
      b,
      [
        [0.215, 1.03],
        [0.25, 1.24],
        [0.262, 1.38],
        [0.2, 1.47]
      ],
      A,
      0.78
    );
    [-1, 1].forEach(s => {
      const q = add(b, new T.SphereGeometry(0.17, 14, 8, 0, 2 * PI, 0, PI / 2), A, 0.3 * s, 1.34, 0);
      q.scale.set(0.85, 1.05, 1);
      q.rotation.z = -0.5 * s;
    });
    for (let i = 0; i < 5; i++) {
      const an = (i - 2) * 0.62,
        q = box(b, 0.15, 0.3, 0.03, A, Math.sin(an) * 0.28, 0.86, Math.cos(an) * 0.22);
      q.rotation.set(-0.18, an, 0);
    }
  }
  if (d.scarf) {
    const S = MT(TX.cloth(d.scarf), 1, 1);
    const t = add(b, new T.TorusGeometry(0.13, 0.06, 8, 16), S, 0, 1.55, 0.01);
    t.rotation.x = PI / 2;
    tube(
      b,
      [
        [-0.05, 1.55, -0.12],
        [-0.2, 1.5, -0.35],
        [-0.35, 1.3, -0.55],
        [-0.55, 1.32, -0.72]
      ],
      0.055,
      0.035,
      S,
      14,
      6
    );
  }
  if (d.cape) {
    const g2 = new T.PlaneGeometry(0.75, 1.15, 8, 8),
      a = g2.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        k = (0.575 - y) / 1.15;
      a.setXYZ(i, x * (0.7 + k * 0.6), y, -0.19 - k * 0.24 + Math.cos(x * 14) * 0.035 * k);
    }
    g2.computeVertexNormals();
    add(b, g2, MT(TX.cloth(d.cape), 1, 1, { side: T.DoubleSide }), 0, 0.92, 0);
  }
  const straw = d.hat && MT(TX.straw([0x8a6a3c, 0xb08c50, 0xcdaa68, 0xe2c788]), 3, 1);
  if (d.hat === 'non') cone(h, 0.43, 0.27, straw, 0, 0.24, 0, 22);
  if (d.hat === 'kasa') {
    lathe(
      h,
      [
        [0.0, 0.3],
        [0.12, 0.27],
        [0.4, 0.12],
        [0.41, 0.1]
      ],
      straw
    );
  }
  if (d.hat === 'helm') {
    const q = MT(TX.lame(d.armor), 2, 1);
    add(h, new T.SphereGeometry(0.235, 18, 10, 0, 2 * PI, 0, PI * 0.52), q, 0, 0.06, -0.01);
    lathe(
      h,
      [
        [0.22, 0.07],
        [0.32, -0.02],
        [0.33, -0.03]
      ],
      q
    );
    cone(h, 0.035, 0.2, trim, 0, 0.37, 0, 8);
    if (d.horn)
      [-1, 1].forEach(s =>
        tube(
          h,
          [
            [0.05 * s, 0.14, 0.21],
            [0.17 * s, 0.26, 0.24],
            [0.2 * s, 0.42, 0.2]
          ],
          0.026,
          0.008,
          M(0xe3bd57),
          8,
          6
        )
      );
    else
      tube(
        h,
        [
          [0, 0.46, 0],
          [0.02, 0.5, -0.12],
          [0.04, 0.34, -0.26]
        ],
        0.04,
        0.015,
        M(0xb23a32),
        8,
        6
      );
  }
  if (d.hat === 'khan') {
    const q = add(h, new T.TorusGeometry(0.185, 0.045, 8, 20), trim, 0, 0.13, -0.01);
    q.rotation.x = PI / 2 - 0.18;
    q.scale.z = 1.5;
  }
  if (d.beard) {
    const q = cone(h, 0.09, 0.26, hair, 0, -0.24, 0.1, 10);
    q.rotation.x = PI - 0.1;
  }
  // arms
  const arm = (s, elbow, hand) => {
    const a = new T.Group();
    a.position.set(0.255 * s, 1.4, 0);
    b.add(a);
    tube(a, [[0, 0, 0], elbow, hand], 0.088, 0.062, cloth, 10, 10, 0.012);
    tube(
      a,
      [[hand[0] - (hand[0] - elbow[0]) * 0.22, hand[1] - (hand[1] - elbow[1]) * 0.22, hand[2] - (hand[2] - elbow[2]) * 0.22], hand],
      0.07,
      0.07,
      trim,
      4
    );
    ball(a, 0.062, skin, hand[0], hand[1] - 0.02, hand[2] + 0.04);
    return a;
  };
  const R = arm(-1, [-0.1, -0.27, -0.02], [-0.06, -0.42, 0.22]),
    L = arm(1, [0.12, -0.27, 0], [0.05, -0.4, 0.24]);
  const w = new T.Group();
  w.position.set(-0.06, -0.44, 0.27);
  R.add(w);
  const steel = M(0xd5dde4),
    dk = M(0x4a3530),
    gold = M(0xd8a94a);
  if (d.wp === 'sword') {
    cyl(w, 0.02, 0.02, 0.24, dk, 0, -0.02, 0);
    box(w, 0.13, 0.025, 0.06, gold, 0, 0.11, 0);
    box(w, 0.032, 0.86, 0.075, steel, 0, 0.55, 0);
    box(w, 0.034, 0.84, 0.02, 0xffffff, 0, 0.55, 0.04);
    w.rotation.x = 0.75;
  }
  if (d.wp === 'spear') {
    cyl(w, 0.024, 0.024, 2.2, MT(TX.wood([0x4c2f22, 0x6e4730, 0x8d6040]), 1, 1), 0, 0.3, 0, 8);
    const q = cone(w, 0.065, 0.32, steel, 0, 1.54, 0, 4);
    q.scale.z = 0.5;
    cyl(w, 0.05, 0.03, 0.09, M(0xb23a32), 0, 1.36, 0);
    w.rotation.x = 0.3;
  }
  if (d.wp === 'staff') {
    cyl(w, 0.028, 0.028, 2, MT(TX.wood([0x4c2f22, 0x6e4730, 0x8d6040]), 1, 1), 0, 0.3, 0, 8);
    const q = add(w, new T.TorusGeometry(0.12, 0.022, 8, 18), gold, 0, 1.42, 0);
    [-1, 1].forEach(s => add(w, new T.TorusGeometry(0.045, 0.012, 6, 10), gold, 0.11 * s, 1.35, 0));
    w.rotation.x = 0.18;
  }
  if (d.wp === 'axe') {
    cyl(w, 0.03, 0.03, 1.2, MT(TX.wood([0x4c2f22, 0x6e4730, 0x8d6040]), 1, 1), 0, 0.22, 0, 8);
    const q = cyl(w, 0.26, 0.26, 0.045, steel, 0, 0.68, 0.1, 20);
    q.rotation.z = PI / 2;
    q.scale.set(1, 1, 0.8);
    w.rotation.x = 0.5;
  }
  if (d.wp === 'bow') {
    tube(
      w,
      [
        [0, -0.62, -0.16],
        [0, -0.32, 0.06],
        [0, 0, 0.02],
        [0, 0.32, 0.06],
        [0, 0.62, -0.16]
      ],
      0.024,
      0.02,
      MT(TX.wood([0x5a2e22, 0x7e4630, 0xa36442]), 1, 1),
      18,
      6
    );
    cyl(w, 0.006, 0.006, 1.24, M(0xf4ecd8), 0, 0, -0.16, 5);
    const q = cyl(b, 0.07, 0.06, 0.5, MT(TX.wood([0x4c2f22, 0x6e4730, 0x8d6040]), 1, 1), -0.1, 1.3, -0.24);
    q.rotation.z = 0.4;
    [0, 1, 2].forEach(i => box(b, 0.02, 0.14, 0.06, 0xf4ecd8, -0.2 + i * 0.04, 1.58, -0.24));
    w.rotation.x = 0.15;
  }
  b.traverse(o => o.isMesh && (o.userData.body = 1));
  g.userData = { b, h, R, L, W: w, tilt: w.rotation.x, ranged: d.wp === 'bow' };
  return g;
}
