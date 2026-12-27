import type { Run } from '../../../sdk.js';
import { bearing, radial, sample, separation, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ gesture: [center, edge], params }, draw) => {
  const radius = separation(center, edge);
  const start = bearing(center, edge);
  const lobes = Number(params.lobes);
  const bands = Number(params.bands);
  const ratio = params.style === '内転' ? 1 - lobes : 1 + lobes;

  for (let band = 0; band < bands; band++) {
    const offset = band / bands;
    const major = radius * (0.53 + 0.2 * offset);
    const minor = radius * (0.44 - 0.19 * offset);
    const rosette = sample(55 * lobes, t => {
      const angle = t * turn;
      const hub = radial(center, start + angle, major);
      return radial(hub, start + ratio * angle + 1.9 * offset, minor);
    });
    draw.line(rosette, Math.floor(offset * 3), 1.8);
  }
};
