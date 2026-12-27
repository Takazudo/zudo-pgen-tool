import { distance, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { levels, trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const [start, end] = ctx.gesture.map(p => point(...p));
  const span = distance(start, end);
  const count = Number(ctx.params.n);
  const offsets = levels(count, i => (i / count - 0.5) * span * 1.92);
  trace(ctx, draw, 8, offsets, 3.5, { sample: 8, setup: count }, p => {
    const difference = distance(start, p) - distance(end, p);
    return difference + 14 * Math.cos(p.y / 25 + p.x / 51);
  });
};
