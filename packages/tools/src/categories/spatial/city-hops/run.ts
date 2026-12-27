import type { Run } from '../../../sdk.js';
import { pair, rectangle } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  for (const { a, b, length } of neighbors(scatter(ctx, 57), 181, 3)) {
    const corner = { x: a.x, y: b.y };
    draw.line([pair(a), pair(corner), pair(b)], Math.floor(a.x / 165), 3.6);
    if (length > 110) draw.fill(rectangle(corner, 13, 13), 2);
  }
};
