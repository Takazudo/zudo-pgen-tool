import { add, point, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { nested, regions } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  const center = point(...ctx.gesture[0]);
  const blades = Number(ctx.params.n);
  const sites = Array.from({ length: blades }, (_, i) =>
    add(center, polar(2 * Math.PI * i / blades, 168 + ctx.random() * 82)));

  for (const { polygon, site, index } of regions(ctx, sites)) {
    for (let step = 0; step < 12; step++) {
      const outline = nested(polygon, site, 0.98 - step * 0.065, step * 0.012);
      draw.loop(outline, index + Math.floor(step / 4), 2.6);
    }
  }
};
