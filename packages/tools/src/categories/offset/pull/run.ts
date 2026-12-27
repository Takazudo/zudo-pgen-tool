import { add, distance, rotate, subtract, transformVector } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { fromPair, measure, pair, sources, trace } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const [center, end] = ctx.gesture.map(fromPair);
  const displacement = subtract(end, center);
  const radius = Number(ctx.params.radius);
  const steps = Number(ctx.params.steps);
  // This rounded conversion is part of the original twist profile.
  const twist = Number(ctx.params.twist) * 0.017453293;
  const lines = sources(ctx, 20);
  const limit = Math.min(245, Math.floor(78500 / steps / lines.length));
  for (const line of lines) {
    const path = measure(line);
    const samples = Math.min(limit, Math.max(80, Math.ceil(path.length / 5)));
    const profile = trace(samples, path.at).map(p => ({
      delta: subtract(p, center),
      weight: Math.exp(-((distance(p, center) / radius) ** 2) * 1.6),
    }));
    for (let i = 1; i <= steps; i++) {
      const copy = profile.map(({ delta, weight }) => {
        const amount = weight * i / steps;
        const spun = transformVector(delta, rotate(twist * amount));
        return pair(add(add(center, spun), displacement, amount));
      });
      draw.line(copy, Math.floor((i - 1) * 3 / steps), i === steps ? 4 : 1.9);
    }
  }
};
