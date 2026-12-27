import { add, mixPoint, rotate, subtract, transformVector } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { fromPair, measure, pair, sources, trace } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const [start, end] = ctx.gesture.map(fromPair);
  const copies = Number(ctx.params.steps);
  const contours = sources(ctx, 22);
  const budget = Math.min(140, Math.floor(76000 / copies / contours.length));
  for (const contour of contours) {
    const path = contour.length > budget ? trace(budget, measure(contour).at) : contour;
    const local = path.map(p => subtract(p, start));
    // Paint the heavy, farthest copy first so the thin copies sit over it.
    for (let i = copies; i > 0; i--) {
      const t = i / copies;
      const origin = mixPoint(start, end, t);
      const rotation = rotate(Number(ctx.params.angle) * t * Math.PI / 180);
      const scale = ctx.params.taper ? 1 - 0.48 * t : 1;
      draw.line(local.map(p => pair(add(origin, transformVector(p, rotation), scale))),
        Math.floor(t * 3), i === copies ? 6 : 2.4);
    }
  }
};
