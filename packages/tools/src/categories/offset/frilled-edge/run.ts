import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { measure, pair, stroke, tau, trace } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const rows = Number(ctx.params.ribs);
  const pleats = Number(ctx.params.n);
  const guide = stroke(ctx);
  const base = measure(guide.points).at;
  const edge = guide.rail(173);
  for (let row = 0; row < rows; row++) {
    const profile = trace(460, t => {
      const wave = 0.74 + 0.31 * Math.sin(t * pleats * tau + row * 0.33);
      return mixPoint(base(t), edge(t), (row + 1) / rows * wave);
    });
    draw.line(profile.map(pair), row, 2.6);
  }
};
