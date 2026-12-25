/* The four commands. The first press chooses one and shows what it would do; the second confirms it. */
import { LINE } from '../icons.js';
import { ERAS } from '../data/eras/index.js';
import { ELEMENTS } from '../rules/elements.js';
import { foeOf, preview, unitOf } from '../rules/battle.js';

export const TYPES = ['attack', 'skill', 'guard', 'ultimate'];
const NAMES = { attack: 'Đánh', skill: 'Khắc hệ', guard: 'Đỡ', ultimate: 'Tuyệt kỹ' };

const dots = n => `<span class="energy" role="img" aria-label="Còn ${n} trên 5 năng lượng">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

function note(state, type) {
  const u = unitOf(state, state.active), foe = foeOf(state);
  if (type === 'attack') return '+1 năng lượng';
  if (type === 'guard') return 'Giảm nửa đòn kế, lên lượt';
  if (type === 'ultimate') return state.rage >= 100 ? 'Sẵn sàng' : `Nộ ${state.rage}%`;
  if (state.energy < 1) return dots(0) + 'hết năng lượng';
  return dots(state.energy) + (foe.stun ? ELEMENTS[u.el] : foe.weak.includes(u.el) ? 'khiên −1' : `${ELEMENTS[u.el]} không khắc trùm`);
}

/** What the player is about to do, for the message line. */
export function describe(state, type) {
  const u = unitOf(state, state.active), data = ERAS[state.era].team.find(t => t.id === u.id), foe = foeOf(state), p = preview(state, { type });
  if (type === 'guard') return `${u.name} thủ thế: đòn kế giảm một nửa, ${p.heal ? `hồi ${p.heal} máu` : 'máu đang đầy'} và lên lượt sớm hơn. Bấm lần nữa để chọn.`;
  const name = { attack: 'Đánh thường', skill: data.skill, ultimate: data.ultimate }[type], cracks = p.shield < foe.shields;
  return `${name}: ${p.hits[0].amount} sát thương${p.hits[0].crit ? ' chí mạng' : ''}${cracks ? (p.shield ? ', mất một khiên' : ', VỠ KHIÊN và huỷ đòn của trùm') : ''}. Bấm lần nữa để đánh.`;
}

export function paintCommands(el, state, { busy, chosen }) {
  if (!el.children.length) el.innerHTML = TYPES.map((t, i) => `<button data-type="${t}" aria-keyshortcuts="${i + 1}">${LINE[t]}<b>${NAMES[t]}</b><small></small><em></em>${t === 'ultimate' ? '<span class="charge"></span>' : ''}</button>`).join('');
  if (unitOf(state, state.active).side !== 'team') return;
  for (const b of el.children) {
    const type = b.dataset.type, p = preview(state, { type });
    b.disabled = busy || !p.ok;
    b.classList.toggle('chosen', chosen === type);
    b.setAttribute('aria-pressed', chosen === type);
    b.querySelector('small').innerHTML = note(state, type);
    b.querySelector('em').textContent = type === 'guard' ? '+' + p.heal : p.hits[0]?.amount ?? '';
    if (type === 'ultimate') { b.classList.toggle('ready', p.ok); b.querySelector('.charge').style.width = state.rage + '%'; }
  }
}
