/* The battle engine. No page access.
   resolve(state, command) copies the state, plays the active fighter's command, then plays every
   enemy turn until a fighter is up again. It returns the new state and the ordered events that the
   view, the UI and the sound play back. preview() runs the same code, so its numbers are exact. */
import { ERAS } from '../data/eras/index.js';
import { skillFactor } from './elements.js';
import { callRule, plannedDamage } from './eras.js';
import { LINEUPS } from './lineups.js';

const TEAM_HP = 100, BASE = { attack: 18, skill: 12, ultimate: 55 }, GUARD_HEAL = 12;
const ENERGY = { start: 2, max: 5 }, RAGE = { start: 40, max: 100, hit: 10, struck: 15 };
const STUN_TURNS = 2;

const period = u => 10000 / u.spd;
const alive = u => u.hp > 0;
const isFoe = u => u.side === 'foe';
export const unitOf = (state, id) => state.units.find(u => u.id === id);
export const teamOf = state => state.units.filter(u => !isFoe(u));
export const foeOf = state => state.units.find(u => isFoe(u) && alive(u)) || state.units.find(isFoe);

export function createBattle({ era, lineup, seed }) {
  const { team, boss } = ERAS[era];
  const units = team.map(u => ({ id: u.id, name: u.name, side: 'team', el: u.el, hp: TEAM_HP, max: TEAM_HP, spd: u.spd, nextAt: period(u), shields: 0, shieldMax: 0, stun: 0, weak: [], intent: null }));
  units.push({ id: boss.id, name: boss.name, side: 'foe', el: boss.el, hp: boss.hp, max: boss.hp, spd: boss.spd, nextAt: 2 * period(boss), shields: boss.shields, shieldMax: boss.shields, stun: 0, weak: [...boss.weak], intent: { ...boss.move } });
  const state = { seed, era, lineup, units, active: null, energy: ENERGY.start, rage: RAGE.start, guard: false, rule: {}, over: null };
  state.active = nextUnit(units).id;
  callRule('onBattleStart', state);
  return state;
}

/* ---------- time ---------- */

/** Whoever has the lowest nextAt. Units are listed team first, so a strict comparison settles ties. */
const nextUnit = units => units.filter(u => alive(u) && !u.stun).reduce((a, b) => (b.nextAt < a.nextAt ? b : a));

/** Close one unit's turn. A stunned enemy wakes after enough team turns, and then waits a full period. */
function endTurn(units, u, justBroken) {
  const now = u.nextAt, woken = [];
  u.nextAt = now + period(u);
  if (!isFoe(u)) units.forEach(f => {
    if (!f.stun || f.id === justBroken) return;
    if (--f.stun === 0) { f.nextAt = now + period(f); woken.push(f); }
  });
  return woken;
}

function timeline(units, count) {
  const sim = units.map(u => ({ id: u.id, side: u.side, hp: u.hp, spd: u.spd, nextAt: u.nextAt, stun: u.stun })), out = [];
  while (out.length < count && sim.some(u => alive(u) && !u.stun)) {
    const u = nextUnit(sim);
    out.push({ id: u.id, at: u.nextAt });
    endTurn(sim, u);
  }
  return out;
}

/** The next `count` turns, the active unit first. */
export const turnOrder = (state, count) => timeline(state.units, count).map(t => t.id);

function moveUp(units, u) {
  const line = timeline(units, 20), i = line.findIndex(t => t.id === u.id);
  if (i < 1) return;
  const after = i > 1 ? line[i - 2].at : line[0].at - 1;
  u.nextAt = (after + line[i - 1].at) / 2;
}

/* ---------- commands ---------- */

function hitAmount(state, u, target, type) {
  return Math.round(BASE[type] * (type === 'skill' ? skillFactor(u.el, target) : 1) * (target.stun ? 2 : 1) * LINEUPS[state.lineup].dealt(target));
}

const takenBy = (state, i, amount, guard) => Math.round(amount * LINEUPS[state.lineup].taken(i) * (guard ? .5 : 1));

/** What each fighter will lose to the boss's planned move, with the current guard. */
export function incoming(state) {
  const amount = plannedDamage(state, foeOf(state));
  return teamOf(state).map((u, i) => takenBy(state, i, amount, state.guard));
}

function refusal(state, type) {
  if (state.over) return 'over';
  if (type === 'skill' && state.energy < 1) return 'energy';
  if (type === 'ultimate' && state.rage < RAGE.max) return 'rage';
  return null;
}

const gainRage = (state, n) => { state.rage = Math.min(RAGE.max, state.rage + n); };

function finish(state, over, events) { state.over = over; events.push({ kind: 'over', result: over }); }

/** Plays the active fighter's command on `state` in place. */
function playCommand(state, { type, target }) {
  const u = unitOf(state, state.active), events = [], foe = state.units.find(f => f.id === target && isFoe(f) && alive(f)) || foeOf(state);
  let broken = null;
  if (type === 'guard') {
    const amount = Math.min(GUARD_HEAL, u.max - u.hp);
    u.hp += amount;
    state.guard = true;
    events.push({ kind: 'guard', id: u.id }, { kind: 'heal', id: u.id, amount });
  } else {
    const amount = hitAmount(state, u, foe, type), crit = foe.stun > 0, weak = foe.weak.includes(u.el);
    if (type === 'attack') state.energy = Math.min(ENERGY.max, state.energy + 1);
    if (type === 'skill') state.energy--;
    if (type === 'ultimate') state.rage = 0; else gainRage(state, RAGE.hit);
    events.push({ kind: 'move', id: u.id, target: foe.id, type, el: type === 'skill' ? u.el : null, weak: type === 'skill' && weak, crit });
    foe.hp = Math.max(0, foe.hp - amount);
    events.push({ kind: 'damage', id: foe.id, by: u.id, amount, crit, left: foe.hp });
    if (!alive(foe)) {
      events.push({ kind: 'ko', id: foe.id });
      if (!state.units.some(f => isFoe(f) && alive(f))) finish(state, 'win', events);
    } else if (type === 'skill' && weak && foe.shields > 0) {
      foe.shields--;
      events.push({ kind: 'shield', id: foe.id, by: u.id, left: foe.shields });
      if (!foe.shields) {
        broken = foe.id;
        foe.stun = STUN_TURNS;
        foe.intent = null;
        events.push({ kind: 'break', id: foe.id }, ...callRule('onBreak', state, { foe }));
      }
    }
  }
  if (state.over) return events;
  endTurn(state.units, u, broken).forEach(f => {
    f.shields = f.shieldMax;
    f.intent = { ...ERAS[state.era].boss.move };
    events.push({ kind: 'intent', id: f.id, move: f.intent.name });
  });
  if (type === 'guard') moveUp(state.units, u);
  return events;
}

function playFoe(state, foe) {
  const events = [{ kind: 'move', id: foe.id, type: 'foe', el: foe.el, name: foe.intent.name }];
  const guard = state.guard, info = { foe, bonus: 0 };
  events.push(...callRule('onAction', state, info));
  state.guard = false;
  gainRage(state, RAGE.struck);
  teamOf(state).forEach((u, i) => {
    if (!alive(u)) return;
    const amount = takenBy(state, i, foe.intent.amount + info.bonus, guard);
    u.hp = Math.max(0, u.hp - amount);
    events.push({ kind: 'damage', id: u.id, by: foe.id, amount, crit: false, left: u.hp });
    if (!alive(u)) events.push({ kind: 'ko', id: u.id });
  });
  if (!teamOf(state).some(alive)) finish(state, 'lose', events);
  else endTurn(state.units, foe);
  return events;
}

export function resolve(state, command) {
  if (refusal(state, command.type)) return { state, events: [] };
  const next = structuredClone(state), events = playCommand(next, command);
  while (!next.over) {
    const u = nextUnit(next.units);
    next.active = u.id;
    if (!isFoe(u)) { events.push({ kind: 'turn', id: u.id }); break; }
    events.push(...playFoe(next, u));
  }
  return { state: next, events };
}

/** How many fighters act, this one included, before the enemy does. Pass a preview to count from its turn order. */
export function turnsBeforeFoe(state, plan) {
  const order = plan ? [state.active, ...plan.order] : turnOrder(state, 12), n = order.indexOf(foeOf(state).id);
  return n < 0 ? order.length : n;
}

/** What a command would do: exact damage and healing, shields left on the boss, and the turns that follow. */
export function preview(state, command) {
  const reason = refusal(state, command.type), after = structuredClone(state);
  const events = reason === 'over' ? [] : playCommand(after, command);
  return {
    ok: !reason, reason,
    hits: events.filter(e => e.kind === 'damage').map(({ id, amount, crit }) => ({ id, amount, crit })),
    heal: events.find(e => e.kind === 'heal')?.amount ?? 0,
    shield: events.find(e => e.kind === 'shield')?.left ?? foeOf(state).shields,
    order: turnOrder(after, 8)
  };
}
