/* Turns the events of one resolve() into readable lines for the battle log, oldest first. No page access. */
import { ERAS } from '../data/eras/index.js';
import { beats } from './beats.js';
import { unitOf } from './battle.js';

export function logLines(events, state) {
  const era = ERAS[state.era], name = id => unitOf(state, id).name, out = [];
  const fallen = b => b.kos.map(id => ` ${name(id)} gục ngã.`).join('');
  for (const b of beats(events)) {
    if (b.kind === 'strike') {
      const { move } = b, data = era.team.find(t => t.id === move.id), hit = b.hits[0];
      const how = { attack: 'đánh thường', skill: `dùng ${data.skill}`, ultimate: `tung tuyệt kỹ ${data.ultimate}` }[move.type];
      const extra = (move.crit ? ', chí mạng' : '') + (move.weak ? ', khắc hệ' : '') + (b.broke ? ', vỡ khiên' : b.shield !== undefined ? `, khiên còn ${b.shield}` : '');
      out.push({ side: 'team', text: `${name(move.id)} ${how}: ${hit.amount} sát thương${extra}.${fallen(b)}` });
    } else if (b.kind === 'guard') {
      out.push({ side: 'team', text: `${name(b.id)} đỡ cho cả đội${b.heal ? `, hồi ${b.heal} máu` : ''}.` });
    } else if (b.kind === 'sweep') {
      const wave = b.rules.some(r => r.name === 'wave');
      out.push({ side: 'foe', text: `${name(b.move.id)} dùng ${b.move.name}${wave ? ', nước đầy nên sóng quét' : ''}: ${b.hits.map(h => `${name(h.id)} −${h.amount}`).join(', ')}.${fallen(b)}` });
    } else if (b.kind === 'wake') {
      out.push({ side: 'note', text: `${name(b.events[0].id)} tỉnh lại và dựng lại khiên.` });
    }
  }
  return out;
}
