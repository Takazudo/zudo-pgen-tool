import { distance } from '@takazudo/zudo-pgen-paper';
import type { Point, Run } from '../../../sdk.js';
import { circle, offset, paper } from '../../../shared/growth/geometry.js';

export const run: Run = ({ gesture: [root, target], params, clear, random }, draw) => {
  const spread = Number(params.angle) * Math.PI / 180;
  const heading = Math.atan2(target[1] - root[1], target[0] - root[0]);
  const trunk = Math.min(228, Math.max(50, distance(paper(root), paper(target)) * 0.56));

  function fork(start: Point, direction: number, length: number, depth: number) {
    for (const bend of [0, 0.45, -0.45, 0.96, -0.96]) {
      const angle = direction + bend;
      const tip = offset(start, angle, length);
      if (!clear(start, tip, 1 + depth * 0.8)) continue;
      draw.line([start, tip], depth < 3 ? 1 : 0, depth * 1.47 + 0.4);

      if (depth > 1) {
        // Finish the left subtree before drawing random values for the right.
        for (const side of [-1, 1]) {
          const childAngle = angle + side * spread * (0.6 + random() * 0.67);
          fork(tip, childAngle, length * (0.64 + 0.21 * random()), depth - 1);
        }
      } else if (params.buds) {
        const fruit = circle(tip, 3.4 + random() * 5, 13);
        draw.fill(fruit, random() > 0.45 ? 2 : 3);
      }
      return;
    }
  }

  fork(root, heading, trunk, Number(params.depth));
};
