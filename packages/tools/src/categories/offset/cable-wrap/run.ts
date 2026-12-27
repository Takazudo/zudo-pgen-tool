import type { Run } from '../../../sdk.js';
import { measure, pair, stroke } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const bands = Number(ctx.params.n);
  const radius = Number(ctx.params.r);
  const guide = stroke(ctx);
  const rails = [guide.offset(radius), guide.offset(-radius)];
  for (const rail of rails) draw.line(rail.map(pair), 0, 4);
  draw.line(guide.points.map(pair), 2, 2);

  const [near, far] = rails.map(line => measure(line).at);
  const width = 0.65 / bands;
  for (let i = 0; i < bands; i++) {
    const start = i / bands;
    const shifted = start + 0.025;
    draw.fill([near(start), far(shifted), far(shifted + width), near(start + width)].map(pair),
      Math.floor(i / 5));
  }
};
