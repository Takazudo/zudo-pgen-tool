import { mix } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { sample, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ params }, draw) => {
  const strings = Number(params.n);
  const frequency = Number(params.f);
  for (let index = 0; index < strings; index++) {
    const fraction = index / strings;
    const x = 123 + fraction * 954;
    const top = 140 + 96 * Math.cos(fraction * turn * 2);
    const bottom = 644 + 101 * Math.sin(fraction * turn * 3);
    const phase = turn * frequency * fraction;
    const string = sample(58, t => {
      const bend = 93 * Math.sin(Math.PI * t) * Math.cos(phase + 5 * t);
      return [x + bend, mix(top, bottom, t)];
    });
    draw.line(string, Math.floor(9 * fraction), 2.75);
  }
};
