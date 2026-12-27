import { add, point, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { flow, stream } from '../../../shared/fluid/field.js';
import { pair, parallel } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const center = point(...ctx.gesture[0]);
  const velocity = flow(ctx, [0.1, 0.1], 19, [[ctx.gesture[0], 0.92, 324]]);
  const blades = Number(ctx.params.n);
  for (let i = 0; i < blades; i++) {
    const root = add(center, polar(2 * Math.PI * i / blades, 120 + ctx.random() * 205));
    const blade = stream(velocity, root, 105, 4);
    for (let offset = 0; offset <= 20; offset += 4) {
      draw.line(parallel(blade, offset).map(pair), i, 2.6);
    }
  }
};
