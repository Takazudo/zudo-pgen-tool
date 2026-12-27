import { point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { arc, grid } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ w, h, params }, draw) => {
  const radius = Number(params.r);
  const columns = Math.floor(w / radius / 2) + 2;
  grid(columns, Math.floor(h / radius) + 1, (x, y) => {
    const center = point((2 * x + y % 2) * radius, (y + 1) * radius);
    for (let ring = 0; ring < 7; ring++) {
      const size = radius * (0.13 + ring * 0.137);
      draw.line(arc(center, size, Math.PI, 2 * Math.PI, 34), y + ring, 4.4);
    }
  });
};
