/* The row of round portraits. With a chosen command it shows the order that command would lead to. */
import { bar } from './plates.js';
import { turnOrder, unitOf } from '../rules/battle.js';

const SHOWN = 7;

export function paintTurnRow(el, state, portraits, plan) {
  const now = turnOrder(state, SHOWN), order = plan && !state.over ? [state.active, ...plan.order].slice(0, SHOWN) : now;
  el.replaceChildren(...order.map((id, i) => {
    const u = unitOf(state, id), li = document.createElement('li'), face = document.createElement('button'), name = document.createElement('b');
    const picture = document.createElement('canvas'), from = portraits[id];
    if (from) { picture.width = from.width; picture.height = from.height; picture.getContext('2d').drawImage(from, 0, 0); }
    li.className = [i === 0 && 'active', u.side === 'foe' && 'foe', plan && id !== now[i] && 'moved'].filter(Boolean).join(' ');
    face.dataset.unit = id;
    face.setAttribute('aria-label', `Hồ sơ ${u.name}, còn ${u.hp} trên ${u.max} máu`);
    face.append(picture);
    name.textContent = u.name;
    li.append(face, name);
    if (u.side === 'team') li.insertAdjacentHTML('beforeend', bar(u));
    return li;
  }));
}
