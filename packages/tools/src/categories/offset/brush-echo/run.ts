import type { Run } from '../../../sdk.js';
import { pair, stroke, trace } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const rows = Number(ctx.params.rows);
  const guide = stroke(ctx);
  for (let row = 0; row < rows; row++) {
    const at = guide.rail((row - rows / 2) * 9);
    for (let mark = 0; mark < 14; mark++) {
      const start = ctx.random() * 0.95;
      const span = 0.008 + ctx.random() * (0.094 - 0.008);
      const points = trace(10, t => at(start + span * t));
      draw.line(points.map(pair), Math.floor(row / 6), 1 + ctx.random() * 5);
    }
  }
};
