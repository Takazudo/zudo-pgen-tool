import type { Run } from '../../../sdk.js';
import { field, mean, nested, ring } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  const layers = Number(ctx.params.folds);
  for (const { polygon, index } of field(ctx)) {
    const center = mean(polygon);
    const base = Math.floor(index / 3);
    for (let layer = 0; layer < layers; layer++) {
      const factor = 0.95 - layer * 0.84 / layers;
      draw.loop(nested(polygon, center, factor), base + layer, 4);
    }
    draw.fill(ring(center, 4), index);
  }
};
