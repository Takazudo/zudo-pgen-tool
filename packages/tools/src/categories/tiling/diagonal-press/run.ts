import { mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { corners, grid, pair } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ params, random }, draw) => {
  const columns = Number(params.n);
  const pitch = 1100 / columns;
  const side = pitch * 0.93;
  grid(columns, Math.floor(740 / pitch), (x, y) => {
    const center = point(50 + pitch * (x + 0.5), 34 + pitch * (y + 0.5));
    const angle = Math.floor(random() * 4) * Math.PI / 2;
    const [a, b, c, tip] = corners(center, side, side, angle);
    draw.fill([a, b, c].map(pair), x + y);
    // The line at the tip has zero length. Only the seven interior lines paint.
    for (let step = 1; step < 8; step++) {
      const t = step / 8;
      draw.line([pair(mixPoint(tip, a, t)), pair(mixPoint(tip, c, t))], x + y + 1, 2.8);
    }
  });
};
