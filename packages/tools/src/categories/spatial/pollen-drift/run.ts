import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { bearing, circle, offset, pair } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  for (const { a, b, from, to, length } of neighbors(scatter(ctx, 55), 139, 4)) {
    const tip = offset(a, bearing(a, b) + 0.57, length * 0.55);
    draw.line([pair(a), pair(mixPoint(a, b, 0.24)), pair(tip)], to, 1.9);
    draw.fill(circle(tip, 3), from);
  }
};
