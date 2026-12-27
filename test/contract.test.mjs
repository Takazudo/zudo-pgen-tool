import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ToolError, eligible, resolve, suggestRefs, validateManifest,
} from '../packages/tools/dist/sdk/src/index.js';
import { manifest, call, slot, path } from './fixtures.mjs';

const code = name => err => err instanceof ToolError && err.code === name;

test('validate bilingual metadata, API, chronology, defaults and slots', () => {
  validateManifest(manifest);
  const [size, reverse, shape] = manifest.params;
  for (const bad of [
    { id: 'constructor' }, { version: '1' }, { api: 2 }, { output: 'image' }, { seeded: 1 },
    { ja: '' }, { title: ' ' }, { description: '' }, { descriptionEn: ' ' }, { keywords: [] },
    { createdDate: '2025-02-29' }, { updatedDate: '2024-02-28' }, { createdDate: null },
    { updatedDate: '2026-1-02' }, { gesture: 'other' },
    { params: [{ ...size, step: 0 }] }, { params: [{ ...size, default: 1.2 }] },
    { params: [{ ...size, max: Infinity }] }, { params: [{ ...reverse, default: 1 }] },
    { params: [{ ...shape, options: ['b', 'b'] }] }, { params: [{ ...shape, default: 'c' }] },
    { inputs: [{ ...slot, max: 25 }] }, { inputs: [{ ...slot, min: 3 }] },
    { inputs: [{ ...slot, geometry: 'pixels' }] }, { inputs: [{ ...slot, select: 'any' }] },
    { inputs: [{ ...slot, id: 'avoid', geometry: 'bounds' }] },
  ]) assert.throws(() => validateManifest({ ...manifest, ...bad }), code('MANIFEST'));
  assert.throws(() => validateManifest({ ...manifest, inputs: [slot, slot] }), code('DUPLICATE_ID'));
  assert.throws(() => validateManifest({ ...manifest, params: [size, size] }), code('DUPLICATE_ID'));
});

test('accept only exact invocation identities, frame, palette, roles and typed parameter sets', () => {
  const resolveCall = fields => resolve(manifest, [], { ...call, ...fields });
  for (const fields of [
    { tool: 'other' }, { version: '2.0.0' }, { api: 0 }, { extra: true }, { seed: -1 },
    { seed: 2 ** 32 }, { frame: [63, 100] }, { frame: [4097, 100] }, { frame: [80, 80.5] },
    { refs: { source: [] } }, { ink: [] }, { ink: ['#abc'] }, { ink: Array(9).fill('#abcdef') },
    { ink: Array(1) },
  ]) assert.throws(() => resolveCall(fields), code('CALL'));
  for (const params of [{}, ...[{ size: 0 }, { size: 1.1 }, { size: NaN }, { size: 2.5 },
    { reverse: 0 }, { shape: 'c' }, { extra: 1 }].map(o => ({ ...call.params, ...o }))])
    assert.throws(() => resolveCall({ params }), code('PARAMETER'));
  resolveCall({ frame: [64, 4096], gesture: [[0, 0], [64, 4096]], seed: 2 ** 32 - 1, ink: ['#ABCDEF'] });
});

test('gesture arity and coordinates include the frame edges', () => {
  for (const [gesture, min, max] of [['run', 0, 0], ['point', 1, 1], ['drag', 2, 2], ['stroke', 2, 256]]) {
    const check = n => resolve({ ...manifest, gesture }, [], { ...call, gesture: Array(n).fill([0, 128]) });
    check(min);
    check(max);
    if (min) assert.throws(() => check(min - 1), code('GESTURE'));
    assert.throws(() => check(max + 1), code('GESTURE'));
  }
  for (const point of [[0, -1], [129, 0], [0, NaN], [0], 'bad'])
    assert.throws(() => resolve(manifest, [], { ...call, gesture: [point, [1, 1]] }), code('GESTURE'));
});

test('suggestions respect order, eligibility and role exclusivity without examining backgrounds', () => {
  const layers = [
    { type: 'pattern', id: 'background', get paths() { throw Error('pattern read'); },
      get box() { throw Error('pattern read'); } },
    { ...path, id: 'hidden', hidden: true }, { ...path, id: 'gone', deleted: true },
    path, { ...path, id: 'two' }, { ...path, id: 'three' },
    { type: 'text', id: 'label', box: [5, 5, 20, 20] }, { type: 'image', id: 'pic', box: [1, 1, 2, 2] },
  ];
  const inputs = [
    { ...slot, id: 'none', select: 'none', min: 0 }, { ...slot, id: 'from' },
    { ...slot, id: 'to', select: 'pair' }, { ...slot, id: 'words', geometry: 'bounds', select: 'text' },
    { ...slot, id: 'images', geometry: 'bounds', select: 'all' },
  ];
  const m = { ...manifest, inputs };
  const refs = suggestRefs(m, layers);
  assert.deepEqual(refs, { none: [], from: ['one'], to: ['two', 'three'], words: ['label'], images: ['pic'] });
  const resolved = resolve(m, layers, { ...call, refs });
  assert.deepEqual(resolved.from[0], { id: path.id, paths: path.paths });
  assert.notEqual(resolved.from[0].paths[0].points[0], path.paths[0].points[0]);
  assert.deepEqual(resolved.words[0], { id: 'label', box: [5, 5, 20, 20] });
  assert.throws(() => resolve(m, layers, { ...call, refs: { ...refs, from: ['two'] } }), code('DUPLICATE_ID'));
});

test('confirmed references never silently fall back to new candidates', () => {
  const m = { ...manifest, inputs: [slot] };
  const from = (layers, source = [path.id]) => resolve(m, layers, { ...call, refs: { source } });
  const next = { ...path, id: 'next' };
  assert.throws(() => from([next]), code('MISSING_LAYER'));
  assert.throws(() => from([{ ...path, deleted: true }, next]), code('MISSING_LAYER'));
  for (const patch of [
    { hidden: true }, { unsupported: true }, { opacity: 0 }, { type: 'pattern' }, { type: 'text' },
    { paths: [] }, { paths: [{ closed: true, points: [[1, 1], [2, 2]] }] },
    { paths: [{ closed: false, points: [[1, 1], [Infinity, 2]] }] },
  ]) assert.throws(() => from([{ ...path, ...patch }, next]), code('INELIGIBLE_LAYER'));
  assert.throws(() => from([path], []), code('REFERENCE_COUNT'));
  assert.throws(() => from([path], ['a', 'b', 'c']), code('REFERENCE_COUNT'));
  assert.throws(() => from([path], ['one', 'one']), code('DUPLICATE_ID'));
  assert.throws(() => from([path, path]), code('DUPLICATE_ID'));
  assert.throws(() => suggestRefs(m, [path, path]), code('DUPLICATE_ID'));
  assert.equal(eligible({ ...path, box: [1, 2, 0, 0] }, { ...slot, geometry: 'bounds' }), false);
});

test('closed slots expose only closed paths and input vertices share a budget', () => {
  const closed = { closed: true, points: [[0, 0], [1, 0], [0, 1]] };
  const layer = { ...path, paths: [...path.paths, closed] };
  const m = { ...manifest, inputs: [{ ...slot, geometry: 'closed' }] };
  const refs = { source: ['one'] };
  assert.deepEqual(resolve(m, [layer], { ...call, refs }).source[0].paths, [closed]);
  assert.throws(() => resolve(m, [path], { ...call, refs }), code('INELIGIBLE_LAYER'));
  const many = { ...path, id: 'many', paths: [{ closed: true, points: Array(99998).fill([0, 0]) }] };
  assert.throws(() => resolve(m, [layer, many], { ...call, refs: { source: ['one', 'many'] } }), code('LIMIT'));
});
