import { point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { flow, trace } from '../../../shared/fluid/field.js';
import { pair } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const velocity = flow(ctx, [0, 0], 9, Array.from({ length: 6 }, (_, i) => [
    [130 + ctx.random() * 950, 140 + ctx.random() * 520], i % 2 ? -0.7 : 0.7, 206,
  ]));
  const steps = Number(ctx.params.age);
  const warp = (x: number, y: number) => pair(trace(velocity, point(x, y), steps, 4));

  for (let i = 0; i < 33; i++) {
    draw.line(Array.from({ length: 99 }, (_, j) => warp(23 + 36 * i, 20 + j / 98 * 760)), 0, 2.4);
  }
  for (let i = 0; i < 23; i++) {
    draw.line(Array.from({ length: 97 }, (_, j) => warp(28 + j / 96 * 1144, 20 + 34 * i)), 1, 2.9);
  }
};
