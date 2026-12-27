import { add, point, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { flow } from '../../../shared/fluid/field.js';
import { pair } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const velocity = flow(ctx, [0.29, 0.33], 17, [
    [ctx.gesture[0], 0.82, 220], [ctx.gesture[1], 0.75, 281],
  ]);
  const count = Number(ctx.params.n);
  for (let i = 0; i < count; i++) {
    const center = point(ctx.random() * ctx.w, ctx.random() * ctx.h);
    const { x, y } = velocity(center);
    const angle = Math.atan2(y, x);
    const tail = add(center, polar(angle, -5));
    const tip = add(center, polar(angle, 10 + ctx.random() * 24));
    draw.line([pair(tail), pair(tip)], Math.floor(1.6 * angle), 1.5 + ctx.random() * 2.5);
  }
};
