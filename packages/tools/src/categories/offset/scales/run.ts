import { add, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { measure, pair, stroke, trace } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = Number(ctx.params.n);
  const guide = stroke(ctx);
  for (let row = 0; row < 7; row++) {
    const rail = measure(guide.offset((row - 3) * 28));
    for (let i = 0; i < count; i++) {
      const t = (i + (row % 2) / 2) / count;
      const center = rail.at(t);
      const start = rail.heading(t);
      const arc = trace(22, u => add(center, polar(start + Math.PI * u, 635 / count)));
      draw.line(arc.map(pair), row, 3.8);
    }
  }
};
