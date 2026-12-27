import type { Run } from '../../../sdk.js';
import { camera, turn } from '../../../shared/projection/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = ctx.params.n as number;
  const revolutions = ctx.params.k as number;
  const { cylinder } = camera(ctx, 0, 1.18);
  const treadAngle = turn * revolutions * 0.8 / count;
  for (let i = 0; i < count; i++) {
    const start = i * turn * revolutions / count;
    const end = start + treadAngle;
    const height = 535 * i / count - 253;
    draw.fill([
      cylinder(95, start, height), cylinder(269, start, height),
      cylinder(269, end, height), cylinder(95, end, height),
    ], Math.floor(4 * i * revolutions / count));
  }
};
