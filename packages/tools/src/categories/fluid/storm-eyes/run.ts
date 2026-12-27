import { add, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { flow, stream } from '../../../shared/fluid/field.js';
import { pair, sites } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const centers = sites(ctx, Number(ctx.params.n), 111);
  const velocity = flow(ctx, [0.15, 0.03], 7,
    centers.map((center, i) => [pair(center), i % 2 ? -0.82 : 0.92, 155]));
  for (const [i, center] of centers.entries()) {
    for (let strand = 0; strand < 12; strand++) {
      const start = add(center, polar(strand * 0.49, 21 + 7 * strand));
      draw.line(stream(velocity, start, 129, 5).map(pair), i + strand % 2, 2.4);
    }
  }
};
