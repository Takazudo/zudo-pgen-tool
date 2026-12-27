import { mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { circle, sample } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  const focus = point(...ctx.gesture[0]);
  for (const { a, b, length } of neighbors(scatter(ctx, 74), 290, 4)) {
    const control = mixPoint(mixPoint(a, b, 0.5), focus, 0.48);
    const route = sample(22, t => mixPoint(mixPoint(a, control, t), mixPoint(control, b, t), t));
    draw.line(route, Math.floor(length / 66), 2.7);
    draw.fill(circle(a, 5));
  }
};
