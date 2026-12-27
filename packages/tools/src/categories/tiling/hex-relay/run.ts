import { point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { grid, pair, radial } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ w, h, params, random }, draw) => {
  const radius = Number(params.r);
  // Row count and spacing use slightly different approximations of sqrt(3).
  const rows = Math.floor(h / radius / 1.73) + 2;
  grid(Math.floor(w / radius / 1.5) + 1, rows, (x, y) => {
    const center = point(x * radius * 1.5, (y + (x % 2) / 2) * radius * 1.732);
    const border = Array.from({ length: 6 }, (_, i) =>
      pair(radial(center, i * (2 * Math.PI) / 6, radius * 0.94)));
    draw.loop(border, 0, 2);

    const axis = Math.floor(random() * 3) * Math.PI / 3 + Math.PI / 6;
    const entry = pair(radial(center, axis, radius * 0.81));
    const exit = pair(radial(center, axis + Math.PI, radius * 0.81));
    for (const offset of [-0.41, 0, 0.41]) {
      const turn = radial(center, axis + Math.PI / 2, radius * offset);
      draw.line([entry, pair(turn), exit], x + y, 4);
    }
  });
};
