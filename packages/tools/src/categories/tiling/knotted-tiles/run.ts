import { add, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { grid, pair } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ params }, draw) => {
  const columns = Number(params.n);
  const pitch = 1120 / columns;
  grid(columns, Math.floor(726 / pitch), (x, y) => {
    const center = point(40 + pitch * (x + 0.5), 36 + pitch * (y + 0.5));
    const horizontal = 2 + y % 3;
    const vertical = 3 + x % 4;
    // Sample both ends of the period as an open stroke.
    const knot = Array.from({ length: 201 }, (_, step) => {
      const phase = step / 200 * (2 * Math.PI);
      const dx = pitch * 0.423 * Math.sin(phase * horizontal);
      const dy = pitch * 0.41 * Math.sin(phase * vertical + 0.32 * x + 0.21 * y);
      return pair(add(center, point(dx, dy)));
    });
    draw.line(knot, x + y, 3.8);
  });
};
