import {
  add, distance, measurePath, point, subtract, type Point,
} from '@takazudo/zudo-pgen-paper';
import type { Point as Pair, ToolContext } from '../../sdk.js';

export const fromPair = ([x, y]: Pair) => point(x, y);
export const pair = ({ x, y }: Point): Pair => [x, y];
export const tau = Math.PI * 2;

export function trace(segments: number, evaluate: (t: number) => Point) {
  return Array.from({ length: segments + 1 }, (_, i) => evaluate(i / segments));
}

// A closed path has an explicit final segment for length sampling and open strokes.
export function sources(ctx: ToolContext, limit: number) {
  const paths = ctx.inputs.source.flatMap(input => 'paths' in input ? input.paths : []);
  if (!paths.length) return [ctx.gesture.map(fromPair)];
  const selected = paths.length <= limit ? paths : Array.from({ length: limit }, (_, i) =>
    paths[limit === 1 ? 0 : Math.round(i * (paths.length - 1) / (limit - 1))]);
  return selected.map(({ points, closed }) => {
    const line = points.map(fromPair);
    if (closed) line.push(line[0]);
    return line;
  });
}

export function measure(points: Point[]) {
  const path = measurePath({ points, closed: false });
  const at = (t: number) => path.at(path.length * t).point;
  // Average over both sides of a corner, even when the sample hits a vertex.
  function heading(t: number) {
    const chord = subtract(at(t + 0.003), at(t - 0.003));
    return Math.atan2(chord.y, chord.x);
  }
  return { length: path.length, at, heading };
}

// These tools keep one anchor per input vertex, including stationary segments.
// A bevel at a sharp turn would insert a new anchor and change subsequent spacing.
export function stroke(ctx: ToolContext) {
  const [points] = sources(ctx, 1);
  const end = points.length - 1;
  const wraps = distance(points[0], points[end]) < 0.0001;
  function normal(a: Point, b: Point) {
    const delta = subtract(b, a);
    const length = distance(a, b) || 1;
    return point(-delta.y / length, delta.x / length);
  }
  const normals = points.slice(1).map((p, i) => normal(points[i], p));
  const joins = points.map((p, i) => {
    const incoming = normals[i - 1] ?? (wraps ? normal(points[end - 1], p) : point(0, 0));
    const outgoing = normals[i] ?? (wraps ? normal(p, points[1]) : point(0, 0));
    return {
      direction: add(incoming, outgoing),
      divisor: Math.max(0.35, 1 + incoming.x * outgoing.x + incoming.y * outgoing.y),
    };
  });
  function offset(amount: number) {
    return points.map((p, i) => add(p, joins[i].direction, amount / joins[i].divisor));
  }
  return { points, offset, rail: (amount: number) => measure(offset(amount)).at };
}
