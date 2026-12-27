import { mix, type Point as Sample } from '@takazudo/zudo-pgen-paper';
import { ToolError } from '../../../../sdk/src/index.js';
import type { Draw, Point, ToolContext } from '../../sdk.js';

// The ten formula-based tools have a work ceiling in addition to the SDK
// output limits. Account for the original operations without an interpreter.
// A sample counts one evaluation, each math call and each tuple component.
// Setup covers extra sites, per-level calculations or the fluid solve.
type Cost = { sample: number; setup?: number; literal?: boolean };
type Field = (p: Sample) => number;
type Pen = number | ((index: number) => [ink: number, width: number]);

export function levels(count: number, value: (index: number) => number) {
  return Array.from({ length: count }, (_, i) => value(i));
}

export function site({ w, h, random }: ToolContext, inset: number): Sample {
  return { x: inset + random() * (w - 2 * inset), y: inset + random() * (h - 2 * inset) };
}

// Corners and edges numbered clockwise from the top left and the top edge.
// For alternating signs the cell average decides which lobes connect.
const pairs = [
  [], [0, 3], [0, 1], [1, 3],
  [1, 2], [], [0, 2], [2, 3],
  [2, 3], [0, 2], [], [1, 2],
  [1, 3], [0, 1], [0, 3], [],
];
const across = [0, 1, 2, 3];
const around = [1, 2, 3, 0];

interface Crossing {
  point: Point;
  first?: Crossing;
  second?: Crossing;
  used?: boolean;
}

function link(a: Crossing, b: Crossing) {
  if (a.first) a.second = b;
  else a.first = b;
}

/** March one grid in paint order, retaining at most one level's crossings. */
export function trace(
  { w, h }: ToolContext, draw: Draw, step: number, heights: number[], pen: Pen,
  cost: Cost | null, field: Field,
) {
  const columns = Math.ceil(w / step) + 1;
  const rows = Math.ceil(h / step) + 1;
  let remaining = Infinity;
  if (cost) {
    // Literal thresholds cost one unit each. Generated thresholds also
    // incur one call per level, plus one to construct the sequence.
    const setup = (cost.setup ?? 0) + 1 + (cost.literal ? heights.length : 1 + 2 * heights.length);
    remaining = 2_800_000 - setup - columns * rows * (1 + heights.length + cost.sample);
    if (remaining < 0) throw new ToolError('LIMIT', 'Contour grid exceeds work limit');
  }
  const samples = new Float64Array(columns * rows);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = field({ x: (i % columns) * step, y: Math.floor(i / columns) * step });
  }

  for (const height of heights) {
    // A zero-length drag can repeat a level. It keeps the first level's ink.
    const index = heights.indexOf(height);
    const [ink, width] = typeof pen === 'number' ? [index, pen] : pen(index);
    const crossings = new Map<number, Crossing>();

    // Distinguish grid edges even when both crossings lie on the same vertex.
    function edge(key: number, x: number, y: number): Crossing {
      let node = crossings.get(key);
      const point: Point = [x * step, y * step];
      if (node) {
        // The later cell owns the interpolation direction along a shared edge.
        node.point = point;
      } else {
        node = { point };
        crossings.set(key, node);
      }
      return node;
    }

    for (let y = 0; y < rows - 1; y++) {
      for (let x = 0; x < columns - 1; x++) {
        const i = y * columns + x;
        const a = samples[i], b = samples[i + 1];
        const c = samples[i + columns + 1], d = samples[i + columns];
        const mask = (a >= height ? 1 : 0) | (b >= height ? 2 : 0)
          | (c >= height ? 4 : 0) | (d >= height ? 8 : 0);
        if (mask === 0 || mask === 15) continue;
        let sides = pairs[mask];
        if (mask === 5 || mask === 10) {
          const centerAbove = (a + b + c + d) / 4 >= height;
          sides = centerAbove === (a >= height) ? across : around;
        }
        // Horizontal edges use their left vertex, vertical edges their top.
        const crossing = (side: number) => {
          switch (side) {
            case 0: return edge(i, mix(x, x + 1, (height - a) / (b - a)), y);
            case 1: return edge(samples.length + i + 1, x + 1, mix(y, y + 1, (height - b) / (c - b)));
            case 2: return edge(i + columns, mix(x + 1, x, (height - c) / (d - c)), y + 1);
            default: return edge(samples.length + i, x, mix(y + 1, y, (height - d) / (a - d)));
          }
        };
        for (let s = 0; s < sides.length; s += 2) {
          const start = crossing(sides[s]), end = crossing(sides[s + 1]);
          link(start, end);
          link(end, start);
        }
      }
    }

    // Start at boundary endpoints before tracing cycles. A cycle is painted as
    // an open line with its seam repeated, so clipping preserves the seam.
    for (const cycle of [false, true]) {
      for (const start of crossings.values()) {
        if (start.used || Boolean(start.second) !== cycle) continue;
        const path: Point[] = [];
        let node: Crossing | undefined = start;
        while (node && !node.used) {
          node.used = true;
          path.push(node.point);
          node = node.first?.used ? node.second : node.first;
        }
        if (path.length < 4) continue;
        if (cycle) path.push(start.point);
        // Charge the full line before any clipping by the host.
        remaining -= path.length;
        if (remaining < 0) throw new ToolError('LIMIT', 'Contour paths exceed work limit');
        draw.line(path, ink, width);
      }
    }
  }
}
