import type { Run } from '../../../sdk.js';
import { camera } from '../../../shared/projection/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = ctx.params.n as number;
  const bend = ctx.params.k as number;
  const { project } = camera(ctx, 0.68, 0.92);
  const saddle = (u: number, v: number) => project(366 * u, 312 * v, bend * u * v);

  for (let i = 0; i < count; i++) {
    const t = 2 * i / (count - 1) - 1;
    draw.line([saddle(-1, t), saddle(1, t)], 0, 3.4);
    draw.line([saddle(t, -1), saddle(t, 1)], 2, 3.4);
  }
};
