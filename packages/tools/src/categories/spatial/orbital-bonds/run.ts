import { mixPoint } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { bearing, circle, offset, sample, tau } from '../../../shared/spatial/geometry.js';
import { neighbors, scatter } from '../../../shared/spatial/neighbors.js';

export const run: Run = (ctx, draw) => {
  const atoms = scatter(ctx, 40);
  for (const { a, b, length, from } of neighbors(atoms, 223, 3)) {
    const normal = bearing(b, a) + Math.PI / 2;
    const lens = sample(38, t => {
      const axis = mixPoint(a, b, 0.5 - 0.5 * Math.cos(t * tau));
      return offset(axis, normal, length * 0.127 * Math.sin(t * tau));
    });
    draw.loop(lens, from, 2.5);
  }
  for (const atom of atoms) draw.fill(circle(atom, 4));
};
