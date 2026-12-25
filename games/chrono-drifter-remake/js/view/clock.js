/* The battle's own clock. The frame loop drives it with advance(); speed and slow() scale it.
   Each tween also has a wall-clock limit, so a hidden tab (no animation frames) never hangs a turn. */
export function createClock({ still = () => false } = {}) {
  const running = new Set();
  let time = 0, drag = 1, release = 0;
  const clock = {
    speed: 1,
    get now() { return time; },
    get still() { return still(); },
    advance(ms) {
      time += ms * clock.speed * drag;
      [...running].forEach(t => t.tick());
    },
    /** Calls f(0..1) over `ms`, then resolves. With reduced motion it jumps straight to the end. */
    tween(ms, f = () => {}) {
      if (still()) { f(1); return Promise.resolve(); }
      return new Promise(done => {
        const from = time;
        const end = () => { if (!running.delete(task)) return; clearTimeout(guard); f(1); done(); };
        const task = { tick() { const k = (time - from) / ms; if (k >= 1) end(); else f(k); } };
        const guard = setTimeout(end, ms * 4 + 400);
        running.add(task);
        f(0);
      });
    },
    /** A pause. It keeps its length with reduced motion, so blows can still be read one by one. */
    wait: ms => (still() ? new Promise(done => { setTimeout(done, ms / clock.speed); }) : clock.tween(ms)),
    /** Slow the battle to `k` for `ms` of real time: the freeze on a heavy hit. */
    slow(k, ms) {
      if (still()) return;
      drag = k;
      clearTimeout(release);
      release = setTimeout(() => { drag = 1; }, ms / clock.speed);
    }
  };
  return clock;
}

export const ease = k => k * k * (3 - 2 * k);
export const arc = k => Math.sin(k * Math.PI);
