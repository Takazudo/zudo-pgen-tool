import { distance, mix, point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { camera, radians, rectangle } from '../../../shared/projection/geometry.js';

const radius = 152;

export const run: Run = (ctx, draw) => {
  const { project } = camera(ctx, radians(ctx.params.tilt as number), 0.58, 1210);
  const spread = (radius: number) => mix(-radius, radius, ctx.random());
  const vertices = Array.from({ length: ctx.params.n as number }, () =>
    project(spread(332), spread(278), spread(244)));
  const points = vertices.map(p => point(...p));

  // Cells one search radius wide bound the search to nine buckets per vertex.
  const cells = points.map(({ x, y }) => [Math.floor(x / radius), Math.floor(y / radius)]);
  const grid = new Map<string, number[]>();
  for (const [i, cell] of cells.entries()) {
    const key = cell.join(',');
    const bucket = grid.get(key) ?? [];
    bucket.push(i);
    grid.set(key, bucket);
  }

  function nearest(i: number) {
    const [column, row] = cells[i];
    const candidates: { index: number; length: number }[] = [];
    // For equal distances keep column, row and insertion order.
    for (let x = column - 1; x <= column + 1; x++) {
      for (let y = row - 1; y <= row + 1; y++) {
        for (const index of grid.get([x, y].join(',')) ?? []) {
          const length = distance(points[i], points[index]);
          if (length > 0.01 && length <= radius) candidates.push({ index, length });
        }
      }
    }
    return candidates.sort((a, b) => a.length - b.length).slice(0, 4);
  }

  // Rank before suppressing reverse edges. Draw the markers over all connections.
  const painted = points.map(() => new Set<number>());
  for (const [i, vertex] of vertices.entries()) {
    for (const { index, length } of nearest(i)) {
      if (painted[index].has(i)) continue;
      painted[i].add(index);
      draw.line([vertex, vertices[index]], Math.floor(length / 33), 2.6);
    }
  }
  vertices.forEach((p, i) => draw.fill(rectangle(p, 14, 14, 0.785), i + 1));
};
