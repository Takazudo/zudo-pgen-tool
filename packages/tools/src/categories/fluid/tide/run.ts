import { localToCanvas, multiply, point, rotate, subtract, translate } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { pair } from '../../../shared/fluid/geometry.js';

export const run: Run = (ctx, draw) => {
  const [origin, end] = ctx.gesture;
  const direction = subtract(point(...end), point(...origin));
  const axis = multiply(translate(...origin), rotate(Math.atan2(direction.y, direction.x)));
  const spacing = Number(ctx.params.spacing), amplitude = Number(ctx.params.height);
  const reach = Math.hypot(ctx.w, ctx.h);
  const extent = Math.ceil(reach / spacing);
  const phase = ctx.seed % 10007;

  for (let row = -extent; row <= extent; row++) {
    const y = row * spacing;
    const wave = Array.from({ length: 216 }, (_, i) => {
      const x = (2 * (i / 215) - 1) * reach;
      const swell = 0.53 * Math.sin(x / 90 + y / 230 + phase) + 0.35 * Math.sin(x / 170 - y / 116);
      const trough = 1.35 * Math.exp(-(x * x + y * y) / 54000);
      return pair(localToCanvas(point(x, y + amplitude * (swell - trough)), axis));
    });
    draw.line(wave, Math.floor((row + extent) / 9), row % 8 === 0 ? 6 : 2.4);
  }
};
