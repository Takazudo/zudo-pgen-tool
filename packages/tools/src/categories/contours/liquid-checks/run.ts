import { distance, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const origin = point(...ctx.gesture[0]);
  const width = Number(ctx.params.r);
  trace(ctx, draw, 8, [-0.8, -0.5, -0.21, 0.21, 0.5, 0.8], 4, { sample: 7, literal: true }, p => {
    const bend = 1.5 * Math.sin(distance(p, origin) / 62);
    return Math.cos(p.x / width + bend) * Math.sin(p.y / width);
  });
};
