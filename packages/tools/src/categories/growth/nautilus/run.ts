import type { Run } from '../../../sdk.js';
import { offset, trace, turn } from '../../../shared/growth/geometry.js';

export const run: Run = ({ gesture: [center], params }, draw) => {
  const rate = Number(params.growth) / 100;
  const chambers = Number(params.n);
  const revolutions = 5;
  const innerScale = Math.exp(-turn * rate);
  const shell = trace(860, t => offset(
    center, turn * revolutions * t, 355 * Math.exp((t - 1) * turn * revolutions * rate),
  ));
  draw.line(shell, 0, 6);

  // Work inward from the opening, connecting the current turn to the previous one.
  for (let wall = 0; wall < revolutions * chambers; wall++) {
    const bearing = -turn * wall / chambers;
    const outer = 355 * Math.exp(bearing * rate);
    const inner = outer * innerScale;
    const septum = trace(32, t => offset(
      center, bearing + 0.3 * Math.sin(Math.PI * t), inner + (outer - inner) * t,
    ));
    draw.line(septum, 1 + Math.floor(wall / chambers), 1.5 + outer / 130);
  }
};
