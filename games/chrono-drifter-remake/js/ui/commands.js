/* The moves of the active fighter, each under its own name. The first press chooses one and shows what it
   would do; the second confirms it. */
import { ICON } from '../icons.js';
import { ERAS } from '../data/eras/index.js';
import { ELEMENTS } from '../rules/elements.js';
import { foeOf, preview, unitOf } from '../rules/battle.js';

export const TYPES = ['attack', 'skill', 'guard', 'ultimate'];

const dataOf = state => ERAS[state.era].team.find(t => t.id === state.active);
const nameOf = (state, type) => (type === 'guard' ? 'Đỡ' : dataOf(state)[type]);

/** What a card says: its cost, its exact result, and a second line for what else it does. */
function card(state, type, p) {
  const u = unitOf(state, state.active), foe = foeOf(state), hit = p.hits[0], damage = hit && `<strong>${hit.amount}</strong> sát thương${hit.crit ? ' · chí mạng' : ''}`;
  if (type === 'attack') return { cost: '+1 NL', main: damage, more: 'Tích năng lượng' };
  if (type === 'guard') return { cost: 'Miễn phí', main: `Hồi <strong>${p.heal}</strong> máu`, more: 'Giảm nửa đòn kế, lên lượt' };
  if (type === 'ultimate') return { cost: 'Tuyệt kỹ', main: damage, more: p.ok ? 'Sẵn sàng' : `Đang nạp ${state.rage}/100` };
  const effect = state.energy < 1 ? 'Thiếu năng lượng' : foe.stun ? 'Trùm đang choáng' : p.shield < foe.shields ? 'Khắc hệ · phá một khiên' : foe.weak.includes(u.el) ? 'Khắc hệ' : 'Không khắc trùm';
  return { cost: '1 NL', main: `${ICON[u.el]} ${ELEMENTS[u.el]} · ${damage}`, more: effect };
}

/** What the player is about to do, for the message line. */
export function describe(state, type) {
  const u = unitOf(state, state.active), foe = foeOf(state), p = preview(state, { type });
  if (type === 'guard') return `${u.name} thủ thế: đòn kế giảm một nửa, ${p.heal ? `hồi ${p.heal} máu` : 'máu đang đầy'} và lên lượt sớm hơn. Bấm lần nữa để chọn.`;
  const cracks = p.shield < foe.shields;
  return `${nameOf(state, type)}: ${p.hits[0].amount} sát thương${p.hits[0].crit ? ' chí mạng' : ''}${cracks ? (p.shield ? ', mất một khiên' : ', VỠ KHIÊN và huỷ đòn của trùm') : ''}. Bấm lần nữa để đánh.`;
}

export function paintCommands(el, state, { busy, chosen }) {
  if (!el.children.length) el.innerHTML = TYPES.map((t, i) => `<button data-type="${t}" aria-keyshortcuts="${i + 1}"><kbd>${i + 1}</kbd><b></b><i class="cost"></i><span class="main"></span><small></small>${t === 'ultimate' ? '<span class="charge"></span>' : ''}</button>`).join('');
  if (unitOf(state, state.active).side !== 'team') return;
  for (const b of el.children) {
    const type = b.dataset.type, p = preview(state, { type }), c = card(state, type, p), set = (q, html) => { b.querySelector(q).innerHTML = html ?? ''; };
    b.disabled = busy || !p.ok;
    b.classList.toggle('chosen', chosen === type);
    b.setAttribute('aria-pressed', chosen === type);
    set('b', (type === 'ultimate' ? '★ ' : '') + nameOf(state, type));
    set('.cost', c.cost);
    set('.main', c.main);
    set('small', c.more);
    if (type === 'ultimate') { b.classList.toggle('ready', p.ok); b.querySelector('.charge').style.width = state.rage + '%'; }
  }
}
