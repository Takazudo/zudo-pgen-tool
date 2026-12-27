import { add, point, rotate, transformVector } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { samples, stroke } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const path = stroke(ctx);
  const count = Number(ctx.params.n);
  const links = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return { center: path.at(t), rotation: rotate(path.heading(t)), radius: i % 2 ? 37 : 22 };
  });

  // Paint all near halves together so intersections follow the chain's weave.
  for (const half of [0, 1]) {
    links.forEach(({ center, rotation, radius }, i) => {
      const arc = samples(45, u => {
        const angle = Math.PI * u + half * Math.PI;
        const local = point(53 * Math.cos(angle), radius * Math.sin(angle));
        return add(center, transformVector(local, rotation));
      });
      draw.line(arc, i + half, half ? 5 : 8);
    });
  }
};
