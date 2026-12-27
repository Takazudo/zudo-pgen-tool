import type { Run } from '../../../sdk.js';
import { radial, sample, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ gesture: [center], params }, draw) => {
  const frequency = turn * Number(params.k);
  for (const direction of [-1, 1]) {
    for (let layer = 0; layer < 22; layer++) {
      const phase = direction * layer * 0.09;
      const base = 172 + 4 * layer;
      const amplitude = 98 - layer * 1.7;
      const rose = sample(540, t => {
        const radius = base + amplitude * Math.cos(frequency * t + phase);
        return radial(center, t * turn, radius);
      });
      const ink = (direction < 0 ? 0 : 2) + Math.floor(layer / 12);
      draw.line(rose, ink, 2.8);
    }
  }
};
