import { distance, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { camera, sample } from '../../../shared/projection/geometry.js';

export const run: Run = (ctx, draw) => {
  const rows = ctx.params.n as number;
  const { project } = camera(ctx, 0.21, 0.93, 2100);
  // Ripple coordinates stay relative to the original design center on every frame.
  const [x0, y0] = ctx.gesture[0];
  const origin = point(x0 - 600, y0 - 400);
  for (let i = 0; i < rows; i++) {
    const y = 648 * i / (rows - 1) - 324;
    const wave = sample(176, t => {
      const x = 942 * t - 471;
      const r = distance(origin, point(x, y));
      return project(x, y, 111 * Math.cos(r / 37) * Math.exp(-r / 415));
    });
    const accent = i % 7 === 0;
    draw.line(wave, accent ? 1 : 0, accent ? 4 : 2.5);
  }
};
