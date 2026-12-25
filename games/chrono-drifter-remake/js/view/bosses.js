/* Bosses. buildBoss(key) returns a rig with its own idle motion in update(t). */
import * as T from 'three';
import { M, MT, TX, paint, fbm } from './textures.js';
import { add, ball, box, cone, lathe, tube } from './shapes.js';

const PI = Math.PI;

const BOSSES = {
  kimquy() {
    const g = new T.Group(),
      b = new T.Group();
    g.add(b);
    const skin = MT(TX.scale([0x3f4a35, 0x56654a, 0x6f8160, 0x8b9c76, 0xaab78e]), 3, 2),
      gold = M(0xd9a845),
      horn = M(0xe9dcb6);
    // shell pattern: hexagonal plates, dark at the seams
    const shell = paint(128, 64, [0x33261f, 0x4d3826, 0x6e5030, 0x92703e, 0xb8935a], (x, y) => {
      let a = 99,
        c = 99;
      for (let j = -1; j < 6; j++)
        for (let i = -1; i < 9; i++) {
          const px = i * 16 + (j & 1) * 8,
            py = j * 13 + 4,
            q = Math.hypot(x - px, (y - py) * 1.15);
          if (q < a) {
            c = a;
            a = q;
          } else if (q < c) c = q;
        }
      const e = c - a;
      return e < 1.6 ? 0.04 : 0.95 - a * 0.075 + (fbm(x / 5, y / 5) - 0.5) * 0.35;
    });
    const s = add(b, new T.SphereGeometry(1.55, 32, 16, 0, 2 * PI, 0, PI / 2), MT(shell, 2, 1), 0, 0.85, 0);
    s.scale.set(1.12, 0.88, 1);
    lathe(
      b,
      [
        [1.62, 0.98],
        [1.86, 0.84],
        [1.84, 0.74],
        [1.4, 0.66],
        [0.1, 0.6]
      ],
      MT(TX.stone([0x5b452e, 0x80643e, 0xa58554, 0xc3a670]), 6, 1)
    ).scale.x = 1.06;
    const moss = MT(TX.leaf([0x2f4a2c, 0x47683a, 0x648a4a, 0x8aac60]), 2, 2);
    [
      [-0.5, 1.95, 0.7, 0.5],
      [0.55, 2.05, 0.35, 0.42],
      [0.1, 2.2, -0.3, 0.55],
      [-1.1, 1.5, 0.5, 0.32]
    ].forEach(q => ball(b, q[3], moss, q[0], q[1], q[2], 1.2, 0.4, 1));
    [
      [-1.1, 0.95],
      [1.05, 0.95],
      [-1.1, -0.9],
      [1.1, -0.9]
    ].forEach(p => {
      tube(
        b,
        [
          [p[0], 0.85, p[1] * 0.8],
          [p[0] * 1.18, 0.5, p[1] * 1.1],
          [p[0] * 1.18, 0.12, p[1] * 1.2]
        ],
        0.36,
        0.3,
        skin,
        10,
        12
      );
      [-1, 0, 1].forEach(k => (cone(b, 0.07, 0.2, horn, p[0] * 1.18 + k * 0.17, 0.08, p[1] * 1.2 + 0.3, 6).rotation.x = PI / 2));
    });
    const h = new T.Group();
    h.position.set(-1.25, 1.05, 0.65);
    b.add(h);
    tube(
      h,
      [
        [0.2, -0.1, -0.2],
        [-0.35, 0.15, 0.15],
        [-0.62, 0.62, 0.4],
        [-0.8, 0.85, 0.55]
      ],
      0.42,
      0.3,
      skin,
      18,
      12
    );
    const k = new T.Group();
    k.position.set(-0.86, 0.98, 0.62);
    k.rotation.y = -0.72;
    h.add(k);
    ball(k, 0.38, skin, 0, 0.06, 0, 0.95, 0.88, 1.12);
    ball(k, 0.26, skin, 0, -0.04, 0.38, 0.95, 0.7, 1.2);
    ball(k, 0.22, M(0xc3b98c), 0, -0.18, 0.32, 1, 0.4, 1.45);
    [-1, 1].forEach(q => {
      ball(k, 0.075, M(0xf6d873, 0x6a4a00), 0.25 * q, 0.16, 0.27, 0.7, 1, 1);
      box(k, 0.03, 0.1, 0.04, 0x2a1f1c, 0.285 * q, 0.16, 0.33);
      ball(k, 0.11, skin, 0.24 * q, 0.28, 0.24, 1, 0.45, 1.2);
      ball(k, 0.025, 0x2a1f1c, 0.07 * q, 0.04, 0.68);
      tube(
        k,
        [
          [0.16 * q, 0.3, 0],
          [0.3 * q, 0.58, -0.2],
          [0.26 * q, 0.85, -0.48]
        ],
        0.07,
        0.015,
        gold,
        12,
        7
      );
      tube(
        k,
        [
          [0.16 * q, -0.06, 0.6],
          [0.42 * q, -0.05, 0.72],
          [0.6 * q, -0.3, 0.62]
        ],
        0.025,
        0.008,
        horn,
        12,
        5
      );
    });
    tube(
      k,
      [
        [0, -0.24, 0.5],
        [0, -0.5, 0.5],
        [0.04, -0.8, 0.36]
      ],
      0.1,
      0.015,
      horn,
      12,
      7
    );
    for (let i = 0; i < 4; i++) cone(k, 0.06, 0.22, gold, 0, 0.4 - i * 0.03, 0.12 - i * 0.18, 5).rotation.x = -0.5;
    tube(
      b,
      [
        [1.5, 0.8, -0.3],
        [2.1, 0.6, -0.3],
        [2.4, 0.75, -0.2]
      ],
      0.22,
      0.04,
      skin,
      12,
      8
    );
    g.userData = { b, h };
    return g;
  }
};

export const buildBoss = key => BOSSES[key]();
