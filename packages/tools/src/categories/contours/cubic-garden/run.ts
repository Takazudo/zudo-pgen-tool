import type { Run } from '../../../sdk.js';
import { levels, trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const [[cx, cy]] = ctx.gesture;
  const amplitude = Number(ctx.params.k);
  trace(ctx, draw, 8, levels(19, i => 23 + 21 * i), 3, { sample: 6 }, ({ x, y }) => {
    const radius = (((x - cx) * 0.75) ** 4 + (y - cy) ** 4) ** 0.25;
    return radius + amplitude * Math.cos(x / 41) * Math.sin(y / 29);
  });
};
