import { polar } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { camera, radians, sample, turn } from '../../../shared/projection/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = ctx.params.n as number;
  const { cylinder } = camera(ctx, 0.4, radians(ctx.params.k as number));
  function surface(around: number, across: number) {
    const tube = polar(across, 104);
    return cylinder(315 + tube.x, around, tube.y);
  }

  for (let i = 0; i < count; i++) {
    const angle = turn * i / count;
    draw.line(sample(84, t => surface(angle, turn * t)), Math.floor(4 * i / count), 3.7);
  }
  for (let i = 0; i < 14; i++) {
    const angle = turn * i / 14;
    draw.line(sample(178, t => surface(turn * t, angle)), 0, 2);
  }
};
