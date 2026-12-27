import type { Run } from '../../../sdk.js';
import { anchor, field, perimeter } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  for (const { polygon, site, index } of field(ctx)) {
    const pivot = anchor(site);
    const edge = perimeter(polygon);
    const start = ctx.random() * 0.56;
    const fan = [pivot];
    for (let step = 1; step <= 16; step++) {
      fan.push(anchor(edge(start + 0.39 * (step / 16))));
    }
    draw.fill(fan, index);
    for (let ray = 0; ray < 6; ray++) {
      draw.line([pivot, anchor(edge(start + 0.4 + ray * 0.034))], index + 1, 2);
    }
  }
};
