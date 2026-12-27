import { mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { flow, stream } from '../../../shared/fluid/field.js';
import { pair, parallel } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const velocity = flow(ctx, [0, -1.65], 15, [
    [ctx.gesture[0], 0.32, 197], [[902, 441], -0.2, 221],
  ]);
  const leaves = Number(ctx.params.n);
  for (let i = 0; i < leaves; i++) {
    const root = point(26 + 1148 * (i + 0.5) / leaves, 790);
    const stem = stream(velocity, root, 72, 5 + ctx.random() * (9.8 - 5));
    const edge = parallel(stem, 5 + ctx.random() * 13);
    // The last sample sets the tip normal. Return from sample 71 at zero width.
    const blade = stem.slice(0, 72);
    for (let j = 71; j >= 0; j--) blade.push(mixPoint(stem[j], edge[j], (71 - j) / 72));
    draw.fill(blade.map(pair), i);
  }
};
