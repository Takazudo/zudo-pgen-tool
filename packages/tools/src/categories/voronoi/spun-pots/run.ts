import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { anchor, field, mean, perimeter } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  const turns = Number(ctx.params.laps);
  const intervals = turns * 37;
  for (const { polygon } of field(ctx)) {
    const center = mean(polygon);
    const edge = perimeter(polygon);
    const spiral = Array.from({ length: intervals + 1 }, (_, i) => {
      const t = i / intervals;
      const outside = edge((t * turns) % 1);
      return anchor(mixPoint(outside, center, 0.04 + 0.94 * t));
    });
    draw.line(spiral, Math.floor(ctx.random() * 4), 3.2);
  }
};
