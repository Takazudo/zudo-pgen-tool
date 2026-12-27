import type { Run } from '../../../sdk.js';
import { offset, turn } from '../../../shared/growth/geometry.js';

export const run: Run = ({ gesture: [center], params }, draw) => {
  const nodes = Number(params.n);
  for (let arm = 0; arm < 6; arm++) {
    const axis = turn * arm / 6;
    draw.line([center, offset(center, axis, 358)], 0, 10);
    for (let node = 0; node < nodes; node++) {
      const junction = offset(center, axis, 65 + 260 * node / nodes);
      const length = 133 - 108 * node / nodes;
      for (const angle of [axis - Math.PI / 3, axis + Math.PI / 3]) {
        draw.line([junction, offset(junction, angle, length)], node, 6);
        for (let step = 1; step <= 4; step++) {
          const twig = offset(junction, angle, length * step / 5);
          draw.line([twig, offset(twig, axis, length * (5 - step) / 7)], node + 1, 3);
        }
      }
    }
  }
};
