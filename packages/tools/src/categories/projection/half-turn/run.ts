import { polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { camera, sample, turn } from '../../../shared/projection/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = ctx.params.n as number;
  const twist = (ctx.params.k as number) * Math.PI;
  const { cylinder } = camera(ctx, -0.34, 0.84, 1460);

  for (let i = 0; i < count; i++) {
    const offset = (i / (count - 1) - 0.5) * 248;
    const strand = sample(310, t => {
      const section = polar(twist * t, offset);
      return cylinder(308 + section.x, turn * t, section.y);
    });
    draw.line(strand, Math.floor(4 * i / count), 2.7);
  }
};
