import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { circle, pair } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  const stars = scatter(ctx, 47);
  for (const { a, b, length } of neighbors(stars, 140, 2)) {
    draw.line([pair(a), pair(b)], 0, 1.7);
    if (length > 80) draw.fill(circle(mixPoint(a, b, 0.5), 4), 2);
  }
  for (const star of stars) {
    draw.fill(circle(star, 2 + 6 * ctx.random()), 1);
    if (ctx.random() < 0.12) draw.loop(circle(star, 14, 36), 2);
  }
};
