/* Rules of games/chrono-drifter-remake. Everything imported here must stay page-free:
   a stray `document` in js/rules, js/data or js/view/framing.js breaks this file. */
import test from 'node:test';
import assert from 'node:assert/strict';

const ROOT = '../games/chrono-drifter-remake/js/';
const { createBattle, resolve, preview, turnOrder } = await import(ROOT + 'rules/battle.js');
const { mulberry32, pick } = await import(ROOT + 'rules/rng.js');

const start = (over = {}) => ({ ...createBattle({ era: 'viet', lineup: 'face', seed: 7 }), ...over });
const unit = (s, id) => s.units.find(u => u.id === id);
const boss = s => s.units.find(u => u.side === 'foe');
/** Copy a state and hand the turn to one fighter, the way a player would meet it. */
function turnOf(s, id, change = () => {}) {
  const c = structuredClone(s);
  c.active = id;
  unit(c, id).nextAt = Math.min(...c.units.map(u => u.nextAt)) - 1;
  change(c);
  return c;
}
const kinds = (events, kind) => events.filter(e => e.kind === kind);
const by = (events, id) => kinds(events, 'damage').filter(e => e.by === id).map(({ id, amount, crit }) => ({ id, amount, crit }));

test('a new battle has four healthy fighters and a boss with three shields', () => {
  const s = start();
  assert.deepEqual(s.units.map(u => [u.id, u.side, u.hp]), [
    ['hungdao', 'team', 100], ['sontinh', 'team', 100], ['xathu', 'team', 100], ['linhgiao', 'team', 100], ['kimquy', 'foe', boss(s).max]]);
  assert.equal(boss(s).shields, 3);
  assert.equal(s.energy, 2);
  assert.equal(s.rage, 40);
  assert.equal(unit(s, s.active).side, 'team');
  assert.equal(boss(s).intent.name, 'Sóng Hồ Dội Lại');
});

test('a skill on a weakness removes one shield and hits 1.6 times as hard', () => {
  const r = resolve(turnOf(start(), 'xathu'), { type: 'skill' });
  assert.equal(boss(r.state).shields, 2);
  assert.deepEqual(by(r.events, 'xathu'), [{ id: 'kimquy', amount: 19, crit: false }]);
});

test('a skill off a weakness removes no shield', () => {
  const r = resolve(turnOf(start(), 'hungdao'), { type: 'skill' });
  assert.equal(boss(r.state).shields, 3);
  assert.deepEqual(by(r.events, 'hungdao'), [{ id: 'kimquy', amount: 12, crit: false }]);
});

test('attack gives one energy up to five, and a skill spends one', () => {
  assert.equal(resolve(turnOf(start(), 'hungdao'), { type: 'attack' }).state.energy, 3);
  assert.equal(resolve(turnOf(start({ energy: 5 }), 'hungdao'), { type: 'attack' }).state.energy, 5);
  assert.equal(resolve(turnOf(start(), 'hungdao'), { type: 'skill' }).state.energy, 1);
});

test('breaking the last shield cancels the intent and stuns for two team turns', () => {
  let r = resolve(turnOf(start(), 'xathu', s => { boss(s).shields = 1; }), { type: 'skill' });
  assert.equal(kinds(r.events, 'break').length, 1);
  assert.equal(boss(r.state).stun, 2);
  assert.equal(boss(r.state).intent, null);
  r = resolve(r.state, { type: 'attack' });
  assert.equal(boss(r.state).stun, 1);
  assert.equal(by(r.events, 'kimquy').length, 0);
  r = resolve(r.state, { type: 'attack' });
  assert.equal(boss(r.state).stun, 0);
  assert.equal(boss(r.state).shields, 3, 'shields return');
  assert.equal(boss(r.state).intent.name, 'Sóng Hồ Dội Lại');
  assert.equal(by(r.events, 'kimquy').length, 0, 'it does not strike the moment it wakes');
});

test('every hit on a stunned boss is doubled and marked critical', () => {
  for (const [type, amount] of [['attack', 36], ['skill', 24], ['ultimate', 110]]) {
    const s = turnOf(start({ rage: 100 }), 'hungdao', c => { boss(c).stun = 2; boss(c).shields = 0; });
    assert.deepEqual(by(resolve(s, { type }).events, 'hungdao'), [{ id: 'kimquy', amount, crit: true }], type);
  }
});

test('guard halves only the next enemy hit', () => {
  let s = start(), r, hits = [];
  s = resolve(s, { type: 'guard' }).state;
  while (hits.length < 2) {
    r = resolve(s, { type: 'attack' });
    const h = by(r.events, 'kimquy');
    if (h.length) hits.push(h[0].amount);
    s = r.state;
    s.units.filter(u => u.side === 'team').forEach(u => { u.hp = 100; });
    s.rule = {};
  }
  assert.equal(hits[0] * 2, hits[1]);
});

test('guard heals the user by 12, never past full', () => {
  const hurt = hp => resolve(turnOf(start(), 'hungdao', s => { unit(s, 'hungdao').hp = hp; }), { type: 'guard' });
  assert.equal(kinds(hurt(50).events, 'heal')[0].amount, 12);
  assert.equal(kinds(hurt(95).events, 'heal')[0].amount, 5);
});

test('guard moves the user one place up the turn order', () => {
  const s = turnOf(start(), 'hungdao');
  const place = type => preview(s, { type }).order.indexOf('hungdao');
  assert.equal(place('guard'), place('attack') - 1);
});

test('refused commands say why and change nothing', () => {
  const noRage = start({ rage: 99 }), noEnergy = start({ energy: 0 });
  assert.deepEqual([preview(noRage, { type: 'ultimate' }).ok, preview(noRage, { type: 'ultimate' }).reason], [false, 'rage']);
  assert.deepEqual([preview(noEnergy, { type: 'skill' }).ok, preview(noEnergy, { type: 'skill' }).reason], [false, 'energy']);
  assert.deepEqual(resolve(noRage, { type: 'ultimate' }), { state: noRage, events: [] });
});

test('an ultimate spends all rage, hits land rage, and being struck gives 15', () => {
  const r = resolve(turnOf(start({ rage: 100 }), 'hungdao', s => { boss(s).nextAt = 1e6; }), { type: 'ultimate' });
  assert.equal(r.state.rage, 0);
  let s = turnOf(start(), 'hungdao', c => { boss(c).nextAt = unit(c, 'hungdao').nextAt + .001; });
  assert.equal(resolve(s, { type: 'attack' }).state.rage, 40 + 10 + 15);
});

test('resolve does not change its input', () => {
  const s = start(), copy = structuredClone(s);
  resolve(s, { type: 'skill' });
  assert.deepEqual(s, copy);
});

test('state is plain JSON', () => {
  const s = resolve(start(), { type: 'attack' }).state;
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});

test('equal places in time go to the team first, then list order', () => {
  const s = start();
  s.units.forEach(u => { u.nextAt = 50; });
  assert.deepEqual(turnOrder(s, 5), ['hungdao', 'sontinh', 'xathu', 'linhgiao', 'kimquy']);
});

test('the boss acts about every second team turn, and never opens the battle', () => {
  const o = turnOrder(start(), 13);
  assert.equal(o.indexOf('kimquy'), 2);
  const n = o.filter(x => x === 'kimquy').length;
  assert.ok(n >= 4 && n <= 5, o.join(' '));
});

test('a felled boss wins, and a felled team loses', () => {
  const w = resolve(turnOf(start(), 'hungdao', s => { boss(s).hp = 5; }), { type: 'attack' });
  assert.equal(w.state.over, 'win');
  assert.equal(w.events.at(-1).kind, 'over');
  assert.equal(by(w.events, 'kimquy').length, 0);
  const l = resolve(turnOf(start(), 'hungdao', s => { s.units.forEach(u => { if (u.side === 'team') u.hp = 1; }); boss(s).nextAt = unit(s, 'hungdao').nextAt + .001; }), { type: 'attack' });
  assert.equal(l.state.over, 'lose');
  assert.equal(kinds(l.events, 'ko').length, 4);
  assert.deepEqual(resolve(l.state, { type: 'attack' }).events, []);
});

test('the fallen take no more turns', () => {
  const s = start();
  unit(s, 'sontinh').hp = 0;
  assert.ok(!turnOrder(s, 12).includes('sontinh'));
});

const TYPES = ['attack', 'skill', 'guard', 'ultimate'];
function wander(seed, lineup, visit) {
  const rng = mulberry32(seed);
  let s = createBattle({ era: 'viet', lineup, seed });
  for (let i = 0; i < 60 && !s.over; i++) {
    const legal = TYPES.map(type => ({ type })).filter(c => preview(s, c).ok), c = pick(rng, legal);
    const r = resolve(s, c);
    visit(s, c, r);
    s = r.state;
  }
}

test('the same seed and commands give equal events', () => {
  const run = () => { const all = []; wander(11, 'face', (s, c, r) => all.push(...r.events)); return all; };
  assert.deepEqual(run(), run());
});

test('preview equals the real damage, shields and turn order', () => {
  let n = 0;
  for (let seed = 1; n < 500; seed++) wander(seed, ['face', 'ranks', 'ring', 'ridge'][seed % 4], (s, c, r) => {
    const p = preview(s, c);
    assert.deepEqual(p.hits, by(r.events, s.active));
    const crack = r.events.find(e => e.kind === 'shield' && e.by === s.active);
    assert.equal(p.shield, crack ? crack.left : boss(s).shields);
    const heal = r.events.find(e => e.kind === 'heal');
    assert.equal(p.heal, heal ? heal.amount : 0);
    if (!r.state.over && !kinds(r.events, 'ko').length) assert.deepEqual(p.order.slice(p.order.indexOf(r.state.active)).slice(0, 4), turnOrder(r.state, 4));
    n++;
  });
});

/* ---------- line-ups, rising water, difficulty ---------- */

const { LINEUPS, pickLineup } = await import(ROOT + 'rules/lineups.js');
const { simplePlayer } = await import(ROOT + 'rules/ai.js');
const placed = (lineup, change) => turnOf(createBattle({ era: 'viet', lineup, seed: 3 }), 'hungdao', change);
/** Damage each fighter takes from one plain enemy hit. */
const struck = (lineup, change = () => {}) => by(resolve(placed(lineup, s => { boss(s).nextAt = unit(s, 'hungdao').nextAt + .001; change(s); }), { type: 'attack' }).events, 'kimquy').map(h => h.amount);
const dealt = (lineup, change) => by(resolve(placed(lineup, change), { type: 'attack' }).events, 'hungdao')[0].amount;

test('every line-up has a name and a line of explanation', () => {
  assert.deepEqual(Object.keys(LINEUPS), ['face', 'ranks', 'ring', 'ridge']);
  Object.values(LINEUPS).forEach(l => assert.ok(l.name && l.text));
});

test('ranks: the third and fourth fighters take 40% less', () => {
  const base = struck('face')[0];
  assert.deepEqual(struck('ranks'), [base, base, Math.round(base * .6), Math.round(base * .6)]);
});

test('ring: a quarter more dealt and taken', () => {
  assert.equal(dealt('ring'), Math.round(18 * 1.25));
  assert.deepEqual(struck('ring'), struck('face').map(n => Math.round(n * 1.25)));
});

test('ridge: a fifth less dealt until the boss is stunned', () => {
  assert.equal(dealt('ridge'), Math.round(18 * .8));
  assert.equal(dealt('ridge', s => { boss(s).stun = 2; boss(s).shields = 0; }), 36);
  assert.deepEqual(struck('ridge'), struck('face'));
});

test('a line-up never comes twice in a row, and all four appear', () => {
  const rng = mulberry32(5), seen = new Set();
  let last = null;
  for (let i = 0; i < 1000; i++) { const k = pickLineup(rng, last); assert.notEqual(k, last); seen.add(k); last = k; }
  assert.equal(seen.size, 4);
});

const soon = water => s => { boss(s).nextAt = unit(s, 'hungdao').nextAt + .001; s.rule.water = water; };

test('water: each boss action adds one', () => {
  const r = resolve(placed('face', soon(0)), { type: 'attack' });
  assert.equal(r.state.rule.water, 1);
  assert.deepEqual(kinds(r.events, 'rule').map(e => [e.name, e.level]), [['water', 1]]);
});

test('water: at three a wave adds 14 to the hit and the water returns to zero', () => {
  const r = resolve(placed('face', soon(2)), { type: 'attack' });
  assert.equal(by(r.events, 'kimquy')[0].amount, struck('face')[0] + 14);
  assert.equal(r.state.rule.water, 0);
  assert.ok(kinds(r.events, 'rule').some(e => e.name === 'wave'));
});

test('water: a break lowers it by one, never below zero', () => {
  for (const [from, to] of [[2, 1], [0, 0]]) {
    const s = turnOf(createBattle({ era: 'viet', lineup: 'face', seed: 3 }), 'xathu', c => { boss(c).shields = 1; c.rule.water = from; });
    assert.equal(resolve(s, { type: 'skill' }).state.rule.water, to);
  }
});

function playOut(lineup, choose) {
  let s = createBattle({ era: 'viet', lineup, seed: 1 }), turns = 0;
  while (!s.over && turns < 80) { s = resolve(s, choose(s)).state; turns++; }
  return { over: s.over, turns, left: s.units.filter(u => u.side === 'team' && u.hp > 0).length };
}

test('difficulty: sensible play wins every line-up in 8 to 20 turns', () => {
  for (const k of Object.keys(LINEUPS)) {
    const r = playOut(k, simplePlayer);
    assert.equal(r.over, 'win', k + ' ' + JSON.stringify(r));
    assert.ok(r.turns >= 8 && r.turns <= 20, k + ' took ' + r.turns);
  }
});

test('difficulty: only ever attacking loses in at least two line-ups', () => {
  const lost = Object.keys(LINEUPS).filter(k => playOut(k, () => ({ type: 'attack' })).over === 'lose');
  assert.ok(lost.length >= 2, 'lost: ' + lost);
});

/* ---------- framing, clock, beats ---------- */

const { PLACES, unitBoxes } = await import(ROOT + 'view/framing.js');
const { createClock } = await import(ROOT + 'view/clock.js');
const { beats } = await import(ROOT + 'rules/beats.js');

/** Widest run of pixel columns in which at least half of the box is not behind a nearer unit. */
function clearWidth(box, all) {
  const nearer = all.filter(b => b.depth < box.depth);
  let run = 0, best = 0;
  for (let x = Math.ceil(box.x); x < box.x + box.w; x++) {
    let open = 0;
    for (let y = Math.ceil(box.y); y < box.y + box.h; y += 2) if (!nearer.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) open += 2;
    run = open >= box.h / 2 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

test('every unit is visible and tappable in every line-up and size', () => {
  for (const k of Object.keys(LINEUPS)) for (const [w, h] of [[1280, 400], [1920, 680], [390, 350], [844, 260]]) {
    const all = unitBoxes(k, w, h);
    assert.equal(all.length, 5);
    all.forEach((b, i) => {
      const at = `${k} ${w}x${h} unit ${i} ${JSON.stringify(b)}`;
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, 'outside: ' + at);
      assert.ok(clearWidth(b, all) >= 24, 'covered: ' + at);
    });
  }
});

test('line-up places and line-up rules use the same keys', () => assert.deepEqual(Object.keys(PLACES), Object.keys(LINEUPS)));

test('a tween finishes even when no animation frame ever comes', async () => {
  const clock = createClock();
  let last = 0;
  await clock.tween(20, k => { last = k; });
  assert.equal(last, 1);
});

test('a tween follows the clock, and speed 2 halves it', () => {
  const clock = createClock();
  let k = 0;
  clock.tween(100, v => { k = v; });
  clock.advance(50);
  assert.equal(k, .5);
  clock.speed = 2;
  clock.advance(25);
  assert.equal(k, 1);
});

test('beats: every event of a battle lands in exactly one beat, in order', () => {
  for (let seed = 1; seed < 40; seed++) wander(seed, 'face', (s, c, r) => {
    const all = beats(r.events, r.state);
    assert.deepEqual(all.flatMap(b => b.events), r.events);
    all.filter(b => b.kind === 'sweep').forEach(b => assert.ok(b.hits.length > 0));
    all.filter(b => b.kind === 'strike').forEach(b => assert.equal(b.hits.length, 1));
  });
});

/* ---------- sound data and settings ---------- */

const { EFFECTS } = await import(ROOT + 'sound/effects.js');
const { SONGS, playStep } = await import(ROOT + 'sound/songs.js');
const { loadSettings, saveSettings } = await import(ROOT + 'state.js');
const { ERAS } = await import(ROOT + 'data/eras/index.js');
const { readFileSync } = await import('node:fs');

/** A synth that records its calls and rejects values Web Audio would throw on. */
function recorder() {
  const calls = [], check = (t, freq, length, volume, { to = 1 } = {}) => {
    [t, freq, length, volume, to].forEach(n => assert.ok(Number.isFinite(n) && n >= 0, 'bad value ' + n));
    assert.ok(freq > 0 && to > 0 && length > 0 && volume <= 1);
    calls.push(freq);
  };
  return { calls, music: {}, tone: check, hiss: (t, length, volume, freq, o) => check(t, freq, length, volume, o) };
}

test('every sound the game asks for exists and uses playable values', () => {
  const main = readFileSync(new URL(ROOT + 'main.js', import.meta.url), 'utf8');
  const asked = [...main.matchAll(/sound\.hit\('(\w+)'\)/g)].map(m => m[1]), elements = ERAS.viet.team.map(u => u.el);
  for (const name of [...asked, ...elements]) assert.ok(EFFECTS[name], 'missing sound ' + name);
  for (const f of Object.values(EFFECTS)) { const r = recorder(); f(r, 1); assert.ok(r.calls.length); }
});

test('every era has a song whose layers grow with tension', () => {
  for (const key of Object.keys(ERAS)) {
    const counts = [0, 1, 2].map(layer => { const r = recorder(); for (let i = 0; i < 128; i++) playStep(r, SONGS[key], i, layer, i); return r.calls.length; });
    assert.ok(counts[0] > 0 && counts[1] > counts[0] && counts[2] > counts[1], counts.join(' '));
  }
});

test('settings survive blocked, damaged and out-of-range storage', () => {
  const plain = { music: .6, effects: .8, fast: false, muted: false }, box = {};
  delete globalThis.localStorage;
  const use = value => Object.defineProperty(globalThis, 'localStorage', { value, configurable: true });
  use({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
  assert.deepEqual(loadSettings(), plain);
  assert.doesNotThrow(() => saveSettings(plain));
  use({ getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } });
  box['chronoDrifterRemake.settings'] = '{oops';
  assert.deepEqual(loadSettings(), plain);
  box['chronoDrifterRemake.settings'] = '{"music":7,"effects":"x"}';
  assert.deepEqual(loadSettings(), { ...plain, music: 1 });
  saveSettings({ music: .2, effects: .3, fast: true, muted: true });
  assert.equal(box['chronoDrifterRemake.muted'], '1');
  assert.deepEqual(loadSettings(), { music: .2, effects: .3, fast: true, muted: true });
});

/* ---------- found in review ---------- */

const { turnsBeforeFoe } = await import(ROOT + 'rules/battle.js');

test('the countdown to the boss follows the chosen command', () => {
  let changed = 0;
  for (let seed = 1; seed < 60; seed++) wander(seed, 'face', (s, c, r) => {
    const plain = turnsBeforeFoe(s), planned = turnsBeforeFoe(s, preview(s, c));
    if (planned !== plain) changed++;
    let left = 1, now = r.state, struck = kinds(r.events, 'move').some(e => e.type === 'foe');
    while (!struck && !now.over && !boss(now).stun && left < 9) { const n = resolve(now, { type: 'attack' }); struck = kinds(n.events, 'move').some(e => e.type === 'foe'); now = n.state; left++; }
    if (struck && !boss(s).stun && !boss(r.state).stun && !now.over && !kinds(r.events, 'ko').length) assert.equal(planned, left);
  });
  assert.ok(changed > 0, 'guard changed the countdown at least once');
});

test('with reduced motion, movement jumps to its end but pauses stay readable', async () => {
  const clock = createClock({ still: () => true }), from = performance.now();
  await clock.tween(500);
  assert.ok(performance.now() - from < 100);
  await clock.wait(80);
  assert.ok(performance.now() - from >= 75);
});

/* ---------- character profile ---------- */

test('a fighter profile shows the exact numbers their commands would do', async () => {
  const { profileOf } = await import(ROOT + 'rules/profile.js');
  for (const lineup of Object.keys(LINEUPS)) wander(7, lineup, (s, c, r) => {
    if (r.state.over || c.type === 'guard') return;
    const mine = profileOf(s, s.active), hit = r.events.find(e => e.kind === 'damage');
    assert.equal(mine.moves.find(m => m.type === c.type).amount, hit.amount);
    assert.equal(mine.hp, unit(s, s.active).hp);
    assert.equal(mine.next, 0);
  });
});

test('every unit has a profile with a story, and states follow the battle', async () => {
  const { profileOf } = await import(ROOT + 'rules/profile.js');
  const s = createBattle({ era: 'viet', lineup: 'ranks', seed: 1 });
  for (const u of s.units) assert.ok(profileOf(s, u.id).bio.length > 20, u.name);
  assert.equal(profileOf(s, s.units[0].id).states.length, 0);
  assert.equal(profileOf(s, s.units[3].id).states.length, 1, 'back rank');
  s.guard = true;
  assert.equal(profileOf(s, s.units[0].id).states.length, 1, 'guard');
  const kim = boss(s);
  assert.deepEqual(profileOf(s, kim.id).weak, ['storm', 'verdant']);
  assert.equal(profileOf(s, kim.id).moves[0].amount, 12);
  kim.stun = 2; kim.intent = null;
  assert.equal(profileOf(s, kim.id).states.length, 1, 'stun');
  assert.equal(profileOf(s, kim.id).moves[0].amount, 12, 'the move is still listed while stunned');
});

/* ---------- battle log ---------- */

test('the battle log names everyone who acted and the real numbers', async () => {
  const { logLines } = await import(ROOT + 'rules/log.js');
  let crits = 0, falls = 0, breaks = 0;
  for (let seed = 1; seed < 40; seed++) wander(seed, 'face', (s, c, r) => {
    const lines = logLines(r.events, r.state), text = lines.map(l => l.text).join('\n');
    assert.equal(lines.filter(l => l.side === 'team').length, 1);
    assert.equal(lines.filter(l => l.side === 'foe').length, kinds(r.events, 'move').filter(e => e.type === 'foe').length);
    assert.ok(lines[0].text.startsWith(unit(s, s.active).name));
    for (const e of kinds(r.events, 'damage')) assert.ok(text.includes(String(e.amount)));
    for (const e of kinds(r.events, 'ko')) { falls++; assert.ok(text.includes(unit(s, e.id).name + ' gục')); }
    if (kinds(r.events, 'break').length) { breaks++; assert.match(text, /vỡ khiên/); }
    if (kinds(r.events, 'move').some(e => e.crit)) { crits++; assert.match(text, /chí mạng/); }
    assert.doesNotMatch(text, /undefined|NaN/);
    for (const l of lines) assert.equal(l.parts.map(p => p.text).join(''), l.text);
    const mine = kinds(r.events, 'move').find(e => e.type !== 'foe'), data = ERAS.viet.team.find(u => u.id === s.active);
    if (mine) assert.ok(lines[0].parts.some(p => p.kind === 'move' && p.text === data[mine.type]), 'names the move');
  });
  assert.ok(crits && falls && breaks);
});
