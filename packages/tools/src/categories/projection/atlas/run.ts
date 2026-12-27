import type { Run } from '../../../sdk.js';
import { camera, radians, sample, turn } from '../../../shared/projection/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = ctx.params.n as number;
  const { cylinder } = camera(ctx, 0, radians(ctx.params.k as number));
  const sphere = (longitude: number, colatitude: number) =>
    cylinder(339 * Math.sin(colatitude), longitude, 339 * Math.cos(colatitude));

  for (let i = 0; i < count; i++) {
    const longitude = turn * i / count;
    draw.line(sample(124, t => sphere(longitude, Math.PI * t)), Math.floor(4 * i / count), 3);
  }
  for (let row = 1; row <= 22; row++) {
    const colatitude = Math.PI * row / 23;
    draw.line(sample(135, t => sphere(turn * t, colatitude)), 0, 2.4);
  }
};
