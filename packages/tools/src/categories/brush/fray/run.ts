import { add, distance, subtract } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { contours, measure, offset, samples, vector } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const [start, end] = ctx.gesture.map(vector);
  const drag = subtract(end, start);
  const count = Number(ctx.params.count);
  const radius = Number(ctx.params.radius);
  const curl = Number(ctx.params.curl);
  const edges = contours(ctx).slice(0, count).map(measure);

  for (let i = 0; i < count; i++) {
    const edge = edges[i % edges.length];
    const t = ctx.random();
    const root = edge.at(t);
    const relative = distance(start, root) / radius;
    const pull = Math.exp(-1.8 * relative ** 2) * (0.3 + ctx.random());
    if (pull < 0.02) continue;

    const jitter = 6 * ctx.random();
    const direction = edge.heading(t);
    const fiber = samples(30, u => {
      const length = pull * u;
      const drift = length * curl * (0.6 + Math.sin(8 * u + jitter));
      return offset(add(root, drag, length), direction + 3 * u + jitter * 0.28, drift);
    });
    draw.line(fiber, Math.floor(t * 5), 1 + ctx.random() * 1.3);
  }
};
