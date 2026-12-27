import { add, mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { grid, pair, radial } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ w, h, params, random }, draw) => {
  const side = Number(params.r);
  const columns = Math.floor(w / side / 1.73) + 1;
  grid(columns, Math.floor(h / side / 1.5) + 1, (x, y) => {
    const origin = point((x + (y % 2) / 2) * side * 1.732, y * side * 1.5);
    for (let face = 0; face < 3; face++) {
      const angle = 2 * Math.PI * face / 3;
      const rhombus = [origin, ...[Math.PI / 6, Math.PI / 2, 5 * Math.PI / 6]
        .map(offset => radial(origin, angle + offset, side))];
      const center = rhombus.reduce((sum, vertex) => add(sum, vertex, 0.25), point(0, 0));
      const solid = random() < 0.8;
      const inset = rhombus.map(vertex => pair(mixPoint(center, vertex, solid ? 0.95 : 0.79)));
      if (solid) draw.fill(inset, face);
      else draw.loop(inset, face, 2);
    }
  });
};
