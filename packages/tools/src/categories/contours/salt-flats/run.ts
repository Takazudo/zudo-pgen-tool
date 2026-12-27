import type { Run } from '../../../sdk.js';
import { levels, trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const grain = Number(ctx.params.r);
  trace(ctx, draw, 9, levels(14, i => i * 0.32 - 2), 2.8, { sample: 5 }, ({ x, y }) => {
    const tide = Math.sin((x + y * 0.44) / grain) + Math.cos((y - x * 0.36) / 73);
    return tide + 0.4 * Math.sin((x - y) / 21) + 0.18 * Math.cos(y / 16);
  });
};
