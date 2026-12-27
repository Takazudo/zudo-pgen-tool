import { add, mixPoint, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { pair, stroke, tau } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = Number(ctx.params.n);
  const guide = stroke(ctx);
  const roots = guide.rail(-112);
  const ends = guide.rail(112);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const root = roots(t);
    const tip = mixPoint(root, ends(t), 0.64 + 0.31 * Math.sin(t * 39));
    draw.line([pair(root), pair(tip)], Math.floor(t * 6), 3);
    const radius = 4 + ctx.random() * 5;
    draw.fill(Array.from({ length: 18 }, (_, j) => pair(add(tip, polar(j * tau / 18, radius)))), i);
  }
};
