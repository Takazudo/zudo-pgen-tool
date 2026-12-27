import type { Run } from '../../../sdk.js';
import { flow, stream } from '../../../shared/fluid/field.js';
import { pair, ring, sites } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const velocity = flow(ctx, [0.2, 0.4], 15, [
    [ctx.gesture[0], 0.68, 326], [[200, 226], -0.4, 218], [[953, 599], -0.69, 200],
  ]);
  // Sample the entire cloud before drawing any random colors or lengths.
  for (const start of sites(ctx, Number(ctx.params.n), 30)) {
    const color = Math.floor(ctx.random() * 4);
    const trail = stream(velocity, start, 12, 2 + ctx.random() * 6);
    draw.line(trail.map(pair), color, 2.1);
    draw.fill(ring(trail[12], 2 + ctx.random() * 5, 18).map(pair), color);
  }
};
