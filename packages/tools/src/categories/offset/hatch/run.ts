import {
  controlBounds, PaperError, point, rotate, transformVector, type Point,
} from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { pair, sources } from '../../../shared/offset/geometry.js';

// Sweep in increasing y. Edges enter at the smaller y and leave before the larger
// y, so a shared vertex contributes the correct parity even on a scan line.
function scanLines(polygon: Point[]) {
  const edges = polygon.slice(1).map((b, i) => {
    const a = polygon[i];
    return { a, b, start: Math.min(a.y, b.y), end: Math.max(a.y, b.y) };
  }).sort((a, b) => a.start - b.start);
  let next = 0;
  let active: typeof edges = [];
  return (y: number) => {
    while (next < edges.length && edges[next].start <= y) active.push(edges[next++]);
    active = active.filter(edge => edge.end > y);
    return active.map(({ a, b }) => {
      const fraction = (y - a.y) / (b.y - a.y);
      return a.x + fraction * (b.x - a.x);
    }).sort((a, b) => a - b);
  };
}

export const run: Run = (ctx, draw) => {
  const angle = Number(ctx.params.angle) * Math.PI / 180;
  const spacing = Number(ctx.params.step);
  const width = Math.min(3.6, spacing * 0.24);
  const corners = [point(0, 0), point(ctx.w, 0), point(0, ctx.h), point(ctx.w, ctx.h)];
  // Bound work even when a self-intersecting source produces no visible segments.
  let remaining = 2_000_000;
  for (const [index, path] of sources(ctx, 72).entries()) {
    for (const direction of ctx.params.cross ? [angle, -angle] : [angle]) {
      const forward = rotate(direction), inverse = rotate(-direction);
      const project = (p: Point) => transformVector(p, inverse);
      const polygon = path.map(project);
      const intersections = scanLines(polygon);
      const bounds = controlBounds(polygon);
      const frame = controlBounds(corners.map(project));
      const origin = bounds.y + spacing / 2;
      const first = Math.max(0, Math.ceil((frame.y - origin) / spacing));
      const stop = Math.min(bounds.y + bounds.height, frame.y + frame.height);
      const ink = index + (direction === angle ? 0 : 1);
      for (let y = origin + first * spacing; y < stop; y += spacing) {
        const hits = intersections(y);
        remaining -= hits.length;
        if (remaining < 0) throw new PaperError('LIMIT_EXCEEDED', 'Too many hatch intersections');
        const restore = (x: number) => pair(transformVector(point(x, y), forward));
        for (let i = 1; i < hits.length; i += 2) {
          draw.line([restore(hits[i - 1]), restore(hits[i])], ink, width);
        }
      }
    }
  }
};
