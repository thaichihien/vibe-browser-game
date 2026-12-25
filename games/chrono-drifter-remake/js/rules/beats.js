/* Groups the events of resolve() into beats, the units the view animates:
   strike (a fighter's blow with its shield crack, break and rule change), sweep (an enemy's blow on
   the whole team), guard, wake, turn and over. */
const OPENS = { move: e => (e.type === 'foe' ? 'sweep' : 'strike'), guard: () => 'guard', intent: () => 'wake', turn: () => 'turn', over: () => 'over' };

export function beats(events) {
  const out = [];
  for (const e of events) {
    if (OPENS[e.kind]) out.push({ kind: OPENS[e.kind](e), events: [], hits: [], kos: [], rules: [] });
    const b = out.at(-1);
    b.events.push(e);
    if (e.kind === 'move') b.move = e;
    if (e.kind === 'guard' || e.kind === 'turn') b.id = e.id;
    if (e.kind === 'over') b.result = e.result;
    if (e.kind === 'damage') b.hits.push(e);
    if (e.kind === 'heal') b.heal = e.amount;
    if (e.kind === 'shield') b.shield = e.left;
    if (e.kind === 'break') b.broke = true;
    if (e.kind === 'ko') b.kos.push(e.id);
    if (e.kind === 'rule') b.rules.push(e);
  }
  return out;
}
