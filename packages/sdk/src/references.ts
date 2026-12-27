import type { Box, Gesture, Input, Invocation, Layer, Path, Point, Slot, ToolManifest } from './types.js';
import { accepts, check, color, coordinate, exact, list, point, text, validateManifest } from './validation.js';

const sizes: Record<Gesture, readonly [number, number]> = {
  run: [0, 0], point: [1, 1], drag: [2, 2], stroke: [2, 256],
};
const maxVertices = 100_000;
const layerId = (v: unknown) => text(v) && v.length <= 160;

function indexLayers(layers: readonly Layer[]) {
  check(Array.isArray(layers), 'CALL', 'Expected normalized layers');
  const index = new Map<string, Layer>();
  for (const layer of layers) {
    check(layer && layerId(layer.id), 'CALL', 'Invalid layer ID');
    check(!index.has(layer.id), 'DUPLICATE_ID', layer.id);
    index.set(layer.id, layer);
  }
  return index;
}

function boxValid(box?: Box): box is Box {
  return !!box && box.length === 4 && list(box, coordinate)
    && box[0] <= box[2] && box[1] <= box[3];
}

function relevant(path: Path, slot: Slot) {
  return slot.geometry !== 'closed' || path.closed;
}

export function eligible(layer: Layer, slot: Slot): boolean {
  if (!layer || !layerId(layer.id) || !['text', 'image', 'path', 'group'].includes(layer.type) ||
    layer.hidden || layer.deleted || layer.unsupported ||
    (layer.opacity !== undefined && !(Number.isFinite(layer.opacity) && layer.opacity > 0 && layer.opacity <= 1)))
    return false;
  if (slot.geometry === 'bounds') return boxValid(layer.box);
  if ((layer.type !== 'path' && layer.type !== 'group') || !Array.isArray(layer.paths)) return false;
  let vertices = 0;
  for (const path of layer.paths) {
    if (!path || typeof path.closed !== 'boolean') return false;
    if (!relevant(path, slot)) continue;
    if (!Array.isArray(path.points) || path.points.length < (path.closed ? 3 : 2)
      || (vertices += path.points.length) > maxVertices || !list(path.points, point)) return false;
  }
  return vertices > 0;
}

/** Suggestions may be incomplete. Execution never calls this function. */
export function suggestRefs(m: ToolManifest, layers: readonly Layer[]): Record<string, string[]> {
  validateManifest(m);
  const available = indexLayers(layers);
  const result: Record<string, string[]> = {};
  for (const slot of m.inputs) {
    const ids: string[] = [];
    result[slot.id] = ids;
    const limit = Math.min(slot.max, { first: 1, pair: 2, none: 0, all: slot.max, text: slot.max }[slot.select]);
    for (const layer of available.values()) {
      if (ids.length >= limit) break;
      if (slot.select === 'text' && layer.type !== 'text') continue;
      if (!eligible(layer, slot)) continue;
      ids.push(layer.id);
      available.delete(layer.id);
    }
  }
  return result;
}

function validateCall(m: ToolManifest, c: Invocation) {
  check(exact(c, ['api', 'tool', 'version', 'frame', 'seed', 'ink', 'gesture', 'refs', 'params']) &&
    c.api === m.api && c.tool === m.id && c.version === m.version, 'CALL', 'Mismatched invocation');
  check(point(c.frame) && c.frame.every(n => Number.isInteger(n) && n >= 64 && n <= 4096),
    'CALL', 'Invalid frame');
  check(Number.isInteger(c.seed) && c.seed >= 0 && c.seed <= 0xffffffff, 'CALL', 'Invalid seed');
  check(Array.isArray(c.ink) && c.ink.length >= 1 && c.ink.length <= 8 && list(c.ink, color),
    'CALL', 'Invalid palette');
  const [min, max] = sizes[m.gesture];
  const [w, h] = c.frame;
  check(Array.isArray(c.gesture) && c.gesture.length >= min && c.gesture.length <= max &&
    list(c.gesture, (p: Point) => point(p) && p[0] >= 0 && p[0] <= w && p[1] >= 0 && p[1] <= h),
    'GESTURE', m.gesture);
  check(exact(c.params, m.params.map(p => p.id)), 'PARAMETER', 'Parameter keys');
  for (const p of m.params) check(accepts(p, c.params[p.id]), 'PARAMETER', p.id);
  check(exact(c.refs, m.inputs.map(slot => slot.id)), 'CALL', 'Reference roles');
}

/** Copy only the requested geometry. An ID may be used once across all roles. */
export function resolve(m: ToolManifest, layers: readonly Layer[], c: Invocation) {
  validateManifest(m);
  validateCall(m, c);
  const index = indexLayers(layers);
  const used = new Set<string>();
  const inputs: Record<string, Input[]> = {};
  let vertices = 0;
  for (const slot of m.inputs) {
    const ids = c.refs[slot.id];
    check(Array.isArray(ids) && ids.length >= slot.min && ids.length <= slot.max,
      'REFERENCE_COUNT', slot.id);
    const selected: Input[] = [];
    for (const id of ids) {
      check(layerId(id), 'CALL', 'Invalid reference ID');
      check(!used.has(id), 'DUPLICATE_ID', id);
      used.add(id);
      const layer = index.get(id);
      check(layer && !layer.deleted, 'MISSING_LAYER', id);
      check(eligible(layer, slot), 'INELIGIBLE_LAYER', id);
      if (slot.geometry === 'bounds') {
        selected.push({ id, box: [...layer.box!] });
      } else {
        const paths = layer.paths!.filter(path => relevant(path, slot)).map(({ closed, points }): Path => {
          vertices += points.length;
          check(vertices <= maxVertices, 'LIMIT', 'Input vertex limit');
          return { closed, points: points.map(([x, y]) => [x, y]) };
        });
        selected.push({ id, paths });
      }
    }
    inputs[slot.id] = selected;
  }
  return inputs;
}
