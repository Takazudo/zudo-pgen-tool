import { distance, type Point } from '@takazudo/zudo-pgen-paper';
import type { ToolContext } from '../../sdk.js';

export function scatter({ w, h, params, random }: ToolContext, margin: number) {
  return Array.from({ length: Number(params.n) }, () => ({
    x: margin + random() * (w - 2 * margin),
    y: margin + random() * (h - 2 * margin),
  }));
}

// At most 285 sites and five neighbors per site. Scan once per origin and
// retain just the nearest k. Ties follow cell column, row, then source order.
export function* neighbors(points: Point[], radius: number, k: number) {
  const cells = points.map(p => [Math.floor(p.x / radius), Math.floor(p.y / radius)]);
  const seen = new Set<number>();
  for (const [from, a] of points.entries()) {
    const nearest: { to: number; length: number }[] = [];
    for (const [to, b] of points.entries()) {
      const length = distance(a, b);
      if (length <= 0.01 || length > radius) continue;
      const index = nearest.findIndex(other => (
        length - other.length || cells[to][0] - cells[other.to][0] || cells[to][1] - cells[other.to][1]
      ) < 0);
      if (index === -1 && nearest.length === k) continue;
      nearest.splice(index === -1 ? nearest.length : index, 0, { to, length });
      if (nearest.length > k) nearest.pop();
    }
    // Reciprocal choices still occupy a slot, but only the first paints.
    for (const { to, length } of nearest) {
      const key = Math.min(from, to) * points.length + Math.max(from, to);
      if (seen.has(key)) continue;
      seen.add(key);
      yield { a, b: points[to], length, from, to };
    }
  }
}
