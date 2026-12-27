import type { Run } from '../../../sdk.js';
import { disc, offset, stroke, tuple } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const path = stroke(ctx);
  const divisions = 10 * Number(ctx.params.n);
  const width = Number(ctx.params.r);
  draw.line(path.points, 0, 5);
  for (let i = 0; i <= divisions; i++) {
    const t = i / divisions;
    const base = path.at(t);
    const normal = path.normal(t);
    const major = i % 10 === 0;
    const mid = i % 5 === 0;
    const scale = major ? 1 : mid ? 0.67 : 0.29;
    const tip = offset(base, normal, width * scale);
    draw.line([tuple(base), tuple(tip)], mid ? 2 : 0, 1 + scale * 5);
    if (major) draw.fill(disc(offset(base, normal, width + 18), 8), 1);
  }
};
