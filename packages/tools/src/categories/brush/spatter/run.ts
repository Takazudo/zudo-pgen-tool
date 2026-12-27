import { mix } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { disc, offset, stroke } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const path = stroke(ctx);
  const count = Number(ctx.params.n);
  const reach = Number(ctx.params.r);
  for (let i = 0; i < count; i++) {
    const t = ctx.random();
    const flip = ctx.random() < 0.5 ? 0 : Math.PI;
    const distance = ctx.random() ** 2;
    const center = offset(path.at(t), path.normal(t) + flip + 0.33, reach * distance);
    const radius = 1 + mix(2, 13, ctx.random()) * (1 - distance);
    draw.fill(disc(center, radius), Math.floor(distance * 4 + t));
  }
};
