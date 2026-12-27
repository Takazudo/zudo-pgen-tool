import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { anchor, field, mean } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  const bend = Number(ctx.params.bow);
  for (const { polygon } of field(ctx)) {
    const center = mean(polygon);
    polygon.forEach((start, edge) => {
      const end = polygon[(edge + 1) % polygon.length];
      const arc = Array.from({ length: 25 }, (_, sample) => {
        const t = sample / 24;
        const depth = Math.sin(Math.PI * t) * bend / 100;
        return anchor(mixPoint(mixPoint(start, end, t), center, depth));
      });
      draw.line(arc, edge, 3);
      draw.line([anchor(start), anchor(end)], 0, 1.3);
    });
  }
};
