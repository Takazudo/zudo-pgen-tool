import { add, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { contours, measure, tuple } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const paths = contours(ctx);
  // Share the original 279 intervals among at most eight evenly selected contours.
  const count = Math.min(8, paths.length);
  const intervals = Math.floor(279 / count);
  const nib = polar(Number(ctx.params.k) * Math.PI / 180);
  const outer = Number(ctx.params.r) / 2;
  for (let i = 0; i < count; i++) {
    const index = paths.length <= 8 ? i : Math.round(i * (paths.length - 1) / 7);
    const path = measure(paths[index]);
    let start = path.at(0);
    for (let step = 1; step <= intervals; step++) {
      const end = path.at(step / intervals);
      for (const side of [-1, 1]) {
        draw.fill([
          add(start, nib, side * 4), add(start, nib, side * outer),
          add(end, nib, side * outer), add(end, nib, side * 4),
        ].map(tuple), side);
      }
      start = end;
    }
  }
};
