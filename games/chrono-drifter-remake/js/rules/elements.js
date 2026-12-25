/* Nine elements. In RING each one beats the next. Light and dark hurt each other; steel is neutral. */
export const RING = ['storm', 'tide', 'ember', 'verdant', 'forge', 'frost'];

export const ELEMENTS = {
  storm: 'Sét', tide: 'Thuỷ', ember: 'Hoả', verdant: 'Mộc', forge: 'Kim',
  frost: 'Băng', radiant: 'Quang', umbra: 'Ám', steel: 'Thép'
};

const STRONG = 1.6, RESISTED = .7;

/** Damage multiplier for a skill of element `el` against a unit. Its listed weaknesses win over the ring. */
export function skillFactor(el, target) {
  if (target.weak.includes(el)) return STRONG;
  const a = RING.indexOf(el), d = RING.indexOf(target.el);
  return a >= 0 && d >= 0 && (d + 1) % RING.length === a ? RESISTED : 1;
}
