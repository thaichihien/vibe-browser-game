/* Where everyone stands, and how the camera sees them. No Three.js here, so the tests can check
   that nobody is cut off or hidden at any screen size. */

export const FOV = 30, FIGHTER_SCALE = 1.12, BOSS_SCALE = .98;

/** team: [x, z] per fighter. boss: [x, y, z]. camera: [height, look height, look depth]. pads: [x, z, radius]. */
export const PLACES = {
  face: { boss: [2.9, .1, -1.8], team: [[-1.8, 2.6], [-2.9, 1.6], [-3.9, 2.6], [-5.05, 1.6]], camera: [3.5, 2.25, 0], pads: [[2.75, -1.8, 3.1], [-3.4, 2.05, 2.5]] },
  ranks: { boss: [3.3, .1, -.5], team: [[-.9, 2.1], [-2.4, -.6], [-3.6, 2.3], [-5.3, -.1]], camera: [3.9, 2.1, 0], pads: [[-1.7, .8, 2], [-4.15, 1.1, 2.1], [3.2, -.5, 3]] },
  ring: { boss: [.6, .1, -1.9], team: [[-3.3, -.3], [-1.9, 2.3], [2.9, 2.3], [4.5, -.3]], camera: [5.2, 1.9, .4], pads: [[.6, -.1, 5.3]] },
  ridge: { boss: [2.5, 1.45, -3], team: [[-1.2, 2.9], [-2.5, 1.7], [-3.65, 2.9], [-4.9, 1.7]], camera: [2.5, 2.75, 0], pads: [[-3, 2.3, 2.7]], ledge: true }
};

/** Half the width of the action. Narrow screens pull the camera back until it fits. */
const HALF_WIDTH = 6.35, NEAREST = 15.2, TAN = Math.tan(FOV * Math.PI / 360);

export function cameraFor(lineup, aspect) {
  const [height, lookY, lookZ] = PLACES[lineup].camera;
  return { pos: [.1, height, Math.max(NEAREST, HALF_WIDTH / (TAN * aspect))], look: [-.1, lookY + (aspect < 1.3 ? 1.35 : 0), lookZ] };
}

function projector(lineup, w, h) {
  const { pos, look } = cameraFor(lineup, w / h), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = v => v.map(q => q / Math.hypot(...v)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = unit(sub(look, pos)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
  return p => {
    const d = sub(p, pos), z = dot(d, f), s = h / 2 / (TAN * z);
    return { x: w / 2 + dot(d, r) * s, y: h / 2 - dot(d, u) * s, z };
  };
}

/** Screen boxes for the four fighters, then the boss. Smaller depth is nearer. */
export function unitBoxes(lineup, w, h) {
  const at = projector(lineup, w, h), P = PLACES[lineup];
  const box = (x, y, z, left, right, tall) => {
    const a = at([x - left, y + tall, z]), b = at([x + right, y, z]);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y, depth: b.z };
  };
  return [...P.team.map(([x, z]) => box(x, .1, z, .5, .5, 2.35)), box(P.boss[0], P.boss[1], P.boss[2], 2.4, 2.2, 3)];
}
