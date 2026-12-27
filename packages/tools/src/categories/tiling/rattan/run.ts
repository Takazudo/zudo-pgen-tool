import { point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { corners, grid, pair, radial } from '../../../shared/tiling/geometry.js';

export const run: Run = ({ w, h, params }, draw) => {
  const pitch = Number(params.s);
  grid(Math.floor(w / pitch), Math.floor(h / pitch), (x, y) => {
    const center = point((x + 0.53) * pitch, (y + 0.61) * pitch);
    const parity = (x + y) % 2;
    const angle = parity * Math.PI / 2;
    for (let strip = -2; strip <= 2; strip++) {
      const at = radial(center, angle + Math.PI / 2, strip * pitch * 0.135);
      const band = corners(at, pitch * 0.94, pitch * 0.094, angle);
      draw.fill(band.map(pair), strip === 0 ? 2 : parity);
    }
  });
};
