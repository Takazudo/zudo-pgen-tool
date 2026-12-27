import type { Run } from '../../../sdk.js';
import { radial, sample, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ gesture: [center], params }, draw) => {
  const revolutions = Number(params.n);
  const waves = Number(params.k);
  for (let index = 0; index < revolutions; index++) {
    const groove = sample(480, t => {
      const position = index + t;
      const base = 34 + 293 * position / revolutions;
      const ripple = 18 * Math.sin(t * turn * waves + 0.19 * position) * Math.sin(4 * Math.PI * t);
      return radial(center, position * turn, base + ripple);
    });
    draw.line(groove, Math.floor(index / 7), 2.7);
  }
};
