import {
  add, distance, mixPoint, polar, subtract, type Point as PaperPoint,
} from '@takazudo/zudo-pgen-paper';
import type { Point } from '../../sdk.js';

export const turn = 2 * Math.PI;
export const paper = ([x, y]: Point): PaperPoint => ({ x, y });
export const tuple = ({ x, y }: PaperPoint): Point => [x, y];

export function offset(origin: Point, angle: number, length: number): Point {
  return tuple(add(paper(origin), polar(angle, length)));
}

export function interpolate(start: Point, end: Point, fraction: number): Point {
  return tuple(mixPoint(paper(start), paper(end), fraction));
}

/** Open curves include both endpoints, even if they meet at a petal tip. */
export function trace(segments: number, sample: (fraction: number) => Point): Point[] {
  return Array.from({ length: segments + 1 }, (_, i) => sample(i / segments));
}

export function circle(center: Point, radius: number, sides = 18): Point[] {
  return Array.from({ length: sides }, (_, i) => offset(center, i * turn / sides, radius));
}

/** Measure once. The original direction spans 0.6% of the path, smoothing corners. */
export function guide(points: readonly Point[]) {
  const anchors = points.map(paper);
  const offsets = new Float64Array(anchors.length);
  for (let i = 1; i < anchors.length; i++) {
    offsets[i] = offsets[i - 1] + distance(anchors[i - 1], anchors[i]);
  }
  const last = anchors.length - 1;
  function at(t: number): Point {
    const target = offsets[last] * Math.max(0, Math.min(t, 1));
    // Find the first segment ending beyond the target, skipping repeated anchors.
    let end = 1, upper = last;
    while (end < upper) {
      const mid = Math.floor((end + upper) / 2);
      if (offsets[mid] > target) upper = mid;
      else end = mid + 1;
    }
    // At a reversal the direction samples nearly cancel. Measuring from the nearer
    // endpoint or normalizing a tangent changes rounding and can flip the curl.
    const start = end - 1;
    const span = offsets[end] - offsets[start];
    const fraction = span === 0 ? 0 : (target - offsets[start]) / span;
    const delta = subtract(anchors[end], anchors[start]);
    return tuple(add(anchors[start], delta, fraction));
  }
  function angle(t: number) {
    const [x, y] = at(t - 0.003);
    const [x2, y2] = at(t + 0.003);
    return Math.atan2(y2 - y, x2 - x);
  }
  return { at, angle };
}
