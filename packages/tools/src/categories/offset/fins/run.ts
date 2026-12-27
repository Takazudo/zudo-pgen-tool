import { add, mixPoint, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { measure, pair, stroke } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = Number(ctx.params.n);
  const guide = stroke(ctx);
  const edge = guide.rail(162);
  const base = measure(guide.points);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const left = base.at(t);
    const right = base.at(t + 1 / count);
    const apex = mixPoint(left, edge(t), 0.77 + 0.37 * Math.sin(t * 29));
    draw.fill([left, right, apex].map(pair), Math.floor(i / 7));
    const spine = polar(base.heading(t) + Math.PI / 2, -(25 + ctx.random() * 79));
    draw.line([pair(right), pair(add(right, spine))], i, 2);
  }
};
