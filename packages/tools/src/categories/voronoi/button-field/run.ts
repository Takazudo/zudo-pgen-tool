import { add, distance, polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { field, mean, perimeter, ring } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  for (const { index, polygon } of field(ctx)) {
    const center = mean([...polygon, polygon[0]]);
    const edge = perimeter(polygon);
    // The sampled clearance is part of the design, even near a sharp corner.
    let radius = 180;
    for (let sample = 0; sample < 32; ++sample) {
      radius = Math.min(radius, 0.88 * distance(center, edge(sample / 32)));
    }
    if (radius > 0) {
      draw.fill(ring(center, radius), index);
      const inner = add(center, polar(index, radius * 0.28));
      draw.fill(ring(inner, radius * 0.58), index + 1);
    }
    draw.loop(ring(center, radius + 5, 36), index, 2);
  }
};
