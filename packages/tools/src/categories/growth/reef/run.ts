import type { Point, Run } from '../../../sdk.js';
import { circle, guide, offset, trace } from '../../../shared/growth/geometry.js';

export const run: Run = ({ w, params, random }, draw) => {
  const clusters = Number(params.n);
  for (let cluster = 0; cluster < clusters; cluster++) {
    const height = 242 + random() * 475;
    const x = (cluster + 0.5) * w / clusters;
    // The seabed is fixed in drawing units, even when the frame is resized.
    const spine = trace(98, t => [
      x + 64 * t * Math.sin(6 * t + cluster) + 11 * Math.sin(14 * t + cluster),
      785 - height * t,
    ]);
    draw.line(spine, cluster, 15);
    const axis = guide(spine);
    for (let branch = 0; branch < 16; branch++) {
      const t = 0.1 + random() * (0.93 - 0.1);
      const start = axis.at(t);
      const side = branch % 2 === 0 ? 1 : -1;
      const angle = axis.angle(t) + (0.47 + random() * (1.26 - 0.47)) * side;
      const elbow = offset(start, angle, 28 + random() * 70);
      const tip: Point = [elbow[0], elbow[1] - 29];
      draw.line([start, elbow, tip], cluster, 8);
      draw.fill(circle(tip, 5 + random() * 7), cluster + 1);
    }
  }
};
