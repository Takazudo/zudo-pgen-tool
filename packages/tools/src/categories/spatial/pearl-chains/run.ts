import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { circle } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  const nodes = scatter(ctx, 76);
  for (const { a, b, from } of neighbors(nodes, 211, 2)) {
    for (let i = 0; i < 9; i++) {
      const radius = 2 + 4 * Math.abs(Math.cos(i * Math.PI / 8));
      draw.fill(circle(mixPoint(a, b, 0.14 + i * 0.09), radius), from);
    }
  }
  for (const node of nodes) draw.loop(circle(node, 12, 36), 1, 3);
};
