/* One song per era, written as sixteenth-note patterns. Notes are steps of `scale`; null is a rest.
   Layers: 0 calm (pad and lead), 1 fighting (bass and drum), 2 boss (counter-line, gong, fast rattle). */
const _ = null;

export const SONGS = {
  viet: {
    bpm: 92, root: 146.83, scale: [0, 3, 5, 7, 10],
    lead: [
      4, _, 3, 4, _, 2, 3, _, 1, 2, _, 0, 1, _, 2, _, 5, _, 4, 3, _, 4, _, 2, 3, _, 2, 1, _, 0, _, _,
      4, _, 5, 7, _, 5, 6, _, 5, 4, _, 3, 4, _, _, _, 5, _, 6, 5, _, 4, 3, _, 2, _, 3, 1, _, 0, _, _,
      7, _, _, 6, 5, _, 6, _, 4, _, 5, _, 3, _, 4, _, 2, _, 3, 4, _, 3, 2, _, 1, _, 2, _, 0, _, _, _,
      0, 1, 2, _, 3, _, 2, 3, 4, _, 5, _, 4, _, 3, _, 5, _, 4, _, 3, 2, _, 1, 2, _, 1, _, 0, _, _, _
    ],
    bass: [[0, _, _, _, 3, _, _, 0, _, _, 2, _, 3, _, _, _], [3, _, _, _, 2, _, _, 3, _, _, 1, _, 0, _, _, _]],
    drum: ['x..xx..xx..xx.xx', 'x..xx..xx.xxx.xx'],
    counter: [0, _, 0, 0, _, 0, _, 0, 3, _, 3, 3, _, 2, _, 1]
  }
};

const pitch = (song, step) => song.root * 2 ** (Math.floor(step / song.scale.length) + song.scale[((step % song.scale.length) + song.scale.length) % song.scale.length] / 12);

/** Schedules one sixteenth note at time `t`. */
export function playStep({ tone, hiss, music: out }, song, step, layer, t) {
  const beat = step % 16, bar = Math.floor(step / 16), length = 60 / song.bpm / 4;
  if (beat === 0) [0, 2, 3].forEach(n => tone(t, pitch(song, n) / 2, length * 17, .045, { out, attack: .5 }));
  const note = song.lead[step % song.lead.length];
  if (note !== null && (layer > 0 || beat % 2 === 0)) {
    const f = pitch(song, note) * 2;
    tone(t, f, .75, .13, { out });
    tone(t, f * 2, .22, .04, { type: 'sine', out });
    if (beat % 8 === 0) tone(t + .06, f * 1.025, .45, .045, { to: f, out });
  }
  if (layer < 1) return;
  const low = song.bass[bar % song.bass.length][beat];
  if (low !== null) tone(t, pitch(song, low) / 2, length * 2.6, .22, { out });
  if (song.drum[bar % song.drum.length][beat] === 'x') {
    tone(t, beat % 8 === 0 ? 112 : 150, .26, layer > 1 ? .44 : .28, { type: 'sine', to: 46, out });
    hiss(t, .05, .1, 900, { filter: 'lowpass', out });
  }
  if (layer < 2) return;
  if (beat % 2) hiss(t, .05, .11, 7000, { filter: 'highpass', out });
  const push = song.counter[beat];
  if (push !== null) tone(t, pitch(song, push) / 2, length * 1.6, .06, { type: 'sawtooth', out });
  if (beat === 0 && bar % 2 === 0) [196, 311, 523].forEach(f => tone(t, f, 1.8, .035, { type: 'sine', out }));
}
