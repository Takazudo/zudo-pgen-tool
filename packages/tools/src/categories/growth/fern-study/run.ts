import type { Run } from '../../../sdk.js';
import { guide, interpolate, offset, trace } from '../../../shared/growth/geometry.js';

export const run: Run = ({ gesture: [base, tip], params }, draw) => {
  const pairs = Number(params.n);
  const normal = Math.atan2(tip[1] - base[1], tip[0] - base[0]) - Math.PI / 2;
  const stem = trace(90, t => offset(
    interpolate(base, tip, t * 1.8 - 0.4), normal, 150 * Math.sin(t * Math.PI),
  ));
  draw.line(stem, 1, 8);
  const axis = guide(stem);

  for (let pair = 0; pair < pairs; pair++) {
    const t = (pair + 0.6) / pairs;
    const start = axis.at(t);
    const tangent = axis.angle(t);
    const length = 245 * Math.sin(t * Math.PI) ** 0.6;
    const ink = pair % 3;
    for (const side of [-1, 1]) {
      const direction = tangent + side * (0.7 + 0.68 * (1 - t));
      const end = offset(start, direction, length);
      const blade = trace(16, u => offset(
        interpolate(start, end, u), direction + side * Math.PI / 2, 37 * Math.sin(u * Math.PI),
      ));
      draw.line(blade, ink, 4);
      for (let node = 3; node <= 11; node++) {
        const vein = offset(blade[node], direction + side * 0.9, 25 - node);
        draw.line([blade[node], vein], ink, 4);
      }
    }
  }
};
