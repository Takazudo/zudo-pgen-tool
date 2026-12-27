import type { Point, Run } from '../../../sdk.js';
import { circle, interpolate, offset, trace, turn } from '../../../shared/growth/geometry.js';

export const run: Run = ({ w, h, params, random }, draw) => {
  const flowers = Number(params.n);
  for (let flower = 0; flower < flowers; flower++) {
    const x = (flower + 0.5) * w / flowers;
    const center: Point = [x + (-32 + random() * 64), 80 + random() * 460];
    const bend = -90 + random() * 180;
    const stem = trace(60, t => {
      const [sx, sy] = interpolate(center, [x, h], t);
      return [sx + bend * Math.sin(Math.PI * t), sy];
    });
    draw.line(stem, 1, 5);

    const petals = Math.floor(5 + random() * 8);
    const radius = 40 + random() * 38;
    const ink = Math.floor(random() * 4);
    for (let petal = 0; petal < petals; petal++) {
      const angle = turn * petal / petals;
      draw.fill([
        center, offset(center, angle - 0.24, 0.6 * radius),
        offset(center, angle, radius), offset(center, angle + 0.24, 0.6 * radius),
      ], ink);
    }
    draw.fill(circle(center, radius * 0.3), ink + 1);
    draw.fill(circle(center, radius * 0.13), ink + 2);
  }
};
