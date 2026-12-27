import { distance, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const [start, end] = ctx.gesture.map(p => point(...p));
  const wavelength = Number(ctx.params.period);
  const ratio = Number(ctx.params.ratio);
  // Preserve the phase precision used for this tool's original wave sources.
  const phase = (radius: number) => radius * 6.283185307 / wavelength;
  const inks = [2, 3, 1, 0];
  trace(ctx, draw, 7, [-1.15, -0.4, 0.48, 1.12],
    i => [inks[i], i === 0 || i === 3 ? 4 : 1.9], null,
    p => Math.cos(phase(distance(p, start))) + Math.sin(phase(distance(p, end)) * ratio / 100));
};
