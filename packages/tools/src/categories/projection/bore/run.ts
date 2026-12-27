import { mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { radians, rectangle, turn } from '../../../shared/projection/geometry.js';

export const run: Run = ({ w, h, gesture, params }, draw) => {
  const count = params.n as number;
  const target = point(...gesture[0]);
  const center = point(w / 2, h / 2);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const scale = 1 / (0.76 + 8 * t);
    const { x, y } = mixPoint(center, target, t);
    const ring = rectangle(
      [x + 118 * Math.sin(t * turn * 1.5), y + 61 * Math.cos(t * turn)],
      1010 * scale, 714 * scale, radians(t * (params.twist as number)),
    );
    draw.loop(ring, Math.floor(i / 6), 2 + 3 * scale);
  }
};
