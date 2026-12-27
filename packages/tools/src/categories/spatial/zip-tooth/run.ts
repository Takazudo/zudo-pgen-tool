import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { bearing, offset, rectangle } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  for (const { a, b, length } of neighbors(scatter(ctx, 94), 235, 2)) {
    const angle = bearing(a, b);
    for (let i = 0; i < 11; i++) {
      const height = 7 + 12 * Math.sin(Math.PI * i / 11);
      const side = i % 2;
      const center = offset(mixPoint(a, b, i / 11), angle + Math.PI / 2, (side ? -0.5 : 0.5) * height);
      draw.fill(rectangle(center, length / 16, height, angle), side);
    }
  }
};
