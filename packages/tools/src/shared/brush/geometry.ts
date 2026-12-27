import {
  add, distance, point, polar, subtract, type Point as PaperPoint,
} from '@takazudo/zudo-pgen-paper';
import type { Point, ToolContext } from '../../sdk.js';

export const tau = 2 * Math.PI;
export const tuple = ({ x, y }: PaperPoint): Point => [x, y];
export const vector = ([x, y]: Point) => point(x, y);

export function offset(origin: PaperPoint, angle: number, length: number) {
  return add(origin, polar(angle, length));
}

export function samples(segments: number, sample: (fraction: number) => PaperPoint): Point[] {
  return Array.from({ length: segments + 1 }, (_, i) => tuple(sample(i / segments)));
}

export function disc(center: PaperPoint, radius: number, sides = 18): Point[] {
  return Array.from({ length: sides }, (_, i) => tuple(offset(center, i * tau / sides, radius)));
}

export function measure(points: readonly Point[]) {
  const anchors = points.map(vector);
  const last = anchors.length - 1;
  const offsets = new Float64Array(anchors.length);
  for (let i = 1; i <= last; i++) {
    offsets[i] = offsets[i - 1] + distance(anchors[i - 1], anchors[i]);
  }

  function at(fraction: number) {
    const target = Math.min(1, Math.max(0, fraction)) * offsets[last];
    // Find the first edge ending beyond the target, keeping the last edge at t=1.
    let end = 1;
    let upper = last;
    while (end < upper) {
      const mid = Math.floor((end + upper) / 2);
      if (offsets[mid] > target) upper = mid;
      else end = mid + 1;
    }
    // Always interpolate from the edge start. Measuring from the nearer end
    // changes rounding at reversals, where the heading depends on the last bit.
    const start = anchors[end - 1];
    const span = offsets[end] - offsets[end - 1];
    const ratio = span === 0 ? 0 : (target - offsets[end - 1]) / span;
    return add(start, subtract(anchors[end], start), ratio);
  }

  // Brush headings span 0.6% of the total length, smoothing corners across edges.
  function heading(t: number) {
    const { x, y } = subtract(at(t + 0.003), at(t - 0.003));
    return Math.atan2(y, x);
  }
  return { points, at, heading, normal: (t: number) => heading(t) + Math.PI / 2 };
}

export function contours({ inputs, gesture }: ToolContext): (readonly Point[])[] {
  if (!inputs.source?.length) return [gesture];
  return inputs.source.flatMap(input => {
    if (!('paths' in input)) throw new Error('Brush source requires paths');
    return input.paths.map(({ points, closed }) => closed ? [...points, points[0]] : points);
  });
}

// Single-line brushes follow only the first contour of the confirmed source.
export function stroke(ctx: ToolContext) {
  return measure(contours(ctx)[0]);
}
