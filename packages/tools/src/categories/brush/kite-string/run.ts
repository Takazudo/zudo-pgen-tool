import { mix } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { offset, samples, stroke, tau, tuple } from '../../../shared/brush/geometry.js';

export const run: Run = (ctx, draw) => {
  const string = stroke(ctx);
  const count = Number(ctx.params.n);
  draw.line(string.points, 0, 3);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const knot = string.at(t);
    const axis = string.normal(t) + 0.34;
    const size = mix(30, 64, ctx.random());
    const tail = offset(knot, axis, size * 1.45);
    const nose = offset(knot, axis, -size);
    for (const side of [1, -1]) {
      const wing = offset(knot, axis + side * Math.PI / 2, size * 0.76);
      draw.fill([tuple(wing), tuple(tail), tuple(nose)], side > 0 ? i : i + 1);
    }
    const streamer = samples(38, u =>
      offset(offset(tail, axis, u * 76), axis + Math.PI / 2, 9 * Math.sin(tau * u)));
    draw.line(streamer, i, 3);
  }
};
