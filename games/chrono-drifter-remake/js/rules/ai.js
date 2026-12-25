/* A plain, sensible player. The tests use it to tune difficulty. */
import { foeOf, incoming, preview, teamOf, turnOrder, unitOf } from './battle.js';

export function simplePlayer(state) {
  const u = unitOf(state, state.active), foe = foeOf(state), ok = type => preview(state, { type }).ok;
  const foeNext = turnOrder(state, 2)[1] === foe.id;
  if (ok('ultimate')) return { type: 'ultimate' };
  if (foe.shields && foe.weak.includes(u.el) && ok('skill')) return { type: 'skill' };
  const hits = incoming(state);
  if (foeNext && !state.guard && teamOf(state).some((t, i) => t.hp > 0 && t.hp <= hits[i])) return { type: 'guard' };
  return { type: 'attack' };
}
