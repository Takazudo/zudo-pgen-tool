import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { measure, pair, stroke, trace } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const spans = Number(ctx.params.n);
  const guide = stroke(ctx);
  const rails = [guide.offset(68), guide.offset(-68)];
  for (const rail of rails) draw.line(rail.map(pair), 0, 6);
  const [base, top] = rails.map(line => measure(line).at);
  for (let i = 0; i < spans; i++) {
    const start = i / spans;
    draw.line([pair(base(start)), pair(top(start))], 1, 5);
    for (let arch = 0; arch < 4; arch++) {
      const height = 0.9 - arch * 0.13;
      const curve = trace(27, u => {
        const t = start + u / spans;
        return mixPoint(base(t), top(t), height * Math.sin(u * Math.PI));
      });
      draw.line(curve.map(pair), arch, 2.7);
    }
  }
};
