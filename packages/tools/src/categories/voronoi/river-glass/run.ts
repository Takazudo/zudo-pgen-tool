import type { Run } from '../../../sdk.js';
import { field, mean, nested } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  for (const { polygon, index } of field(ctx)) {
    const center = mean(polygon);
    polygon.forEach((corner, edge) => {
      const shard = [center, corner, polygon[(edge + 1) % polygon.length]];
      const pivot = mean(shard);
      if (edge % 3 === 0) draw.loop(nested(shard, pivot, 0.69), index, 2);
      else draw.fill(nested(shard, pivot, 0.92), index + edge);
    });
  }
};
