import {
  boundsOverlap, clipPath, controlBounds, createDrawing, createRandom, expandBounds,
  segmentInterval, TRUSTED_LIMITS, type Drawing, type Point as PaperPoint,
} from '@takazudo/zudo-pgen-paper';
import type { Draw, Invocation, Layer, Point, Tool, ToolContext, ToolPath, ToolResult } from './types.js';
import { check, list, point, ToolError } from './validation.js';
import { resolve } from './references.js';

const toPoint = ([x, y]: Point): PaperPoint => ({ x, y });
const round = (n: number) => Math.round(n * 1000) / 1000;

/** Run only trusted, synchronous collection modules. No scene or UI state reaches the module. */
export function run(tool: Tool, layers: readonly Layer[], call: Invocation): ToolResult {
  const inputs = resolve(tool.manifest, layers, call);
  const { frame: [w, h], ink, seed, params, gesture } = call;
  const frame = { x: 0, y: 0, width: w, height: h };
  const avoid = (inputs.avoid ?? []).map(input => {
    check('box' in input && typeof params.gap === 'number', 'CALL', 'Expected avoidance bounds');
    const [x, y, right, bottom] = input.box;
    return expandBounds({ x, y, width: right - x, height: bottom - y }, params.gap);
  });
  const clear: ToolContext['clear'] = (a, b = a, radius = 0) => {
    check(point(a) && point(b) && Number.isFinite(radius) && radius >= 0, 'OUTPUT', 'Invalid clearance query');
    const inside = ([x, y]: Point) => x >= radius && y >= radius && x <= w - radius && y <= h - radius;
    return inside(a) && inside(b) && !avoid.some(box =>
      segmentInterval(toPoint(a), toPoint(b), expandBounds(box, radius)) !== null);
  };

  let active = true;
  let vertices = 0;
  const paths: ToolPath[] = [];
  function emit(source: readonly PaperPoint[], index: number, width: number, closed: boolean, fill: boolean) {
    const points: Point[] = [];
    for (const p of source) {
      const x = round(p.x), y = round(p.y);
      const last = points.at(-1);
      if (!last || x !== last[0] || y !== last[1]) points.push([x, y]);
    }
    if (points.length < (closed ? 3 : 2)) return;
    vertices += points.length;
    check(paths.length < TRUSTED_LIMITS.maxCommands && vertices <= TRUSTED_LIMITS.maxVertices,
      'LIMIT', 'Output path or vertex limit');
    const color = ink[((index % ink.length) + ink.length) % ink.length];
    paths.push({ points, color, width, fill, closed });
  }

  function paint(source: readonly Point[], index = 0, width = 2, closed = false, fill = false) {
    check(active, 'OUTPUT', 'Tool execution has ended');
    check(list(source, point) && Number.isInteger(index) && Number.isFinite(width) && width > 0 && width <= 128,
      'OUTPUT', 'Invalid path');
    if (source.length < 2) return;
    const pad = (fill ? 0 : width / 2) + 0.01;
    if (w < 2 * pad || h < 2 * pad) return;
    const points = source.map(toPoint);
    const bounds = controlBounds(points);
    const blockers = avoid.map(b => expandBounds(b, pad)).filter(b => boundsOverlap(b, bounds));
    if (!blockers.length && bounds.x >= pad && bounds.y >= pad &&
      bounds.x + bounds.width <= w - pad && bounds.y + bounds.height <= h - pad) {
      emit(points, index, width, closed, fill);
      return;
    }
    // Reject intersecting fills. Preserve the start seam when cutting stroked loops.
    if (fill) return;
    if (closed) points.push(points[0]);
    const fragments = clipPath({ points, closed: false }, expandBounds(frame, -pad), blockers);
    for (const part of fragments) emit(part.points, index, width, false, false);
  }

  const draw: Draw = {
    line: (points, index, width) => paint(points, index, width),
    loop: (points, index, width) => paint(points, index, width, true),
    fill: (points, index) => paint(points, index, 1, true, true),
  };
  try {
    const result: unknown = tool.run({
      w, h, inputs, params: { ...params }, gesture: gesture.map(([x, y]) => [x, y]),
      seed, random: createRandom(seed), colors: ink.length, clear,
    }, draw);
    // TypeScript permits an async function in a void callback position.
    if (result !== undefined) {
      void Promise.resolve(result).catch(() => {});
      throw new ToolError('OUTPUT', 'Expected a synchronous tool returning void');
    }
  } finally {
    active = false;
  }
  return { type: 'path-group', paths };
}

export function toDrawing(group: ToolResult): Drawing {
  return createDrawing(group.paths.map(p => ({
    type: 'path', points: p.points.map(toPoint), closed: p.closed,
    ink: p.color, stroke: p.fill ? 0 : p.width, fill: p.fill ? p.color : null,
    lineCap: 'round', lineJoin: 'round',
  })), TRUSTED_LIMITS);
}
