import { distance, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { levels, trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const center = point(...ctx.gesture[0]);
  const lobes = Number(ctx.params.n), radius = Number(ctx.params.r);
  trace(ctx, draw, 8, levels(18, i => 8 + i * 9), 2.6, { sample: 7 }, p => {
    const angle = Math.atan2(p.y - center.y, p.x - center.x);
    return Math.abs(distance(p, center) - radius + 51 * Math.sin(lobes * angle));
  });
};
