import { add, point, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { anchor, mean, nested, regions } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  // The original layout has three rows, in row-major random order.
  const columns = Number(ctx.params.n);
  const sites = Array.from({ length: columns * 3 }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const wave = Math.sin(column * 0.45 + row) * 75;
    const jitter = -18 + ctx.random() * 36;
    return point((column + 0.5) * ctx.w / columns, (row + 0.5) * ctx.h / 3 + wave + jitter);
  });
  for (const { polygon, index } of regions(ctx, sites)) {
    const center = mean(polygon);
    const band = Math.floor(index / columns);
    draw.fill(nested(polygon, center, 0.8), band + index % 2);
    const end = add(center, polar(Math.PI / 2, 25 + 12 * Math.sin(index)));
    draw.line([anchor(center), anchor(end)], index + 2, 5);
  }
};
