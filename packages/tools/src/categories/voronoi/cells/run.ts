import { mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { anchor, regions, scatter } from '../../../shared/voronoi/geometry.js';

export const run: Run = (ctx, draw) => {
  const sites = [point(...ctx.gesture[0])];
  for (const input of ctx.inputs.source) {
    if (!('box' in input)) throw new Error('Expected a source box');
    const [left, top, right, bottom] = input.box;
    sites.push(point((left + right) / 2, (top + bottom) / 2));
  }
  sites.push(...scatter(ctx, Number(ctx.params.extra), 0));

  const spacing = Number(ctx.params.inset) / 100;
  for (const { polygon, site, index } of regions(ctx, sites, 'cells')) {
    draw.loop(polygon.map(p => anchor(mixPoint(p, site, spacing))), index, 3.4);
    if (ctx.params.dots) {
      const { x, y } = site;
      draw.fill([[x, y - 5], [x + 5, y], [x, y + 5], [x - 5, y]], index);
    }
  }
};
