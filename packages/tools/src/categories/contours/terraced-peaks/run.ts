import { distance } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { levels, site, trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const peaks = Array.from({ length: 5 }, () => site(ctx, 96));
  const foot = Number(ctx.params.r);
  const terraces = levels(14, i => 11 + i * foot / 14);
  trace(ctx, draw, 8, terraces, 3, { sample: 17, setup: 6 }, p => {
    let nearest = Infinity;
    for (const peak of peaks) nearest = Math.min(nearest, distance(p, peak));
    return nearest;
  });
};
