/* Turns the events of one resolve() into readable lines for the battle log, oldest first. No page access.
   A line is { side, text, parts }, where parts mark the names, moves and notable results for styling. */
import { ERAS } from '../data/eras/index.js';
import { beats } from './beats.js';
import { unitOf } from './battle.js';

const part = kind => text => ({ kind, text }), who = part('who'), move = part('move'), note = part('note'), fell = part('fell'), plain = part('');

export function logLines(events, state) {
  const era = ERAS[state.era], name = id => unitOf(state, id).name, out = [];
  const add = (side, b, ...parts) => {
    const all = [...parts, plain('.'), ...b.kos.map(id => fell(` ${name(id)} gục ngã.`))];
    out.push({ side, parts: all, text: all.map(p => p.text).join('') });
  };
  for (const b of beats(events)) {
    if (b.kind === 'strike') {
      const { move: m } = b, data = era.team.find(t => t.id === m.id), hit = b.hits[0];
      const extra = [m.crit && 'chí mạng', m.weak && 'khắc hệ', b.broke ? 'vỡ khiên' : b.shield !== undefined && `khiên còn ${b.shield}`].filter(Boolean);
      add('team', b, who(name(m.id)), plain(' dùng '), move(data[m.type]), plain(` lên ${name(hit.id)}: ${hit.amount} sát thương`), ...extra.map(t => note(', ' + t)));
    } else if (b.kind === 'guard') {
      add('team', b, who(name(b.id)), plain(` đỡ cho cả đội${b.heal ? `, hồi ${b.heal} máu` : ''}`));
    } else if (b.kind === 'sweep') {
      const wave = b.rules.some(r => r.name === 'wave');
      add('foe', b, who(name(b.move.id)), plain(' dùng '), move(b.move.name), ...(wave ? [note(', sóng quét')] : []), plain(': ' + b.hits.map(h => `${name(h.id)} −${h.amount}`).join(', ')));
    } else if (b.kind === 'wake') {
      add('note', b, who(name(b.events[0].id)), plain(' tỉnh lại và dựng lại khiên'));
    }
  }
  return out;
}
