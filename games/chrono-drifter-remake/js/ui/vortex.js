/* The time vortex behind the start screen: a tunnel of ragged rings in the game's colours, with clock
   numerals tumbling out of it. It draws only while shown, and holds still with reduced motion. */
const BANDS = ['#8f2f26', '#33465c', '#c8973c', '#283447'], NUMERALS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const RINGS = 18, SIDES = 28, MOTES = 70, PIXEL = 3;
const still = matchMedia('(prefers-reduced-motion: reduce)');

export function createVortex(canvas) {
  const g = canvas.getContext('2d');
  const motes = Array.from({ length: MOTES }, () => ({ a: Math.random() * 6.283, z: Math.random(), r: .3 + Math.random() * .7 }));
  let raf = 0;

  function draw(t) {
    const w = canvas.width = Math.max(2, Math.ceil(canvas.clientWidth / PIXEL)), h = canvas.height = Math.max(2, Math.ceil(canvas.clientHeight / PIXEL));
    const reach = Math.hypot(w, h) * .62, at = z => reach * z ** 2.4;
    g.fillStyle = '#f8dc92';
    g.fillRect(0, 0, w, h);
    g.translate(w / 2 + Math.sin(t * .4) * w * .03, h * .46 + Math.cos(t * .3) * h * .03);
    const step = t * 1.6, shift = step % 1, first = Math.floor(step);
    for (let i = RINGS; i > 0; i--) {
      const z = (i + shift) / RINGS, r = at(z), n = i - first, turn = n * .5 + t * .25;
      g.fillStyle = BANDS[((n % 4) + 4) % 4];
      g.beginPath();
      // Each ring is a filled band with a hole, so the light at the far end shows through the middle.
      for (const k of [1, at(z - 1 / RINGS) / r]) {
        const spin = k === 1 ? turn : turn - .5;
        for (let s = 0; s <= SIDES; s++) {
          const a = (k === 1 ? s : SIDES - s) / SIDES * 6.283, rag = 1 + .09 * Math.sin(a * 5 + spin * 3) + .05 * Math.sin(a * 3 - spin * 2);
          g[s ? 'lineTo' : 'moveTo'](Math.cos(a) * r * k * rag, Math.sin(a) * r * k * rag);
        }
        g.closePath();
      }
      g.fill();
    }
    g.fillStyle = '#f3e8cd';
    for (const m of motes) {
      const z = (m.z + t * .22) % 1, r = at(z) * m.r + 2, size = z > .7 ? 2 : 1;
      g.fillRect(Math.round(Math.cos(m.a + t * .2) * r), Math.round(Math.sin(m.a + t * .2) * r), size, size);
    }
    g.textAlign = 'center';
    for (let i = 0; i < 12; i++) {
      const z = (i / 12 + t * .09) % 1, a = i * 2.4 + t * .3, r = at(z) * .8;
      if (z < .3) continue;
      g.save();
      g.globalAlpha = Math.min(1, (z - .3) * 3);
      g.translate(Math.cos(a) * r, Math.sin(a) * r);
      g.rotate(Math.sin(t + i) * .5);
      g.font = `700 ${Math.round(6 + z * 20)}px Philosopher, Georgia, serif`;
      g.fillText(NUMERALS[i], 0, 0);
      g.restore();
    }
  }

  function loop(ms) {
    draw(ms / 1000);
    raf = still.matches ? 0 : requestAnimationFrame(loop);
  }
  return {
    get running() { return raf !== 0; },
    show() { canvas.hidden = false; cancelAnimationFrame(raf); loop(8000); },
    hide() { canvas.hidden = true; cancelAnimationFrame(raf); raf = 0; }
  };
}
