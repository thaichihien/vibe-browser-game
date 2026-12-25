/* Small Web Audio toolkit: two volume buses, a pitched tone and filtered noise. */
export function createSynth() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain(), limiter = ctx.createDynamicsCompressor(), music = ctx.createGain(), effects = ctx.createGain();
  music.connect(master);
  effects.connect(master);
  master.connect(limiter).connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const envelope = (t, length, volume, attack, out) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(attack + .01, length));
    g.connect(out);
    return g;
  };
  return {
    ctx, master, music, effects,
    /** Glides from `freq` to `to` when given. */
    tone(t, freq, length, volume, { type = 'triangle', to, out = effects, attack = .006 } = {}) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + length);
      o.connect(envelope(t, length, volume, attack, out));
      o.start(t);
      o.stop(t + length + .05);
    },
    hiss(t, length, volume, freq, { filter = 'bandpass', to, out = effects, attack = .004 } = {}) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
      s.buffer = noise;
      s.loop = true;
      f.type = filter;
      f.frequency.setValueAtTime(freq, t);
      if (to) f.frequency.exponentialRampToValueAtTime(to, t + length);
      s.connect(f).connect(envelope(t, length, volume, attack, out));
      s.start(t, Math.random());
      s.stop(t + length + .05);
    }
  };
}
