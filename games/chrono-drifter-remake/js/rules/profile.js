/* What the profile window says about one unit. No page access. Damage goes through preview(), so it matches the battle. */
import { ERAS } from '../data/eras/index.js';
import { foeOf, preview, teamOf, turnOrder, unitOf } from './battle.js';

const ready = (state, id) => ({ ...state, active: id, energy: 5, rage: 100, over: null });

export function profileOf(state, id) {
  const u = unitOf(state, id), era = ERAS[state.era], foe = foeOf(state), states = [];
  const order = turnOrder(state, 12), common = { id, name: u.name, side: u.side, el: u.el, hp: u.hp, max: u.max, spd: u.spd, states, next: u.hp > 0 && !u.stun ? order.indexOf(id) : -1 };
  if (u.hp <= 0) states.push('Đã gục');
  if (u.side === 'foe') {
    if (u.stun) states.push(`Choáng thêm ${u.stun} lượt, chịu gấp đôi sát thương`);
    if (state.lineup === 'ridge' && !u.stun) states.push('Chiếm cao điểm, chịu ít hơn 20%');
    return { ...common, bio: era.boss.bio, weak: u.weak, shields: u.shields, shieldMax: u.shieldMax, moves: [{ type: 'foe', name: era.boss.move.name, amount: era.boss.move.amount }] };
  }
  const data = era.team.find(t => t.id === id), hit = type => preview(ready(state, id), { type }).hits[0].amount;
  if (state.guard) states.push('Được đỡ, đòn kế giảm một nửa');
  if (state.lineup === 'ranks' && teamOf(state).indexOf(u) > 1) states.push('Hàng sau, chịu ít hơn 40%');
  if (state.lineup === 'ring') states.push('Vây bọc, gây và chịu thêm 25%');
  return {
    ...common, bio: data.bio, counters: foe.weak.includes(u.el),
    moves: [{ type: 'attack', name: 'Đánh thường', amount: hit('attack') }, { type: 'skill', name: data.skill, amount: hit('skill') }, { type: 'ultimate', name: data.ultimate, amount: hit('ultimate') }]
  };
}
