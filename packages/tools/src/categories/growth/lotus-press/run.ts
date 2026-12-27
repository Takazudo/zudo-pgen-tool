import type { Run } from '../../../sdk.js';
import { offset, trace, turn } from '../../../shared/growth/geometry.js';

export const run: Run = ({ gesture: [center], params }, draw) => {
  const petals = Number(params.n);
  for (let layer = 0; layer < 8; layer++) {
    const radius = 362 * 0.81 ** layer;
    for (let petal = 0; petal < petals; petal++) {
      const direction = turn * (petal + layer * 0.36) / petals;
      const outline = trace(60, t => {
        const sweep = Math.sin(turn * t) * 2.62 / petals;
        return offset(center, direction + sweep, radius * Math.sin(Math.PI * t));
      });
      draw.fill(outline, layer);
      draw.line(outline, layer + 1, 2.5);
    }
  }
};
