import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { pair, stroke, tau, trace } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const threads = Number(ctx.params.n);
  const turns = Number(ctx.params.turns);
  const guide = stroke(ctx);
  const left = guide.rail(-118);
  const right = guide.rail(118);
  for (let thread = 0; thread < threads; thread++) {
    const phase = thread * tau / threads;
    const yarn = trace(370, t => mixPoint(left(t), right(t),
      0.5 + 0.5 * Math.cos(t * tau * turns + phase)));
    draw.line(yarn.map(pair), thread, 2.8);
  }
};
