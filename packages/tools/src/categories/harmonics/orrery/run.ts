import type { Run } from '../../../sdk.js';
import { placement, radial, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ gesture: [center], params }, draw) => {
  const traces = Number(params.n);
  const spin = Number(params.k);
  for (let step = 0; step < traces; step++) {
    const angle = turn * step / traces;
    const corner = placement(radial(center, angle, 224), angle * spin);
    const rectangle = [corner(-105, -58), corner(105, -58), corner(105, 58), corner(-105, 58)];
    draw.loop(rectangle, Math.floor(step * 8 / traces), 2.4);
  }
};
