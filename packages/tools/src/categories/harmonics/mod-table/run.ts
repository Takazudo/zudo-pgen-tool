import type { Run } from '../../../sdk.js';
import { radial, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ gesture: [center], params }, draw) => {
  const points = Number(params.n);
  const multiplier = Number(params.k);
  for (let index = 0; index < points; index++) {
    const angle = turn * index / points;
    const from = radial(center, angle, 352);
    const to = radial(center, multiplier * angle, 352);
    // Fixed points collapse during SDK quantization. Keep their place in the ink sequence.
    draw.line([from, to], Math.floor(index * 4 / points), 1.9);
  }
};
