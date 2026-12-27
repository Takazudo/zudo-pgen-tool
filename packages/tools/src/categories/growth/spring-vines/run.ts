import { ToolError, type Point, type Run } from '../../../../../sdk/src/index.js';
import { circle, guide, offset, trace, turn } from '../../../shared/growth/geometry.js';

// This tool's original drawing range is narrower than the SDK's layer range.
function checked(points: readonly Point[]) {
  if (points.some(([x, y]) => Math.abs(x) > 50_000 || Math.abs(y) > 50_000)) {
    throw new ToolError('LIMIT', 'Spring Vines coordinate exceeds 50,000 units');
  }
  return points;
}

export const run: Run = ({ inputs, gesture, params, random }, draw) => {
  const source = inputs.source[0];
  const contour = source && 'paths' in source ? source.paths[0] : undefined;
  // The first confirmed contour replaces the stroke. Keep its closing edge in the line.
  const stem = contour?.closed ? [...contour.points, contour.points[0]] : contour?.points ?? gesture;
  draw.line(checked(stem), 0, 8);
  const axis = guide(stem);
  const count = Number(params.n);
  for (let vine = 0; vine < count; vine++) {
    const u = (vine + 0.5) / count;
    const normal = axis.angle(u) + Math.PI / 2 + Math.PI * (vine % 2);
    const radius = 42 + random() * 98;
    const center = offset(axis.at(u), normal, radius);
    const curl = trace(125, t => offset(
      center, normal + Math.PI + turn * t * 1.95, radius * (1 - t) ** 1.6,
    ));
    draw.line(checked(curl), vine, 4);
    draw.fill(checked(circle(center, 8)), vine + 1);
  }
};
