import type { Point, Run } from '../../../sdk.js';
import { circle, offset } from '../../../shared/growth/geometry.js';

interface Shoot {
  origin: Point;
  angle: number;
}

export const run: Run = ({ params, random }, draw) => {
  const generations = Number(params.n);
  const split = Number(params.angle) * Math.PI / 180;
  let shoots: Shoot[] = [{ origin: [600, 740], angle: -Math.PI / 2 }];

  // Paint a complete generation before moving to its children.
  for (let level = 0; level < generations; level++) {
    const length = 179 * 0.765 ** level;
    const width = 16 * 0.74 ** level;
    const next: Shoot[] = [];
    for (const { origin, angle } of shoots) {
      const tip = offset(origin, angle, length);
      draw.line([origin, tip], level, width);
      if (level === generations - 1) {
        draw.fill(circle(tip, 8), 3);
      } else {
        for (const direction of [angle - split, angle + split]) {
          next.push({ origin: tip, angle: direction + (-0.12 + random() * 0.24) });
        }
      }
    }
    shoots = next;
  }
};
