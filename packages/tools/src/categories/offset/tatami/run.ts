import { add, mixPoint, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { measure, pair, stroke } from '../../../shared/offset/geometry.js';

export const run: Run = (ctx, draw) => {
  const count = Number(ctx.params.n);
  const guide = stroke(ctx);
  const center = measure(guide.points).at;
  const left = guide.rail(63);
  const right = guide.rail(-63);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const tile = [center(i / count), left(t), center((i + 1) / count), right(t)];
    const middle = tile.reduce((sum, corner) => add(sum, corner, 0.25), point(0, 0));
    draw.loop(tile.map(pair), i, 5);
    draw.fill(tile.map(corner => pair(mixPoint(middle, corner, 0.52))), i + 1);
  }
};
