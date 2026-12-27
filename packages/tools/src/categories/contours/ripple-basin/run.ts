import { distance, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { levels, site, trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const [start, end] = ctx.gesture.map(p => point(...p));
  const drop = site(ctx, 30);
  const wavelength = Number(ctx.params.n);
  trace(ctx, draw, 9, levels(9, i => i * 0.56 - 2.24), 2.6, { sample: 13, setup: 2 }, p => {
    const waves = Math.sin(distance(p, start) / wavelength) + Math.cos(distance(p, end) / 42);
    return waves + Math.sin(distance(p, drop) / 73);
  });
};
