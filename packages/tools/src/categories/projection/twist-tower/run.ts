import type { Run } from '../../../sdk.js';
import { camera, radians, turn } from '../../../shared/projection/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = ctx.params.n as number;
  const twist = radians(ctx.params.k as number);
  const { cylinder } = camera(ctx, 0, 1.21);
  for (let i = 0; i < count; i++) {
    const angle = turn * i / count;
    const top = cylinder(289, angle, 242);
    // The first thread uses the last ink, even with palettes shorter than four.
    draw.line([top, cylinder(289, angle - twist, -242)], -1, 2.7);
    draw.line([top, cylinder(289, angle + twist, -242)], 1, 2.7);
  }
};
