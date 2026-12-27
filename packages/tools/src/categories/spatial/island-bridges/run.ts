import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { bearing, circle, offset, pair, sample } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  const islands = scatter(ctx, 71);
  for (const { a, b } of neighbors(islands, 248, 2)) {
    const normal = bearing(b, a) + Math.PI / 2;
    for (const side of [-10, 10]) {
      draw.line([pair(offset(a, normal, side)), pair(offset(b, normal, side))], 0, 2.7);
    }
    const truss = sample(13, t => offset(mixPoint(a, b, t), normal, 10 * Math.cos(t * 13 * Math.PI)));
    draw.line(truss, 2, 1.7);
  }
  for (const island of islands) draw.fill(circle(island, 16), 1);
};
