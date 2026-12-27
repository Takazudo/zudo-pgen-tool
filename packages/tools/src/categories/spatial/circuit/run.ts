import { add } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { circle, pair } from '../../../shared/spatial/geometry.js';

const steps = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];

export const run: Run = ({ w, h, params, clear, random }, draw) => {
  const pitch = Number(params.grid);
  const bend = Number(params.bend);
  const coordinate = (span: number) => pitch * (1 + Math.floor(random() * (span / pitch - 1)));
  const occupied = new Set<number>();
  const key = (x: number, y: number) => y * (w + 1) + x;

  for (let attempt = 0; attempt < 1300; attempt++) {
    const start = { x: coordinate(w), y: coordinate(h) };
    let heading = Math.floor(random() * 4);
    const origin = key(start.x, start.y);
    if (occupied.has(origin) || !clear(pair(start), undefined, 8)) continue;
    const trace = [pair(start)];
    let tip = start;
    while (trace.length <= 54) {
      const turn = random() > 0.5 ? 1 : -1;
      const choices = random() * 100 < bend ? [turn, -turn, 0] : [0, turn, -turn];
      const advanced = choices.some(delta => {
        const next = (heading + delta + 4) % 4;
        const target = add(tip, steps[next], pitch);
        const cell = key(target.x, target.y);
        if (cell === origin || occupied.has(cell) || !clear(pair(tip), pair(target), 8)) return false;
        occupied.add(cell);
        trace.push(pair(target));
        heading = next;
        tip = target;
        return true;
      });
      if (!advanced) break;
    }
    // A one-step dead end reserves the step but leaves its starting cell free.
    if (trace.length < 3) continue;
    occupied.add(origin);
    draw.line(trace, attempt, 3.2);
    if (params.terminal) {
      draw.loop(circle(tip, 5.5), attempt, 3);
      draw.fill(circle(start, 4.5), attempt);
    }
  }
};
