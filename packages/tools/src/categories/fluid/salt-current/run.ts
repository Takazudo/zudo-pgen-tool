import { point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { flow, stream } from '../../../shared/fluid/field.js';
import { pair } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const velocity = flow(ctx, [1.68, 0.1], Number(ctx.params.age), [
    [ctx.gesture[0], 0.27, 230], [ctx.gesture[1], -0.31, 230],
  ]);
  const count = Number(ctx.params.n);
  for (let i = 0; i < count; i++) {
    const start = point(12, 18 + (ctx.h - 36) * i / count);
    draw.line(stream(velocity, start, 184, 8).map(pair), Math.floor(i / 15), i % 9 === 0 ? 4 : 1.8);
  }
};
