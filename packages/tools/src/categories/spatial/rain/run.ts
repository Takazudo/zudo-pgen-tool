import { add, distance, localToCanvas, multiply, point, polar, rotate, translate, type Point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { bearing, pair } from '../../../shared/spatial/geometry.js';

export const run: Run = ({ w, h, gesture, random, clear, params }, draw) => {
  const angle = bearing(point(...gesture[0]), point(...gesture[1]));
  const wind = polar(angle);
  const field = multiply(translate(w / 2, h / 2), rotate(angle));
  const span = Math.hypot(w, h);
  const lines = Number(params.lines);

  for (let i = 0; i < lines; i++) {
    const origin = localToCanvas({ x: -span, y: span * (i / lines - 0.5) }, field);
    let entry: Point | undefined;
    let exit: Point | undefined;
    // Keep the four-unit sampling lattice anchored upstream of the frame.
    for (let step = 0; step < 2 * span; step += 4) {
      const p = add(origin, wind, step);
      if (p.x < 2 || p.x > w - 2 || p.y < 2 || p.y > h - 2) {
        if (entry) break;
        continue;
      }
      if (!clear(pair(p), undefined, 1.6)) break;
      entry ??= p;
      exit = p;
    }
    if (!entry || !exit) continue;
    const length = distance(entry, exit);
    const fraction = random(); // Every fourth streak reaches the end but still consumes a draw.
    const end = i % 4 ? length * fraction : length;
    const start = Math.max(0, end - Number(params.drop) * (0.12 + random()));
    draw.line([pair(add(entry, wind, start)), pair(add(entry, wind, end))], Math.floor(i / 12), 1 + random() * 3);
  }
};
