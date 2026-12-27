import { add, distance, localToCanvas, multiply, polar, rotate, translate } from '@takazudo/zudo-pgen-paper';
import type { Point } from '../../sdk.js';

export const turn = 2 * Math.PI;

// Include both ends even for periodic strokes. Clipping an open seam differs from clipping a loop.
export function sample(segments: number, at: (t: number) => Point): Point[] {
  return Array.from({ length: segments + 1 }, (_, index) => at(index / segments));
}

export function radial([x, y]: Point, angle: number, radius: number): Point {
  const p = add({ x, y }, polar(angle, radius));
  return [p.x, p.y];
}

export function polygon(center: Point, radius: number, sides: number): Point[] {
  return Array.from({ length: sides }, (_, i) => radial(center, i * turn / sides, radius));
}

export function bearing([x, y]: Point, [u, v]: Point) {
  return Math.atan2(v - y, u - x);
}

export function separation([x, y]: Point, [u, v]: Point) {
  return distance({ x, y }, { x: u, y: v });
}

export function placement([x, y]: Point, angle: number) {
  const transform = multiply(translate(x, y), rotate(angle));
  return (u: number, v: number): Point => {
    const p = localToCanvas({ x: u, y: v }, transform);
    return [p.x, p.y];
  };
}
