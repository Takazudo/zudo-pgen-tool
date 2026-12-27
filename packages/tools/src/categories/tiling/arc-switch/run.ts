import { point } from '@takazudo/zudo-pgen-paper';
import { ToolError } from '../../../../../sdk/src/index.js';
import type { Run } from '../../../sdk.js';
import { arc, grid } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ w, h, params, random }, draw) => {
  const columns = Number(params.n);
  const side = w / columns;
  const rows = Math.floor(h / side) + 1;
  // The original work budget applies before clipping. Each cell costs 26 units
  // of setup plus 64 for each of six arcs, even under a full-frame exclusion.
  const work = 2 + rows * (6 + Math.floor(columns) * (26 + 6 * 64));
  if (work > 2_800_000) throw new ToolError('LIMIT', 'Arc Switch grid exceeds computation limit');

  grid(columns, rows, (x, y) => {
    const diagonal = Math.floor(random() * 2);
    for (const opposite of [0, 1]) {
      const corner = diagonal + 2 * opposite;
      const right = corner === 1 || corner === 2;
      const center = point(x * side + (right ? side : 0), y * side + opposite * side);
      const start = corner * Math.PI / 2;
      const end = (corner + 1) * Math.PI / 2;
      for (const ratio of [0.4, 0.5, 0.6]) {
        draw.line(arc(center, side * ratio, start, end), diagonal + opposite, side * 0.054);
      }
    }
  });
};
