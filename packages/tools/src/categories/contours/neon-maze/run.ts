import type { Run } from '../../../sdk.js';
import { trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const pitch = Number(ctx.params.k);
  trace(ctx, draw, 8, [-0.4, -0.13, 0.13, 0.4], 5, { sample: 5, literal: true }, ({ x, y }) => {
    const grid = Math.sin(x / pitch) * Math.cos(y / pitch);
    return grid + 0.22 * Math.sin((x + y) / 73) + 0.12 * Math.sin((x - y) / 53);
  });
};
