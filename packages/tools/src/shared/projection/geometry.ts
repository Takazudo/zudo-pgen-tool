import {
  localToCanvas, multiply, polar, rotate, transformVector, translate,
} from '@takazudo/zudo-pgen-paper';
import type { Point, ToolContext } from '../../sdk.js';

export const turn = 2 * Math.PI;
export const radians = (degrees: number) => degrees * Math.PI / 180;

export function camera({ w, h }: ToolContext, azimuth: number, tilt: number, depth = 1700) {
  const yaw = rotate(azimuth);
  const pitch = rotate(tilt);

  function project(x: number, y: number, z: number): Point {
    const plane = transformVector({ x, y }, yaw);
    const vertical = transformVector({ x: plane.y, y: z }, pitch);
    const scale = depth / Math.max(1, depth + vertical.y);
    return [w / 2 + plane.x * scale, h / 2 + vertical.x * scale];
  }

  function cylinder(radius: number, angle: number, z: number): Point {
    const { x, y } = polar(angle, radius);
    return project(x, y, z);
  }

  return { project, cylinder };
}

// Include both ends, even when they coincide. These open strokes keep their seam on clipping.
export function sample(segments: number, at: (t: number) => Point): Point[] {
  return Array.from({ length: segments + 1 }, (_, i) => at(i / segments));
}

export function rectangle([cx, cy]: Point, width: number, height: number, angle: number): Point[] {
  const transform = multiply(translate(cx, cy), rotate(angle));
  const dx = width / 2, dy = height / 2;
  return [[-dx, -dy], [dx, -dy], [dx, dy], [-dx, dy]].map(([x, y]) => {
    const p = localToCanvas({ x, y }, transform);
    return [p.x, p.y];
  });
}
