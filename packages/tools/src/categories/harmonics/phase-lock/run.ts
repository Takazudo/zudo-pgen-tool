import type { Run } from '../../../sdk.js';
import { sample, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ params }, draw) => {
  const horizontal = Number(params.a) * turn;
  const vertical = Number(params.b) * turn;
  for (let layer = 0; layer < 23; layer++) {
    const trace = sample(640, t => [
      602 + 509 * Math.sin(horizontal * t + 0.03 * layer),
      400 + 326 * Math.sin(vertical * t + 0.029 * layer),
    ]);
    draw.line(trace, Math.floor(layer / 7), 2.25);
  }
};
