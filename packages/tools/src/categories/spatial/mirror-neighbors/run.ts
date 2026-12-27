import { localToCanvas, multiply, scale, translate } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { pair } from '../../../shared/spatial/geometry.js';
import { neighbors } from '../../../shared/spatial/neighbors.js';

export const run: Run = ({ w, h, params, random }, draw) => {
  // The original quadrant has fixed dimensions even on a different frame.
  const sites = Array.from({ length: Number(params.n) }, () => ({
    x: 20 + random() * 530,
    y: 20 + random() * 340,
  }));
  const center = translate(w / 2, h / 2);
  const quadrants = [-1, 1].flatMap(x => [-1, 1].map(y => multiply(center, scale(x, y))));
  for (const { a, b, length } of neighbors(sites, 135, 2)) {
    for (const quadrant of quadrants) {
      const start = localToCanvas(a, quadrant);
      draw.line([pair(start), pair(localToCanvas(b, quadrant))], Math.floor(length / 42), 4);
      if (a.x < 65) draw.line([pair(start), [w - start.x, start.y]], 1, 1.5);
    }
  }
};
