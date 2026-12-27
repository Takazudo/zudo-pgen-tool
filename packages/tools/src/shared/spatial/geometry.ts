import {
  add, localToCanvas, multiply, polar, rotate, translate, type Point,
} from '@takazudo/zudo-pgen-paper';
import type { Point as Pair } from '../../sdk.js';

export const tau = 2 * Math.PI;
export const pair = ({ x, y }: Point): Pair => [x, y];
export const bearing = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);

export function offset(center: Point, angle: number, radius: number) {
  return add(center, polar(angle, radius));
}

export function sample(steps: number, at: (t: number) => Point) {
  return Array.from({ length: steps + 1 }, (_, i) => pair(at(i / steps)));
}

// Filled dots have 18 sides. Rings use their own resolution and implicit seam.
export function circle(center: Point, radius: number, sides = 18) {
  return Array.from({ length: sides }, (_, i) => pair(offset(center, tau * i / sides, radius)));
}

export function rectangle(center: Point, width: number, height: number, angle = 0) {
  const placement = multiply(translate(center.x, center.y), rotate(angle));
  const x = width / 2, y = height / 2;
  return [{ x: -x, y: -y }, { x, y: -y }, { x, y }, { x: -x, y }]
    .map(corner => pair(localToCanvas(corner, placement)));
}
