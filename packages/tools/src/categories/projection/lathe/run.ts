import type { Run } from '../../../sdk.js';
import { camera, sample, turn } from '../../../shared/projection/geometry.js';

export const run: Run = (ctx, draw) => {
  const levels = ctx.params.n as number;
  const waist = ctx.params.k as number;
  const { cylinder } = camera(ctx, 0.14, 1.32);
  for (let i = 0; i < levels; i++) {
    const t = i / (levels - 1);
    const height = 601 * t - 299;
    const radius = 212 + waist * Math.cos(Math.PI * 2.5 * t - 0.8) + 39 * Math.sin(2 * turn * t);
    draw.line(sample(132, u => cylinder(radius, turn * u, height)), Math.floor(t * 4), 2.8);
  }
};
