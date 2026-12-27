import type { Run } from '../../../sdk.js';
import { anchor, field, perimeter } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  const teeth = Number(ctx.params.teeth);
  for (const { polygon, index } of field(ctx)) {
    const edge = perimeter(polygon);
    const origin = ctx.random() * 0.45;
    for (let tooth = 0; tooth < teeth; tooth++) {
      const offset = (tooth + 0.5) / (2 * teeth);
      const left = edge(origin + offset);
      const right = edge((1 + origin - offset) % 1);
      draw.line([anchor(left), anchor(right)], index, 4);
    }
  }
};
