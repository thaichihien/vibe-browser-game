/* One short synthesised sound per moment of battle. Each is (synth, start time). */
const thud = (s, t, v = .8, from = 140) => { s.tone(t, from, .55, v, { type: 'sine', to: 32 }); s.hiss(t, .3, v * .6, 900, { filter: 'lowpass', to: 120 }); };

export const EFFECTS = {
  choose: (s, t) => s.tone(t, 660, .07, .1, { to: 760 }),
  slash: (s, t) => { s.hiss(t, .16, .45, 5200, { filter: 'highpass', to: 1800 }); s.tone(t + .02, 220, .14, .3, { to: 70 }); },
  bow: (s, t) => { s.tone(t, 190, .16, .4, { type: 'sawtooth', to: 95 }); s.tone(t, 760, .05, .12, { to: 300 }); s.hiss(t + .02, .15, .35, 3200, { to: 6500 }); s.tone(t + .13, 130, .16, .5, { type: 'sine', to: 50 }); },
  crit: (s, t) => { s.hiss(t, .1, .7, 6500, { filter: 'highpass' }); s.tone(t, 1500, .12, .16, { type: 'square', to: 300 }); thud(s, t + .03, .95, 175); s.hiss(t + .03, .5, .7, 1500, { filter: 'lowpass', to: 160 }); },
  storm: (s, t) => { s.hiss(t, .14, .85, 6000, { filter: 'highpass' }); s.hiss(t + .03, 1.2, .8, 900, { filter: 'lowpass', to: 90 }); s.tone(t, 125, .9, .9, { type: 'sine', to: 28 }); },
  verdant: (s, t) => { [0, .05, .11].forEach(d => s.hiss(t + d, .09, .6, 1500 - d * 6000, { to: 400 })); s.tone(t, 90, .5, .8, { type: 'sine', to: 38 }); [392, 523, 659].forEach((f, i) => s.tone(t + .12 + i * .06, f, .4, .07)); },
  forge: (s, t) => { [174, 261, 415, 622].forEach((f, i) => s.tone(t, f, 1.3 - i * .2, .16, { type: 'square', to: f * .985 })); thud(s, t, .9, 130); },
  steel: (s, t) => { [1245, 1865, 2637].forEach((f, i) => s.tone(t + i * .015, f, .55, .1, { to: f * .98 })); s.hiss(t, .1, .6, 7000, { filter: 'highpass' }); thud(s, t + .02, .85, 150); },
  windup: (s, t) => { for (let i = 0; i < 3; i++) s.hiss(t + i * .08, .07, .22, 3800 + i * 900); s.tone(t, 110, .4, .16, { type: 'sawtooth', to: 240 }); },
  charge: (s, t) => { s.tone(t, 110, .5, .2, { type: 'sawtooth', to: 880 }); s.hiss(t, .5, .2, 500, { to: 6000 }); },
  ultimate: (s, t) => { thud(s, t, 1, 160); s.hiss(t, .7, .6, 2200, { filter: 'lowpass', to: 140 }); [523, 784, 1047].forEach((f, i) => s.tone(t + i * .04, f, .5, .1)); },
  shatter: (s, t) => { s.hiss(t, .5, .6, 5200, { filter: 'highpass' }); [2637, 2093, 1760, 1397, 1175].forEach((f, i) => s.tone(t + i * .035, f, .35, .09)); },
  guard: (s, t) => { s.tone(t, 740, .35, .13, { type: 'square', to: 700 }); s.tone(t, 1110, .45, .1); s.hiss(t, .06, .35, 3000); },
  wave: (s, t) => { s.hiss(t, .9, .6, 380, { filter: 'lowpass', to: 1700, attack: .12 }); s.tone(t, 150, .4, .45, { type: 'sine', to: 42 }); },
  ko: (s, t) => s.tone(t, 330, .6, .2, { type: 'sawtooth', to: 70 }),
  jump: (s, t) => { for (let i = 0; i < 9; i++) s.tone(t + i * .06, 1200 * .82 ** i, .22, .1); s.hiss(t, .9, .3, 5000, { to: 180 }); },
  win: (s, t) => [587, 698, 880, 1175].forEach((f, i) => { s.tone(t + i * .12, f, .6, .15); s.tone(t + i * .12, f / 2, .6, .1, { type: 'square' }); }),
  lose: (s, t) => [294, 262, 220, 147].forEach((f, i) => s.tone(t + i * .22, f, .7, .16))
};
