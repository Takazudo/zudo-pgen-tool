import { add, measurePath, mixPoint, point, subtract } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { sample, tau } from '../../../shared/spatial/geometry.js';

export const run: Run = ({ inputs, gesture, params }, draw) => {
  const strands = Number(params.strands);
  const folds = Number(params.folds);
  const drag = subtract(point(...gesture[1]), point(...gesture[0]));
  const [source, destination] = [inputs.from[0], inputs.to[0]].map(input => {
    if (!('paths' in input)) throw new Error('Expected a contour');
    // Each fold visits one contour. Ignore any beyond the final fold.
    const contours = input.paths.slice(0, folds).map(path => measurePath({
      points: path.points.map(p => point(...p)), closed: path.closed,
    }));
    return (fold: number, fraction: number) => {
      const contour = contours[fold % contours.length];
      return contour.at(contour.length * fraction).point;
    };
  });
  for (let i = 0; i < strands; i++) {
    const t = i / (strands - 1);
    const fold = Math.min(folds - 1, Math.floor(t * folds));
    const phase = 1 - Math.abs((t * folds) % 2 - 1);
    const a = source(fold, t);
    const b = destination(fold, params.reverse ? 1 - phase : phase);
    const amplitude = Math.sin(tau * t);
    draw.line(sample(42, u => add(mixPoint(a, b, u), drag, amplitude * Math.sin(Math.PI * u))), fold, 2.35);
  }
};
