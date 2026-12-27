import { localToCanvas, multiply, rotate, translate } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { offset, tuple } from '../../../shared/growth/geometry.js';

export const run: Run = ({ gesture: [center], params }, draw) => {
  const seeds = Number(params.n);
  const pitch = Number(params.pitch);
  const scale = 270 / Math.sqrt(seeds);
  for (let seed = 0; seed < seeds; seed++) {
    const angle = pitch * Math.PI * seed / 1800;
    const fraction = Math.sqrt((seed + 1) / seeds);
    const [x, y] = offset(center, angle, fraction * 348);
    const size = scale * (0.65 + fraction * 0.43);
    const dx = size * 1.78 / 2;
    const dy = size * 1.42 / 2;
    const matrix = multiply(translate(x, y), rotate(angle + Math.PI / 4));
    const corners = [[-dx, -dy], [dx, -dy], [dx, dy], [-dx, dy]];
    draw.fill(corners.map(([x, y]) => tuple(localToCanvas({ x, y }, matrix))), Math.floor(fraction * 7));
  }
};
