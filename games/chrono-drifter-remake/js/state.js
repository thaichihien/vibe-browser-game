/* Settings kept between visits. Storage may be blocked, so every access is guarded. */
const SETTINGS = 'chronoDrifterRemake.settings', MUTED = 'chronoDrifterRemake.muted';
const DEFAULTS = { music: .6, effects: .8, fast: false };

const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* play on without saving */ } };

export function loadSettings() {
  let saved = {};
  try { saved = JSON.parse(read(SETTINGS)) || {}; } catch { /* damaged entry: use the defaults */ }
  const level = k => (Number.isFinite(saved[k]) ? Math.min(1, Math.max(0, saved[k])) : DEFAULTS[k]);
  return { music: level('music'), effects: level('effects'), fast: saved.fast === true, muted: read(MUTED) === '1' };
}

export function saveSettings({ music, effects, fast, muted }) {
  write(SETTINGS, JSON.stringify({ music, effects, fast }));
  write(MUTED, muted ? '1' : '0');
}
