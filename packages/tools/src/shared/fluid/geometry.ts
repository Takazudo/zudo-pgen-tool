import { add, distance, point, polar, subtract, type Point } from '@takazudo/zudo-pgen-paper';
import type { Point as Pair, ToolContext } from '../../sdk.js';

export const pair = ({ x, y }: Point): Pair => [x, y];

export function sites({ w, h, random }: ToolContext, count: number, margin: number) {
  return Array.from({ length: count }, () =>
    point(margin + random() * (w - 2 * margin), margin + random() * (h - 2 * margin)));
}

export function ring(center: Point, radius: number, count: number) {
  return Array.from({ length: count }, (_, i) => add(center, polar(i * (2 * Math.PI) / count, radius)));
}

function normal(a: Point, b: Point) {
  const { x, y } = subtract(b, a);
  const length = Math.hypot(x, y) || 1;
  return point(-y / length, x / length);
}

// Kelp and Turbine require exactly one offset vertex per sample, even on sharp
// turns. Limit the miter by shortening it in place instead of inserting a bevel.
export function parallel(path: Point[], width: number) {
  const last = path.length - 1;
  const joined = distance(path[0], path[last]) < 0.0001;
  const normals = path.slice(1).map((p, i) => normal(path[i], p));
  return path.map((p, i) => {
    if (!joined && i === 0) return add(p, normals[0], width);
    if (!joined && i === last) return add(p, normals[last - 1], width);
    const incoming = normals[i - 1] ?? normals[last - 1];
    const outgoing = normals[i] ?? normals[0];
    const divisor = 1 + incoming.x * outgoing.x + incoming.y * outgoing.y;
    return add(p, add(incoming, outgoing), width / Math.max(0.35, divisor));
  });
}
