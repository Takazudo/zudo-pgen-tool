import { mix } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { offset, stroke, tuple } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const path = stroke(ctx);
  const count = Number(ctx.params.n);
  for (let i = 0; i < count; i++) {
    const t = ctx.random();
    const normal = path.normal(t);
    const side = mix(-1, 1, ctx.random());
    const bend = offset(path.at(t), normal, side * 186 * Math.sin(Math.PI * t));
    const tilt = normal + side * 0.54;
    const span = mix(9, 34, ctx.random());
    const left = offset(bend, tilt - 0.6, span);
    const right = offset(bend, tilt + Math.PI + 0.6, span);
    draw.line([tuple(left), tuple(bend), tuple(right)], Math.floor(4 * t), span * 0.18);
  }
};
