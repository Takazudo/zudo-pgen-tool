import {
  add, multiply, point, rotate, scale, subtract, transformVector,
} from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { tau, tuple, vector } from '../../../shared/brush/geometry.js';

export const run: Run = ({ gesture, params, w, h }, draw) => {
  const center = point(w / 2, h / 2);
  const local = gesture.map(p => subtract(vector(p), center));
  const copies = Number(params.copies);
  for (let i = 0; i < copies; i++) {
    const rotation = rotate(i * tau / copies);
    const reflected = multiply(rotation, scale(-1, 1));
    for (const transform of params.mirror ? [reflected, rotation] : [rotation]) {
      const path = local.map(p => tuple(add(center, transformVector(p, transform))));
      draw.line(path, transform === reflected ? 1 : 0, Number(params.width));
    }
  }
};
