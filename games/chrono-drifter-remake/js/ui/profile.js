/* The profile window: a full-length picture, health, element, states, moves and a story, for anyone in the battle. */
import { ICON } from '../icons.js';
import { ELEMENTS } from '../rules/elements.js';
import { profileOf } from '../rules/profile.js';
import { bar } from './plates.js';

const el = document.getElementById('profile');
let shown = null;

const copy = from => { const c = document.createElement('canvas'); c.width = from.width; c.height = from.height; c.getContext('2d').drawImage(from, 0, 0); return c; };
const turn = n => (n < 0 ? 'Không ra đòn' : n === 0 ? 'Đang tới lượt' : `Sau ${n} lượt nữa`);
const NOTE = { attack: '+1 năng lượng', skill: 'Tốn 1 năng lượng', ultimate: 'Cần đủ 100% nộ', foe: 'Đánh cả đội' };

function paint(state, stage) {
  const p = profileOf(state, shown), foe = p.side === 'foe';
  el.innerHTML = `<nav aria-label="Chọn nhân vật"></nav>
    <div class="sheet"><div class="figure"></div><div>
      <h2>${p.name}</h2><p class="role">${foe ? 'Trùm' : 'Phe bạn'} · ${ICON[p.el]} Hệ ${ELEMENTS[p.el]}</p>
      <p class="bio">${p.bio}</p>
      ${bar(p)}<p class="facts"><span>${ICON.heart} ${p.hp}/${p.max} máu</span><span>Tốc độ ${p.spd}</span><span>${turn(p.next)}</span></p>
      ${foe ? `<p>Khiên ${p.shields}/${p.shieldMax}. Sợ hệ ${p.weak.map(k => ICON[k] + ' ' + ELEMENTS[k]).join(' và ')}.</p>` : `<p>${p.counters ? 'Chiêu khắc trùm: mạnh hơn và phá một khiên.' : 'Chiêu không khắc trùm này.'}</p>`}
    </div></div>
    <h3>Trạng thái</h3><p>${p.states.length ? p.states.map(s => `<span class="chip">${s}</span>`).join('') : 'Không có hiệu ứng nào.'}</p>
    <h3>Chiêu thức</h3><ul>${p.moves.map(m => `<li><b>${m.name}</b><span>${NOTE[m.type]}</span><em>${m.amount}</em></li>`).join('')}</ul>
    <button class="solid">Đóng</button>`;
  el.querySelector('.figure').append(copy(stage.figures[p.id]));
  el.querySelector('nav').append(...state.units.map(u => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', u.name);
    b.setAttribute('aria-pressed', u.id === shown);
    b.append(copy(stage.portraits[u.id]));
    b.onclick = () => { shown = u.id; paint(state, stage); el.querySelector('[aria-pressed=true]').focus(); };
    return b;
  }));
  el.querySelector('.solid').onclick = () => el.close();
}

export function openProfile(state, stage, id) {
  shown = id;
  paint(state, stage);
  if (!el.open) el.showModal();
  el.scrollTop = 0;
}
// A click on the backdrop lands on the dialog itself.
el.addEventListener('click', e => { if (e.target === el) el.close(); });
