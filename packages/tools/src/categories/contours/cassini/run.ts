import { distance, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { levels, trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const [left, right] = ctx.gesture.map(p => point(...p));
  const count = Number(ctx.params.n);
  const radii = levels(count, i => 60 + i * 505 / count);
  trace(ctx, draw, 8, radii, 2.8, { sample: 8 },
    p => Math.sqrt(distance(p, left) * distance(p, right)));
};
