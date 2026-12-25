/* The four stagings. Each one changes tactics as well as where people stand. */
import { pick } from './rng.js';

const same = () => 1;

export const LINEUPS = {
  face: { name: 'Đối mặt', text: 'Hai bên ngang sức, không ai có lợi thế.', dealt: same, taken: same },
  ranks: { name: 'Hàng ngũ', text: 'Hai người hàng sau chịu ít hơn 40% sát thương.', dealt: same, taken: i => (i > 1 ? .6 : 1) },
  ring: { name: 'Vây bọc', text: 'Đội gây thêm 25% sát thương, nhưng cũng chịu thêm 25%.', dealt: () => 1.25, taken: () => 1.25 },
  ridge: { name: 'Trùm chiếm cao điểm', text: 'Đội gây ít hơn 20% cho tới khi phá khiên.', dealt: target => (target.stun ? 1 : .8), taken: same }
};

export const pickLineup = (rng, previous) => pick(rng, Object.keys(LINEUPS).filter(k => k !== previous));
