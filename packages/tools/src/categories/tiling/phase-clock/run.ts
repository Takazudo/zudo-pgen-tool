import { distance, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { arc, grid, pair, radial } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ h, params, gesture }, draw) => {
  const columns = Number(params.n);
  const radius = 550 / columns;
  const focus = point(...gesture[0]);
  grid(columns, Math.floor(h / radius / 2) - 1, (x, y) => {
    const center = point(50 + radius * (2 * x + 1), 50 + radius * (2 * y + 1));
    const phase = distance(center, focus) / 81;
    const ink = Math.floor(phase);
    draw.line(arc(center, radius * 0.73, phase, phase + Math.PI * 1.53), ink, radius * 0.37);
    draw.line([pair(center), pair(radial(center, phase, radius * 0.74))], ink + 2, 3);
  });
};
