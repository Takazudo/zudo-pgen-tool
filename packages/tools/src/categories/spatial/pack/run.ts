import { distance, type Point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { circle, offset, pair, tau } from '../../../shared/spatial/geometry.js';

export const run: Run = ({ w, h, params, clear, random }, draw) => {
  const packed: { center: Point; radius: number }[] = [];
  const limit = Number(params.count);
  const size = Number(params.size);
  for (let attempt = 0; attempt < 3600 && packed.length < limit; attempt++) {
    const center = { x: w * random(), y: h * random() };
    let radius = size * (0.13 + 0.87 * Math.exp(-attempt / 375));
    for (const other of packed) {
      radius = Math.min(radius, distance(center, other.center) - other.radius - 7);
      if (radius < 8) break;
    }
    const position = pair(center);
    while (radius >= 8 && !clear(position, position, radius + 3)) radius *= 0.8;
    if (radius < 8) continue;

    const ink = packed.length;
    packed.push({ center, radius });
    if (params.shape === '星') {
      const star = Array.from({ length: 16 }, (_, i) =>
        pair(offset(center, tau * i / 16, i % 2 ? 0.46 * radius : radius)));
      draw.fill(star, ink);
    } else if (params.shape === '円盤') {
      draw.fill(circle(center, radius, 42), ink);
    } else {
      draw.loop(circle(center, radius, 42), ink, Math.min(4, 0.23 * radius));
      if (radius > 22) {
        for (const inset of [5, 10, 15]) {
          draw.loop(circle(center, radius - inset, 42), inset === 15 ? ink + 1 : ink);
        }
      }
      if (ink % 3 === 0) draw.fill(circle(center, radius * 0.21, 20), ink + 1);
    }
  }
};
