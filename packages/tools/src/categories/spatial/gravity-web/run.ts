import { distance, mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { sample } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  const focus = point(...ctx.gesture[0]);
  const pull = Number(ctx.params.pull) / 100;
  for (const { a, b } of neighbors(scatter(ctx, 33), 182, 5)) {
    const radius = distance(focus, mixPoint(a, b, 0.5));
    const strength = pull * Math.exp(-radius / 450);
    const thread = sample(17, t => mixPoint(mixPoint(a, b, t), focus, strength * Math.sin(t * Math.PI)));
    draw.line(thread, Math.floor(9 * strength), 1.9);
  }
};
