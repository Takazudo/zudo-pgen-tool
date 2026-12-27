import type { Run } from '../../../sdk.js';
import { circle, offset, turn } from '../../../shared/growth/geometry.js';

export const run: Run = ({ gesture: [center], params, random }, draw) => {
  const seeds = Number(params.n);
  for (let seed = 0; seed < seeds; seed++) {
    const direction = turn * seed / seeds;
    const tip = offset(center, direction, 162 + random() * 134);
    draw.line([offset(center, direction, 50), tip], 0, 2.3);
    draw.fill(circle(tip, 5), 1);
    for (let ray = -4; ray <= 4; ray++) {
      const end = offset(tip, direction + ray * 0.176, 78 - Math.abs(ray) * 7);
      draw.line([tip, end], 1 + seed % 3, 2.5);
    }
  }
  draw.loop(circle(center, 37, 48), 2, 9);
};
