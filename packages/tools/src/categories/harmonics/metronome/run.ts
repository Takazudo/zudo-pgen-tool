import type { Run } from '../../../sdk.js';
import { sample, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ params }, draw) => {
  const frequency = Number(params.freq) / 100;
  const cycles = Number(params.n);
  for (let cycle = 0; cycle < cycles; cycle++) {
    const trace = sample(240, t => {
      const angle = cycle * turn + t * turn;
      const amplitude = Math.exp(-0.027 * (cycle + t));
      const x = 388 * Math.sin(frequency * angle) + 153 * Math.cos(2 * angle);
      const y = 252 * Math.sin(4 * angle) + 112 * Math.sin(1.03 * angle);
      return [600 + amplitude * x, 400 + amplitude * y];
    });
    draw.line(trace, Math.floor(cycle / 9), 2.5);
  }
};
