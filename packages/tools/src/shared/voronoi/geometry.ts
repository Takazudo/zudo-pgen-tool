import {
  add, measurePath, mixPoint, point, polar, rotate, subtract, transformVector,
  type Point,
} from '@takazudo/zudo-pgen-paper';
import type { Point as Anchor, ToolContext } from '../../sdk.js';

export const anchor = ({ x, y }: Point): Anchor => [x, y];

export function scatter({ random, w, h }: ToolContext, count: number, margin = 30) {
  return Array.from({ length: count }, () =>
    point(margin + random() * (w - 2 * margin), margin + random() * (h - 2 * margin)));
}

// Intersect one convex region with the half-plane nearer to its own site.
// Emit from the start of each edge so the first vertex stays stable for
// perimeter sampling, palette changes and clipped loop seams.
function bisect(region: Point[], site: Point, neighbor: Point): Point[] {
  const normal = subtract(neighbor, site);
  const middle = add(site, neighbor);
  const side = (p: Point) =>
    (p.x - middle.x / 2) * normal.x + (p.y - middle.y / 2) * normal.y;

  const result: Point[] = [];
  let from = region[0];
  let start = side(from);
  for (let i = 1; i <= region.length; ++i) {
    const to = region[i % region.length];
    const end = side(to);
    if (start <= 0) result.push(from);
    if ((start <= 0) !== (end <= 0)) {
      result.push(mixPoint(from, to, start / (start - end)));
    }
    from = to;
    start = end;
  }
  return result;
}

// Keep site indices even when a site falls outside the frame. The two
// point-driven tools have different rules for an entirely clipped region.
export function* regions({ w, h }: ToolContext, sites: Point[], mode: 'standard' | 'cells' = 'standard') {
  const inset = mode === 'cells' ? 3 : 2;
  const boundary = [
    point(inset, inset), point(w - inset, inset),
    point(w - inset, h - inset), point(inset, h - inset),
  ];
  for (const [index, site] of sites.entries()) {
    let polygon = boundary;
    for (const other of sites) {
      if (!polygon.length) break;
      if (site !== other) polygon = bisect(polygon, site, other);
    }
    if (mode === 'cells' && polygon.length < 3) continue;
    if (polygon.length < 2) throw new Error('Empty Voronoi cell');
    yield { index, site, polygon };
  }
}

export function field(ctx: ToolContext) {
  return regions(ctx, scatter(ctx, Number(ctx.params.n)));
}

// Vertex mean, not an area-weighted centroid. Button Field counts the seam twice.
export function mean(vertices: Point[]) {
  return vertices.reduce((sum, p) => add(sum, p, 1 / vertices.length), point(0, 0));
}

export function perimeter(polygon: Point[]) {
  const path = measurePath({ points: polygon, closed: true });
  // Rays past the end stop at the seam instead of wrapping around.
  return (fraction: number) => path.at(Math.min(1, fraction) * path.length).point;
}

export function nested(polygon: Point[], center: Point, factor: number, angle = 0) {
  const rotation = rotate(angle);
  return polygon.map(p => anchor(add(center, transformVector(subtract(p, center), rotation), factor)));
}

export function ring(center: Point, radius: number, count = 18) {
  return Array.from({ length: count }, (_, i) =>
    anchor(add(center, polar((i * 2 * Math.PI) / count, radius))));
}
