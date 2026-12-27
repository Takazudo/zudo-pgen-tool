import { add, mix, mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { disc, stroke, tuple } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const cord = stroke(ctx);
  const count = Number(ctx.params.n);
  draw.line(cord.points, 0, 5);
  for (let i = 0; i < count; i++) {
    const start = cord.at((i + 0.06) / count);
    const end = cord.at((i + 0.95) / count);
    const drop = point(0, mix(50, 158, ctx.random()));
    const left = add(start, drop);
    const right = add(end, drop);
    const notch = add(mixPoint(left, right, 0.5), drop, -mix(0.12, 0.61, ctx.random()));
    draw.fill([start, left, notch].map(tuple), i);
    draw.fill([start, notch, right, end].map(tuple), i + 1);
    draw.fill(disc(start, 6), 2);
  }
};
