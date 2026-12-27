import {
  add, localToCanvas, point, polar, type Matrix, type Point,
} from '@takazudo/zudo-pgen-paper';
import type { Point as Pair } from '../../sdk.js';
import { ToolError } from '../../../../sdk/src/index.js';

export const pair = ({ x, y }: Point): Pair => [x, y];

// Walk in paint order, including off-frame cells that advance the random stream.
export function grid(requestedColumns: number, rows: number, visit: (column: number, row: number) => void) {
  if (rows < 0 || rows > 1500) throw new ToolError('LIMIT', 'Tiling row count out of range');
  // Near-step inputs retain their full precision for pitch. Only the loop count is truncated.
  const columns = Math.floor(requestedColumns);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) visit(column, row);
  }
}

export function radial(center: Point, angle: number, radius: number) {
  return add(center, polar(angle, radius));
}

export function arc(center: Point, radius: number, start: number, end: number, steps = 22) {
  return Array.from({ length: steps + 1 }, (_, i) =>
    pair(radial(center, start + (end - start) * (i / steps), radius)));
}

// Retain the sine and cosine residuals at quarter turns for millipoint rounding.
export function tileTransform(center: Point, angle: number) {
  const { x, y } = polar(angle);
  const matrix: Matrix = [x, y, -y, x, center.x, center.y];
  return (u: number, v: number) => localToCanvas(point(u, v), matrix);
}

export function corners(center: Point, width: number, height: number, angle: number) {
  const at = tileTransform(center, angle);
  const u = width / 2, v = height / 2;
  return [at(-u, -v), at(u, -v), at(u, v), at(-u, v)];
}
