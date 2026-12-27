import { point, subtract } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { corners, grid, pair } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ params, gesture }, draw) => {
  const focus = point(...gesture[0]);
  const columns = Number(params.n);
  const pitch = 1120 / columns;
  grid(columns, Math.floor(740 / pitch), (x, y) => {
    const waist = point(40 + (x + 0.5) * pitch, 35 + (y + 0.5) * pitch);
    const direction = subtract(focus, waist);
    const angle = Math.atan2(direction.y, direction.x);
    const [a, b, c, d] = corners(waist, pitch * 0.64, pitch * 0.78, angle);
    const ink = Math.floor(angle * 2);
    draw.fill([a, b, waist].map(pair), ink);
    draw.fill([c, d, waist].map(pair), ink + 1);
  });
};
