/* Screens and the turn loop: a command goes to the rules, and the resulting beats are played in order. */
import { LINE, LOGO } from './icons.js';
import { createBattle, foeOf, preview, resolve, unitOf } from './rules/battle.js';
import { beats } from './rules/beats.js';
import { logLines } from './rules/log.js';
import { LINEUPS, pickLineup } from './rules/lineups.js';
import { mulberry32, randomSeed } from './rules/rng.js';
import { createStage } from './view/stage.js';
import { ease } from './view/clock.js';
import { unitBoxes } from './view/framing.js';
import { createSound } from './sound/index.js';
import { TYPES, describe, paintCommands } from './ui/commands.js';
import { paintBoss, paintFighter, paintIntent, paintPlace } from './ui/plates.js';
import { openProfile } from './ui/profile.js';
import { paintTurnRow } from './ui/turnrow.js';
import { closeCurtain, openLog, popNumber, setupRules, setupSettings, showLoading, showResult, showStart } from './ui/screens.js';
import { createVortex } from './ui/vortex.js';
import { loadSettings, saveSettings } from './state.js';

const $ = id => document.getElementById(id);
const settings = loadSettings(), sound = createSound();
let stage, vortex, history = [], state, shown, busy = true, jumping = false, chosen = null, lineup = null, tally = { turns: 0, best: 0 };

/* ---------- painting ---------- */

/** `shown` lags behind `state` while beats play, so bars move only when a blow lands. */
function paint() {
  const plan = chosen && !busy ? preview(shown, { type: chosen }) : null;
  paintTurnRow($('order'), shown, stage.portraits, plan);
  paintBoss($('boss'), shown, plan);
  paintPlace($('place'), shown);
  paintFighter($('fighter'), shown);
  paintCommands($('commands'), shown, { busy, chosen });
  stage.mood = paintIntent($('intent'), shown, plan);
  stage.active = busy || shown.over ? null : shown.active;
  if (busy) $('intent').hidden = true;
  followBoss();
}
const say = text => { $('say').textContent = text; };

/** Keep the intent tag above the boss's head, inside the stage and below the two corner plates. */
function followBoss() {
  const tag = $('intent');
  if (tag.hidden || !shown) return;
  const [x, y] = stage.at(foeOf(shown).id, 3.3), w = tag.offsetWidth, h = tag.offsetHeight, box = $('stage');
  const left = Math.max(8, Math.min(box.clientWidth - w - 8, x - w / 2 - box.clientWidth * .06));
  const plate = $('boss'), place = $('place');
  const under = Math.max(left + w > plate.offsetLeft ? plate.offsetTop + plate.offsetHeight : 0, left < place.offsetLeft + place.offsetWidth ? place.offsetTop + place.offsetHeight : 0);
  tag.style.transform = `translate(${Math.round(left)}px, ${Math.round(Math.max(under + 8, y - h))}px)`;
}

/* ---------- playing a turn ---------- */

const LABEL = move => (move.type === 'ultimate' ? 'Tuyệt kỹ!' : move.type === 'skill' && move.weak ? (move.crit ? 'Khắc hệ chí mạng!' : 'Khắc hệ!') : move.crit ? 'Chí mạng!' : '');

function showStrike({ move, hits: [hit] }) {
  const label = LABEL(move), spot = stage.at(hit.id, label ? 2.7 : 2.4);
  const cls = move.type === 'skill' ? move.el : label ? 'crit' : '';
  const n = popNumber(hit.amount, spot, cls, label);
  if (label) {
    stage.clock.tween(260, k => { n.textContent = Math.round(hit.amount * Math.min(1, .35 + k)); });
    $('boss').classList.remove('shake');
    void $('boss').offsetWidth;
    $('boss').classList.add('shake');
  }
  tally.best = Math.max(tally.best, hit.amount);
  const u = unitOf(shown, move.id);
  say(`${u.name} gây ${hit.amount} sát thương${move.crit ? ' chí mạng' : ''}${move.weak ? ', trúng điểm yếu' : ''}.`);
}

function applyHits(beat) {
  beat.hits.forEach(h => { unitOf(shown, h.id).hp = h.left; });
  if (beat.heal) unitOf(shown, beat.id).hp += beat.heal;
  if (beat.shield !== undefined) foeOf(shown).shields = beat.shield;
  beat.rules.forEach(r => { shown.rule.water = r.name === 'wave' ? 0 : r.level; });
}

const CUES = {
  strike(beat) {
    const { move } = beat;
    return {
      start() { if (move.type === 'ultimate') sound.hit('charge'); },
      swing() { if (move.type === 'skill') sound.hit('windup'); else if (move.type === 'attack' && !move.crit) sound.hit('slash'); },
      impact() {
        if (move.type === 'skill') sound.hit(move.el); else if (move.crit) sound.hit('crit');
        if (move.type === 'ultimate') sound.hit('ultimate');
        showStrike(beat);
        applyHits(beat);
        paint();
      },
      break() {
        sound.hit('shatter');
        popNumber('Vỡ khiên', stage.at(foeOf(shown).id, 3.5));
        say('Khiên vỡ! Đòn của trùm bị huỷ. Dồn sát thương ngay.');
      },
      fall() { sound.hit('win'); }
    };
  },
  guard: beat => ({
    impact() {
      sound.hit('guard');
      popNumber('+' + beat.heal, stage.at(beat.id, 2), 'heal');
      applyHits(beat);
      say(`${unitOf(shown, beat.id).name} dựng thế thủ cho cả đội.`);
      paint();
    }
  }),
  sweep: beat => ({
    start() { say(beat.rules.some(r => r.name === 'wave') ? 'Nước đầy, sóng quét qua cả đội!' : `${unitOf(shown, beat.move.id).name}: ${beat.move.name}!`); },
    impact() {
      sound.hit('wave');
      if (beat.kos.length) sound.hit('ko');
      beat.hits.forEach(h => popNumber('−' + h.amount, stage.at(h.id, 2), 'hurt'));
      applyHits(beat);
      paint();
    }
  }),
  wake: () => ({ start() { say('Trùm đã tỉnh và dựng lại khiên.'); } })
};

async function runCommand(command) {
  if (busy || !state || state.over) return false;
  const next = resolve(state, command);
  if (!next.events.length) return false;
  busy = true;
  chosen = null;
  state = next.state;
  tally.turns++;
  const lines = logLines(next.events, next.state);
  shown.energy = state.energy;
  if (command.type === 'ultimate') shown.rage = 0;
  paint();
  for (const beat of beats(next.events)) {
    const cues = CUES[beat.kind]?.(beat) || {};
    try { await stage.play(beat, name => cues[name]?.()); } catch (e) { console.error(e); }
    if (stage.clock.still && beat.kind !== 'turn') await stage.clock.wait(650);
  }
  history.push(...lines);
  shown = structuredClone(state);
  busy = false;
  const foe = foeOf(state);
  sound.tension(state.over ? 0 : foe.hp / foe.max < .4 ? 2 : 1);
  paint();
  if (state.over) finish();
  return true;
}

function finish() {
  const won = state.over === 'win';
  if (!won) sound.hit('lose');
  showResult({ won, ...tally }, () => jump());
}

/** First press previews, second press of the same command confirms. */
function press(type) {
  if (busy || !$('curtain').hidden || !preview(state, { type }).ok) return;
  if (chosen === type) return runCommand({ type });
  chosen = type;
  sound.hit('choose');
  say(describe(state, type));
  paint();
}

/* ---------- jumping into a battle ---------- */

function setBattle(key) {
  const seed = randomSeed();
  lineup = key || pickLineup(mulberry32(seed), lineup);
  state = createBattle({ era: 'viet', lineup, seed });
  shown = structuredClone(state);
  tally = { turns: 0, best: 0 };
  history = [];
  chosen = null;
  $('boss').dataset.unit = '';
  stage.build(state);
}

async function jump(key) {
  if (jumping) return;
  busy = jumping = true;
  const portal = $('portal');
  sound.hit('jump');
  await stage.clock.tween(420, k => { portal.style.opacity = ease(k); portal.style.transform = `rotate(${k * 60}deg)`; });
  closeCurtain();
  vortex.hide();
  setBattle(key);
  sound.song(state.era);
  sound.tension(1);
  paint();
  await stage.clock.tween(420, k => { portal.style.opacity = 1 - ease(k); portal.style.transform = `rotate(${60 + k * 50}deg)`; });
  busy = jumping = false;
  say(`Thế trận: ${LINEUPS[lineup].name}. ${LINEUPS[lineup].text} Phá khiên trước khi trùm ra đòn.`);
  paint();
}

/** Tapping someone on the stage opens their profile. */
function inspect(e) {
  if (busy || !$('curtain').hidden) return;
  const r = $('stage').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const hit = unitBoxes(state.lineup, r.width, r.height).map((b, i) => ({ ...b, u: state.units[i] })).filter(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h).sort((a, b) => a.depth - b.depth)[0];
  if (hit) openProfile(shown, stage, hit.u.id);
}

function applySettings() {
  sound.volume('music', settings.music);
  sound.volume('effects', settings.effects);
  sound.mute(settings.muted);
  stage.clock.speed = settings.fast ? 2 : 1;
  saveSettings(settings);
}

export async function start() {
  $('logo').innerHTML = LOGO;
  $('home').innerHTML = LINE.back;
  $('open-log').innerHTML = LINE.log + 'Nhật ký';
  $('open-log').setAttribute('aria-label', 'Nhật ký trận');
  $('open-rules').innerHTML = LINE.rules;
  $('open-settings').innerHTML = LINE.settings;
  showLoading();
  await new Promise(r => setTimeout(r, 30));
  try { stage = createStage($('stage').querySelector('canvas'), { onLost: () => window.showCard('lost') }); } catch (e) { e.name = 'NoWebGL'; throw e; }
  stage.onFrame = followBoss;
  vortex = createVortex($('vortex'));
  setupRules();
  const flipMute = setupSettings(settings, applySettings);
  applySettings();
  setBattle();
  paint();
  $('open-rules').onclick = () => $('rules').showModal();
  $('open-log').onclick = () => openLog(history);
  $('open-settings').onclick = () => $('settings').showModal();
  $('commands').onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.type); };
  $('stage').addEventListener('click', inspect);
  for (const id of ['order', 'fighter']) $(id).addEventListener('click', e => {
    const b = e.target.closest('[data-unit]');
    if (b && !busy && $('curtain').hidden) openProfile(shown, stage, b.dataset.unit);
  });
  // On touch screens only the end of a tap counts as permission to play sound.
  for (const type of ['pointerdown', 'pointerup', 'click']) addEventListener(type, () => sound.start(), true);
  addEventListener('keydown', e => {
    sound.start();
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.code === 'KeyM') return flipMute();
    // e.code as well: on the Vietnamese layout the digit row types letters.
    const type = TYPES[Number(e.key) - 1] || TYPES[Number(/^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1]) - 1];
    if (type) { e.preventDefault(); press(type); }
  });
  sound.song('viet');
  sound.tension(0);
  say('Bấm một lệnh để xem trước, bấm lần nữa để thực hiện.');
  vortex.show();
  showStart(() => jump(), () => $('rules').showModal());
  if (new URLSearchParams(location.search).has('debug')) {
    window.__cd = { get state() { return state; }, get busy() { return busy; }, stage, setLineup: jump, step: ms => stage.step(ms), run: () => stage.run(), command: type => runCommand({ type }) };
  }
}
