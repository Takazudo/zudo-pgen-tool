import { point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { levels, trace } from '../../../shared/contours/trace.js';

export const run: Run = (ctx, draw) => {
  const peaks = [point(...ctx.gesture[0])];
  for (const source of ctx.inputs.source) {
    if ('box' in source) {
      const [left, top, right, bottom] = source.box;
      peaks.push(point((left + right) / 2, (top + bottom) / 2));
    }
  }
  const count = Number(ctx.params.levels);
  const radius = Number(ctx.params.radius);
  const spread = 1.4 * radius * radius;
  const heights = levels(count, i => 0.095 + 1.95 * i / count);
  const pen = (i: number): [number, number] => [Math.floor(i / 4), i % 4 === 0 ? 4 : 2];
  trace(ctx, draw, 9, heights, pen, null, ({ x, y }) => {
    let height = 0;
    for (const peak of peaks) {
      const squared = (x - peak.x) ** 2 + (y - peak.y) ** 2;
      height += Math.exp(-squared / spread);
    }
    return height;
  });
};
