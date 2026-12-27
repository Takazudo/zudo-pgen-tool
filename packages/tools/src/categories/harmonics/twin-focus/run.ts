import type { Run } from '../../../sdk.js';
import { polygon } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ gesture: [first, second], params }, draw) => {
  const spacing = Number(params.k);
  const pairs = Math.floor(795 / spacing);
  const width = spacing * 0.29;
  for (let pair = 0; pair < pairs; pair++) {
    const offset = pair * spacing;
    draw.loop(polygon(first, 5 + offset, 184), 0, width);
    draw.loop(polygon(second, 6 + offset * 1.041, 184), 2, width);
  }
};
