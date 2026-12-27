import { add, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { flow } from '../../../shared/fluid/field.js';
import { pair, ring } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const velocity = flow(ctx, [0.18, 0.14], 17, [
    [ctx.gesture[0], 0.5, 280], [ctx.gesture[1], -0.7, 285],
  ]);
  let dye = ring(point(ctx.w / 2, ctx.h / 2), 248, 178);
  const frames = Number(ctx.params.frames);
  for (let frame = 0; frame < frames; frame++) {
    dye = dye.map(p => add(p, velocity(p), 2.75));
    draw.loop(dye.map(pair), Math.floor(frame / 6), frame % 5 === 0 ? 5 : 2);
  }
};
