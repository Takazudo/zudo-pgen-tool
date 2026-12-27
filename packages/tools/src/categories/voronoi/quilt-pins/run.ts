import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { anchor, field, mean, nested, ring } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  for (const { polygon } of field(ctx)) {
    const center = mean(polygon);
    const corners = polygon.map((p, i) => mixPoint(p, polygon[(i + 1) % polygon.length], 0.5));
    draw.loop(nested(corners, center, 0.94), Math.floor(center.x / 160), 4);
    for (const corner of corners) {
      const pin = mixPoint(corner, center, 0.15);
      draw.line([anchor(center), anchor(pin)], 1, 1.8);
      draw.fill(ring(pin, 3.6), 0);
    }
  }
};
