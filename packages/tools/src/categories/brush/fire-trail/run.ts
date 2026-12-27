import { mix } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { disc, offset, stroke, tau, tuple } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const path = stroke(ctx);
  const bursts = Number(ctx.params.n);
  const rays = Number(ctx.params.rays);
  for (let burst = 0; burst < bursts; burst++) {
    const center = path.at((burst + 0.5) / bursts);
    const radius = mix(44, 140, ctx.random());
    for (let ray = 0; ray < rays; ray++) {
      const angle = tau * ray / rays;
      const along = (fraction: number) => offset(center, angle, radius * fraction);
      const reach = mix(0.61, 1, ctx.random());
      draw.line([tuple(along(0.18)), tuple(along(reach))], burst, mix(1.5, 5, ctx.random()));
      draw.fill(disc(along(reach + 0.13), mix(2, 7, ctx.random())), burst + ray);
    }
  }
};
