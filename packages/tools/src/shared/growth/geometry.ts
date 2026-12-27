import {
  add, measurePath, mixPoint, polar, type Point as PaperPoint,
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
  const measure = measurePath({ points: points.map(paper), closed: false });
  const at = (t: number) => tuple(measure.at(t * measure.length).point);
  function angle(t: number) {
    const [x, y] = at(t - 0.003);
    const [x2, y2] = at(t + 0.003);
    return Math.atan2(y2 - y, x2 - x);
  }
  return { at, angle };
}
