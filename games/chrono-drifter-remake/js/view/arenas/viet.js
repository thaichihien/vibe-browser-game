/* Đình làng chân núi Tản: a village hall by the river, karst mountains in the mist. */
import * as T from 'three';
import { M, MT, TX, fbm, grad, hash, noise, paint, tex } from '../textures.js';
import { add, ball, box, cone, cyl, roof, tube } from '../shapes.js';
import { backdrop, bush, facets, grass, ground, pads, rock, wx, wz } from './common.js';

const PI = Math.PI;

export function build(w, lineup) {
  const karst = (x, n) => {
    const a = x / 58 + n * 5.3,
      i = Math.floor(a),
      f = a - i,
      t = 0.35 + hash(i, n) * 0.65;
    return Math.max(0.06, t * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(f - 0.5) * 2, 3.2)), 0.75)) + fbm(x / 9, n, 3) * 0.12;
  };
  const rk = (x, y, k, n) => {
    const v = fbm(x / 5 + n * 9, y / 24, 4),
      m = fbm(x / 14, y / 12 + n * 4, 3);
    return m > 0.52 ? 0.1 + v * 0.4 : 0.55 + (v - 0.4) * 1.1;
  };
  const R1 = [0x7c9182, 0x8da28f, 0xa3b39d, 0xbac4a9, 0xd0d3b4];
  w.add(
    backdrop(
      'viet',
      [0x86aab4, 0x9bbab9, 0xb3c9bb, 0xcdd6bb, 0xe4deb6, 0xf0dfae],
      [
        { y: 232, h: 150, shape: karst, ramp: R1, shade: rk, mist: 0xd9d9b8, fog: 0.85 },
        {
          y: 246,
          h: 105,
          shape: (x, n) => karst(x + 170, n + 2),
          ramp: [0x4f6b58, 0x638068, 0x7e977a, 0x9bab88, 0xb9be98],
          shade: rk,
          mist: 0xc3cba8,
          fog: 0.8
        },
        {
          y: 262,
          h: 34,
          shape: x => 0.35 + 0.55 * fbm(x / 13, 3, 3),
          ramp: [0x3b5a3c, 0x4d7046, 0x678a52, 0x88a464],
          shade: (x, y) => 0.5 + (noise(x / 3, y / 2.5) - 0.5) * 1.3,
          mist: 0xa7b98a,
          fog: 0.35
        }
      ]
    )
  );
  w.add(
    ground('viet', [0x56683a, 0x6b7d42, 0x82944e, 0x9ca95c, 0xb5ae6e, 0xc6b783, 0xd6c896], (x, y) => {
      const X = wx(x),
        Z = wz(y),
        path = Math.abs(Z - 1.6 + Math.sin(X * 0.3) * 0.8),
        n = fbm(x / 20, y / 10, 4) - 0.5;
      if (Z < -6.4) {
        const t = (Z + n * 1.2) * 1.1;
        return ((t % 1) + 1) % 1 < 0.16 ? 0.72 : 0.18 + (x % 5 < 2 ? 0.2 : 0) + hash(Math.floor(x / 3), y) * 0.18;
      }
      return path < 1.5 + n * 1.6 ? 0.78 + n * 0.55 : 0.32 + n * 0.75 + (hash(x, y) > 0.93 ? 0.13 : 0);
    })
  );
  const wood = MT(TX.wood([0x432a22, 0x61402f, 0x7f573d, 0x9b7050]), 2, 2),
    red = MT(TX.wood([0x6b2620, 0x87342a, 0xa04536, 0xb65b45]), 1, 1),
    stone = MT(TX.stone([0x5a5c50, 0x767766, 0x949380, 0xb1ae98]), 2, 2),
    T1 = MT(TX.tile([0x5b2d24, 0x7c4030, 0x9b553c, 0xb56d4b, 0xcb8a61]), 1, 1),
    gold = M(0xd8ab52);
  // village hall
  const s = new T.Group();
  s.position.set(-5.4, 0, -4.9);
  s.rotation.y = 0.4;
  w.add(s);
  box(s, 5.4, 0.55, 3.6, stone, 0, 0.27, 0);
  for (let i = 0; i < 3; i++) box(s, 1.8, 0.18, 0.32, stone, 0, 0.44 - i * 0.17, 1.95 + i * 0.3);
  box(s, 4.1, 1.8, 2, red, 0, 1.45, -0.2);
  [-1.35, 0, 1.35].forEach(x => {
    box(s, 0.95, 1.5, 0.06, MT(TX.wood([0x3a231c, 0x553529, 0x6d4735]), 2, 1), x, 1.3, 0.83);
    [-0.16, 0.16].forEach(q => box(s, 0.22, 0.5, 0.08, gold, x + q, 1.65, 0.84));
  });
  [-2.2, -0.75, 0.75, 2.2].forEach(x => {
    cyl(s, 0.13, 0.13, 2, red, x, 1.55, 1.35);
    cyl(s, 0.2, 0.22, 0.16, stone, x, 0.62, 1.35);
  });
  box(s, 4.9, 0.2, 0.18, red, 0, 2.5, 1.35);
  roof(s, 6.9, 4.9, 1.7, 3.1, 0.75, T1, 0, 2.5, 0);
  box(s, 3.2, 0.2, 0.24, 0x6b2f26, 0, 4.22, 0);
  [-1, 1].forEach(q =>
    tube(
      s,
      [
        [1.5 * q, 4.25, 0],
        [1.75 * q, 4.45, 0],
        [1.6 * q, 4.72, 0]
      ],
      0.11,
      0.03,
      gold,
      10,
      7
    )
  );
  add(s, new T.SphereGeometry(0.16, 12, 10), gold, 0, 4.48, 0);
  [-1.45, 1.45].forEach(x => {
    ball(s, 0.2, M(0xc23b2e, 0x4a0c06), x, 2.05, 1.55, 1, 1.15, 1);
    cyl(s, 0.1, 0.1, 0.05, gold, x, 2.29, 1.55);
    cyl(s, 0.015, 0.03, 0.24, gold, x, 1.72, 1.55);
  });
  // river and bridge
  const water = new T.Mesh(
    new T.PlaneGeometry(60, 3.4),
    new T.MeshToonMaterial({
      map: tex(paint(256, 64, [0x3f7480, 0x4f8890, 0x669fa1, 0x8bbab1, 0xc3dcc6], (x, y) => 0.36 + (fbm(x / 22, y / 3.4, 3) - 0.5) * 1.3)),
      gradientMap: grad
    })
  );
  water.material.map.repeat.set(3, 1);
  water.rotation.x = -PI / 2;
  water.position.set(0, 0.045, -5.3);
  water.receiveShadow = true;
  w.add(water);
  w.userData.water = water;
  const br = new T.Group();
  br.position.set(4.6, 0, -5.3);
  br.rotation.y = 0.16;
  w.add(br);
  for (let i = 0; i < 13; i++) {
    const t = (i - 6) / 6,
      y = 0.75 - t * t * 0.55;
    box(br, 1.5, 0.09, 0.36, wood, 0, y, t * 2.1);
    if (i % 3 === 0)
      [-0.72, 0.72].forEach(x => {
        box(br, 0.1, 0.75, 0.1, red, x, y + 0.38, t * 2.1);
        ball(br, 0.08, gold, x, y + 0.8, t * 2.1);
      });
  }
  [-0.72, 0.72].forEach(x =>
    tube(
      br,
      [
        [x, 0.9, -2.1],
        [x, 1.36, -1],
        [x, 1.46, 0],
        [x, 1.36, 1],
        [x, 0.9, 2.1]
      ],
      0.045,
      0.045,
      red,
      20,
      6
    )
  );
  // bamboo, banana trees, rocks, grass, lotus
  const bl = MT(TX.leaf([0x3c5a30, 0x537440, 0x73924f, 0x9bb267]), 1, 1),
    bam = M(0x8d9c55);
  const bamboo = (x, z, n) => {
    for (let i = 0; i < n; i++) {
      const X = x + (hash(i, x) - 0.5) * 1.6,
        l = (hash(i, z) - 0.4) * 1.5,
        H = 4.2 + hash(i, 2) * 1.6;
      tube(
        w,
        [
          [X, 0, z],
          [X + l * 0.2, H * 0.5, z],
          [X + l, H, z + 0.3]
        ],
        0.07,
        0.025,
        bam,
        12,
        6
      );
      for (let k = 0; k < 9; k++) {
        const t = 0.4 + k * 0.07,
          o = add(w, new T.SphereGeometry(0.42, 8, 5), bl, X + l * t * t + (hash(k, i) - 0.5) * 1.1, H * t + 0.1, z + (hash(i, k) - 0.5) * 0.7);
        o.scale.set(1, 0.16, 0.4);
        o.rotation.z = (hash(k, i + 4) - 0.5) * 1.4;
      }
    }
  };
  bamboo(-10.2, -3.4, 7);
  bamboo(9.4, -4, 7);
  bamboo(0.6, -8.6, 5);
  const banana = (x, z, k) => {
    cyl(w, 0.1 * k, 0.15 * k, 1.5 * k, M(0x93985a), x, 0.75 * k, z);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + x,
        g = new T.PlaneGeometry(0.5 * k, 1.7 * k, 2, 8),
        p = g.attributes.position;
      for (let q = 0; q < p.count; q++) {
        const t = p.getY(q) / (1.7 * k) + 0.5;
        p.setXYZ(
          q,
          p.getX(q) * Math.sin(Math.min(1, t * 1.05 + 0.05) * PI) * 1.15,
          1.45 * k + Math.sin(t * 2.1) * 0.95 * k - t * t * 0.55 * k,
          t * 1.45 * k
        );
      }
      g.computeVertexNormals();
      const o = add(w, g, MT(TX.cloth([0x4b7038, 0x668b45, 0x88a955, 0xabc26c]), 1, 2, { side: T.DoubleSide }), x, 0, z);
      o.rotation.y = a;
    }
  };
  banana(-8.2, -0.9, 1.25);
  banana(7.5, -2.9, 1.2);
  banana(8.7, -1.7, 1);
  const cap = MT(TX.leaf([0x4c6636, 0x688347, 0x8aa35a]), 1, 1);
  [
    [-7.6, 1.2, 0.7],
    [-8.7, 1.9, 0.9],
    [7.4, 1, 0.7],
    [8.6, 0.6, 0.95],
    [6.6, 2, 0.35],
    [1, -3.4, 0.4]
  ].forEach(q => rock(w, q[0], q[1], q[2], stone, cap));
  [
    [-1.6, -3.6, 0.42],
    [2.2, -3.5, 0.36],
    [7, -3.6, 0.55],
    [-8.6, -2.4, 0.55]
  ].forEach(q => bush(w, q[0], q[1], q[2], bl));
  [
    [-7.3, 3.4],
    [4.8, 1.8],
    [-1.1, 3.5],
    [6.2, -1],
    [-0.3, -2.9],
    [5, 3],
    [-6.6, -0.8]
  ].forEach(q => grass(w, q[0], q[1], 13, [0x5f7a3a, 0x7d9548, 0xa2ab5c]));
  [-3, -1.9, 0.3, 1.6, 2.6, 7.4].forEach((x, i) => {
    cyl(w, 0.3, 0.3, 0.03, M(0x5e8a4c), x, 0.08, -4.4 - (i % 3) * 0.55);
    if (i % 2)
      for (let k = 0; k < 6; k++) {
        const o = cone(w, 0.06, 0.24, M(0xe7a0a6), x + Math.cos(k) * 0.07, 0.24, -4.4 - (i % 3) * 0.55 + Math.sin(k) * 0.07, 5);
        o.rotation.set(Math.sin(k) * 0.5, 0, -Math.cos(k) * 0.5);
      }
  });
  const pl = MT(TX.stone([0x9c9560, 0xb3a872, 0xc7b985, 0xd7ca9a]), 3, 3);
  pads(w, lineup, pl, M(0x6a6a3c), stone);
  return {
    bg: 0xcdd2b0,
    fog: [0xcfd4b2, 17, 48],
    sun: [0xffe6b4, 2.05, [3, 10, 12]],
    amb: [0xd6e0dc, 0x6f7a55, 1.45],
    dust: [0xf1e4a4, 26, 0.035, -0.12]
  };
}
