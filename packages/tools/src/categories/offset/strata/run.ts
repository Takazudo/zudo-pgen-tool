import type { Run } from '../../../sdk.js';
import { pair, stroke } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const layers = Number(ctx.params.n);
  const spacing = Number(ctx.params.step);
  const guide = stroke(ctx);
  for (let i = 0; i < layers; i++) {
    const level = i - layers / 2;
    const distance = level * spacing * (1 + Math.abs(level) / layers);
    draw.line(guide.offset(distance).map(pair), Math.floor(i / 5), i % 6 ? 2.1 : 7);
  }
};
