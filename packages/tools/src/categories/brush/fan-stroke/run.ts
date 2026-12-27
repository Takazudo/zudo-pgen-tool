import { mix } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { offset, samples, stroke, tuple } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const path = stroke(ctx);
  const count = Number(ctx.params.n);
  const opening = Number(ctx.params.s) * Math.PI / 180;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const hinge = path.at(t);
    const axis = path.normal(t) + Math.PI;
    const radius = mix(90, 184, ctx.random());
    const rim = (u: number) => offset(hinge, axis + (u - 0.5) * opening, radius);
    for (let rib = 0; rib < 22; rib++) {
      draw.line([tuple(hinge), tuple(rim(rib / 21))], i, rib % 6 ? 2 : 6);
    }
    draw.line(samples(22, rim), i, 4);
  }
};
