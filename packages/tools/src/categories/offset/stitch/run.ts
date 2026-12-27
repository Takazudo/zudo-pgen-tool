import { add, mixPoint, subtract } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { fromPair, measure, pair, sources, trace } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const paths = sources(ctx, 24).map(measure);
  const [start, end] = ctx.gesture.map(fromPair);
  const sag = subtract(end, start);
  const count = Number(ctx.params.threads);
  const single = paths.length === 1;
  const shift = Number(ctx.params.phase) / (single ? 200 : 100);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const first = paths[i % paths.length].at(single ? t / 2 : t);
    // With one path, fold it in half and stitch across the fold.
    const target = single
      ? (ctx.params.reverse ? 0.5 + t / 2 : 1 - t / 2)
      : (ctx.params.reverse ? 1 - t : t);
    const last = paths[(i + 1) % paths.length].at((target + shift) % 1);
    const thread = trace(50, u => add(mixPoint(first, last, u), sag,
      Math.sin(u * Math.PI) * (0.28 + 0.48 * t)));
    draw.line(thread.map(pair), Math.floor(t * 5), i % 11 ? 1.65 : 3.8);
  }
};
