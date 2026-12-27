import { point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { flow, stream } from '../../../shared/fluid/field.js';
import { pair } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const velocity = flow(ctx, [1.38, 0], 8, [
    [ctx.gesture[0], 0.71, 184], [[864, 373], -0.53, 297],
  ]);
  const bundles = Number(ctx.params.n);
  for (let band = 0; band < bundles; band++) {
    const top = (band + 0.2) * ctx.h / bundles;
    for (let line = 0; line < 12; line++) {
      const jet = point(32, top + 3 * line);
      draw.line(stream(velocity, jet, 219, 7).map(pair), band, line === 0 ? 6 : 1.6);
    }
  }
};
