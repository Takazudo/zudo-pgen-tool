import { ToolError } from '../../../../../sdk/src/index.js';
import type { Point, Run } from '../../../sdk.js';
import { bearing, polygon, radial, sample, separation } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ w, h, gesture: [focus], params }, draw) => {
  const columns = Number(params.n);
  const wavelength = Number(params.f);
  const side = w / columns;
  const rows = Math.floor(h / side);
  // The original grid has independent axis and cell budgets, even when all tiles are excluded.
  if (rows > 300 || columns * rows > 4000) throw new ToolError('LIMIT', 'Pulse Tiles grid limit');

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const center: Point = [(col + 0.5) * side, (row + 0.5) * side];
      const phase = separation(focus, center) / wavelength;
      const start = bearing(focus, center) + phase;
      const end = start + Math.PI * (1 + 0.65 * Math.cos(phase));
      const arc = sample(21, t => radial(center, start + (end - start) * t, side * 0.36));
      draw.line(arc, Math.floor(phase / 2), side * 0.16);
      draw.fill(polygon(center, side * 0.072, 18), 1);
    }
  }
};
