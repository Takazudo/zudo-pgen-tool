import { point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { grid, pair, tileTransform } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ params, random }, draw) => {
  const columns = Number(params.n);
  const pitch = 1120 / columns;
  const edge = -0.45 * pitch;
  grid(columns, Math.floor(732 / pitch), (x, y) => {
    const center = point(40 + (x + 0.5) * pitch, 32 + (y + 0.5) * pitch);
    const at = tileTransform(center, Math.floor(random() * 4) * Math.PI / 2);
    for (let step = 0; step < 10; step++) {
      const bend = (step / 10 - 0.42) * pitch;
      draw.line([at(edge, bend), at(bend, bend), at(bend, edge)].map(pair), x + y, 5);
    }
  });
};
