import type { Run } from '../../../sdk.js';
import { disc, measure, offset, tau, tuple } from '../../../shared/brush/geometry.js';

const shapes = ['星', '丸', '短線'];

export const run: Run = ({ gesture, params, random }, draw) => {
  const path = measure(gesture);
  const count = Number(params.count);
  const scatter = Number(params.scatter);
  for (let i = 0; i < count; i++) {
    const t = random();
    const side = random() * 2 - 1;
    const heading = path.heading(t);
    const center = offset(path.at(t), heading + Math.PI / 2, side * scatter);
    const radius = (1 - Math.abs(side) * 0.7) * (3 + random() ** 2 * 26);
    const ink = Math.floor(random() * 6);
    const shape = params.shape === 'ミックス' ? shapes[i % shapes.length] : params.shape;
    switch (shape) {
      case '星':
        draw.fill(Array.from({ length: 8 }, (_, tip) =>
          tuple(offset(center, heading + tip * tau / 8, tip % 2 ? radius * 0.22 : radius))), ink);
        break;
      case '丸':
        draw.fill(disc(center, radius * 0.4, 14), ink);
        break;
      case '短線':
        draw.line([tuple(center), tuple(offset(center, heading, radius * 1.7))], ink,
          Math.max(1.5, radius * 0.2));
    }
  }
};
