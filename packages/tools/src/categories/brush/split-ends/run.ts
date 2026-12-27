import { mix } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { offset, samples, stroke, tau } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const path = stroke(ctx);
  const count = Number(ctx.params.n);
  for (let hair = 0; hair < count; hair++) {
    const reach = mix(0.7, 1, ctx.random());
    const spread = mix(-97, 97, ctx.random());
    const frequency = mix(1, 4, ctx.random());
    const phase = mix(0.8, 6, ctx.random());
    const strand = samples(140, u => {
      const t = u * reach;
      const pressure = 0.19 + Math.sin(Math.PI * 0.69 * u);
      const ripple = 0.17 * spread * Math.sin(u * tau * frequency + phase);
      return offset(path.at(t), path.normal(t), spread * pressure + ripple);
    });
    draw.line(strand, hair, mix(1.6, 4.8, ctx.random()));
  }
};
