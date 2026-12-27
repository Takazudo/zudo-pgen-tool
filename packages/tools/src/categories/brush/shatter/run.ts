import { add, distance, subtract } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { contours, measure, offset, tuple, vector } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = Number(ctx.params.count);
  const spread = Number(ctx.params.spread);
  const edges = contours(ctx).slice(0, count).map(measure);
  const [origin, target] = ctx.gesture.map(vector);
  const drag = subtract(target, origin);
  const direction = Math.atan2(drag.y, drag.x);

  for (let i = 0; i < count; i++) {
    const t = ctx.random();
    const anchor = edges[i % edges.length].at(t);
    const travel = ctx.random() ** 1.6 * Math.exp(-distance(anchor, origin) / 620);
    const angle = direction + ctx.random() * travel * 4;
    const lateral = travel * (ctx.random() - 0.5) * spread * 4;
    const center = offset(add(anchor, drag, travel * 1.9), angle + 1.57, lateral);
    const size = (0.2 + ctx.random()) * Number(ctx.params.size);
    const corner = (turn: number, factor: number) => tuple(offset(center, angle + turn, size * factor));
    draw.fill([corner(0, 1 + travel), corner(2.4, 0.63), corner(-2.7, 0.44)],
      Math.floor(5 * travel + 2 * t));
  }
};
