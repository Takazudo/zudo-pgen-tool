import { add, distance, point, polar } from '@takazudo/zudo-pgen-paper';
import { ToolError } from '../../../../../sdk/src/index.js';
import type { Run } from '../../../sdk.js';
import { flow } from '../../../shared/fluid/field.js';
import { pair } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const pitch = Number(ctx.params.pitch);
  const columns = Math.floor(ctx.w / pitch), rows = Math.floor(ctx.h / pitch);
  // The original grid budget applies before avoidance or frame clipping.
  if (columns * rows > 4000) throw new ToolError('LIMIT', 'Weather Vane grid exceeds 4000 cells');
  const velocity = flow(ctx, [0.36, -0.31], 10, [
    [ctx.gesture[0], 0.62, 241], [ctx.gesture[1], -0.7, 282],
  ]);
  const origin = point(0, 0);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const center = point((col + 0.5) * pitch, (row + 0.5) * pitch);
      const wind = velocity(center);
      const angle = Math.atan2(wind.y, wind.x);
      const speed = Math.min(1, distance(origin, wind) / 2);
      const tail = add(center, polar(angle, -9));
      const tip = add(center, polar(angle, 6 + speed * pitch * 0.45));
      const barb = add(tip, polar(angle + 2.5, 9));
      draw.line([pair(tail), pair(tip), pair(barb)], Math.floor(4 * speed), 3.5);
    }
  }
};
