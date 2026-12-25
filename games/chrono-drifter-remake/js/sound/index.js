/* Music and sound for the game. Every method is safe to call when audio is blocked or missing. */
import { createSynth } from './synth.js';
import { SONGS, playStep } from './songs.js';
import { EFFECTS } from './effects.js';

const AHEAD = .16;

export function createSound() {
  const level = { music: .6, effects: .8 };
  let synth = null, broken = false, muted = false, song = null, layer = 0, step = 0, next = 0;

  const safely = f => { if (!synth || broken) return; try { f(); } catch { broken = true; } };
  const levels = () => safely(() => {
    const t = synth.ctx.currentTime;
    synth.master.gain.setTargetAtTime(muted ? 0 : 1, t, .03);
    synth.music.gain.setTargetAtTime(level.music * .8, t, .05);
    synth.effects.gain.setTargetAtTime(level.effects, t, .03);
  });
  const schedule = () => safely(() => {
    if (!song || synth.ctx.state !== 'running') return;
    const now = synth.ctx.currentTime;
    if (next < now) next = now + .05;
    while (next < now + AHEAD) {
      playStep(synth, song, step++, layer, next);
      next += 60 / song.bpm / 4;
    }
  });

  return {
    /** Call from a press or tap: browsers keep audio locked until then. */
    start() {
      if (broken) return;
      if (synth) return safely(() => { synth.ctx.resume().catch(() => {}); });
      try { synth = createSynth(); } catch { broken = true; return; }
      synth.ctx.resume().catch(() => {});
      levels();
      setInterval(schedule, 40);
      document.addEventListener('visibilitychange', () => safely(() => { (document.hidden ? synth.ctx.suspend() : synth.ctx.resume()).catch(() => {}); }));
    },
    song(key) { song = SONGS[key]; step = 0; },
    /** 0 calm, 1 fighting, 2 boss in trouble. */
    tension(n) { layer = n; },
    hit(name) { safely(() => { if (synth.ctx.state === 'running') EFFECTS[name](synth, synth.ctx.currentTime + .005); }); },
    volume(kind, v) { level[kind] = v; levels(); },
    mute(on) { muted = on; levels(); }
  };
}
