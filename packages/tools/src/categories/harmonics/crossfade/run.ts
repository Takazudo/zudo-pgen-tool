import type { Run } from '../../../sdk.js';
import { sample, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ params }, draw) => {
  const count = Number(params.n);
  const cycles = Number(params.a);
  for (let row = 0; row < count; row++) {
    const blend = row / (count - 1);
    const baseline = 136 + 531 * blend;
    const wave = sample(240, t => {
      const upper = (1 - blend) * 89 * Math.sin(turn * t * cycles);
      const lower = blend * 114 * Math.cos(turn * 3 * t);
      const drift = 96 * Math.sin(blend * turn + t * turn);
      return [30 + 1140 * t, baseline + upper + lower + drift];
    });
    draw.line(wave, Math.floor(4 * blend), 2.8);
  }
};
