/* Information panels over and under the stage. Each paint function rewrites one element from the state. */
import { ICON } from '../icons.js';
import { ERAS } from '../data/eras/index.js';
import { ELEMENTS } from '../rules/elements.js';
import { LINEUPS } from '../rules/lineups.js';
import { foeOf, incoming, teamOf, turnsBeforeFoe, unitOf } from '../rules/battle.js';

const percent = u => Math.max(0, u.hp / u.max * 100);
const tone = p => (p <= 25 ? 'low' : p <= 55 ? 'mid' : '');
export const bar = u => `<div class="bar"><i class="${tone(percent(u))}" style="width:${percent(u)}%"></i></div>`;

/** The boss bar keeps its elements between paints, so the pale ghost can drain behind the real value. */
export function paintBoss(el, state, plan) {
  const foe = foeOf(state), now = percent(foe), loss = plan ? plan.hits.reduce((n, h) => n + h.amount, 0) / foe.max * 100 : 0;
  if (el.dataset.unit !== foe.id) {
    el.dataset.unit = foe.id;
    el.innerHTML = `<h2>${foe.name}</h2><div class="bar"><i class="ghost"></i><i class="life"></i><i class="plan"></i></div><div class="meta"></div>`;
  }
  const $ = s => el.querySelector(s), cut = Math.min(now, loss);
  $('.ghost').style.width = $('.life').style.width = now + '%';
  $('.life').className = 'life ' + tone(now);
  $('.plan').style.cssText = `left:${now - cut}%;width:${cut}%`;
  const pips = Array.from({ length: foe.shieldMax }, (_, i) => `<i class="${i >= foe.shields ? 'off' : plan && i >= plan.shield ? 'plan' : ''}"></i>`).join('');
  $('.meta').innerHTML = `<span aria-label="Khiên ${foe.shields} trên ${foe.shieldMax}">Khiên<span class="pips">${pips}</span></span><span>Yếu: ${foe.weak.map(k => ICON[k] + ' ' + ELEMENTS[k]).join(' ')}</span>`;
}

export function paintPlace(el, state) {
  const era = ERAS[state.era], line = LINEUPS[state.lineup];
  el.innerHTML = `<h2>${era.place}</h2><p>${ICON.tide} ${era.rule.name} ${state.rule.water || 0}/3<span class="long">. ${era.rule.text}</span></p><p>Thế trận: ${line.name}<span class="long">. ${line.text}</span></p>`;
}

/** The boss's next move, its exact damage, and how many of your turns are left. Returns the mood for the stage. */
export function paintIntent(el, state, plan) {
  const foe = foeOf(state);
  el.hidden = !!state.over || foe.hp <= 0;
  el.classList.toggle('stunned', foe.stun > 0);
  if (foe.stun) {
    el.innerHTML = `<b>Choáng!</b>Chịu gấp đôi thêm ${foe.stun} lượt`;
    return 'stun';
  }
  if (!foe.intent) { el.hidden = true; return ''; }
  const alive = teamOf(state).map((u, i) => (u.hp > 0 ? incoming(state)[i] : null)).filter(n => n !== null), low = Math.min(...alive), high = Math.max(...alive);
  const turns = turnsBeforeFoe(state, plan), flood = state.rule.water >= 2;
  el.innerHTML = `<b>${flood ? 'Sóng Quét' : foe.intent.name}</b>Cả đội −${low === high ? high : low + ' đến −' + high}, ${turns <= 1 ? 'ngay sau lượt này' : `sau ${turns} lượt`}`;
  return turns <= 1 ? 'warn' : '';
}

export function paintFighter(el, state) {
  const u = unitOf(state, state.active);
  if (u.side !== 'team') return;
  el.innerHTML = `<h3><button data-unit="${u.id}">${u.name}<small>Xem hồ sơ</small></button></h3><div class="life">${bar(u)}<span>${u.hp}/${u.max} máu</span></div><div class="power"><span class="energy" role="img" aria-label="Năng lượng">${[0, 1, 2, 3, 4].map(i => `<i class="${i < state.energy ? 'on' : ''}"></i>`).join('')}</span><span>${state.energy}/5 NL</span></div>`;
}
