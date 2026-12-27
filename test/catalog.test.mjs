import assert from 'node:assert/strict';
import { test } from 'node:test';
import { manifest, call, slot } from './fixtures.mjs';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';
import { search, sorted as viewerSorted } from '../packages/lab/web/model.js';
import { validateCatalog, checkCollection, checkMetadata, checkSample, checkThumbnails, sorted } from '../scripts/validate-catalog.mjs';

const rows = [
  { id: 'z', createdDate: '2024-02-29', updatedDate: '2026-12-26' },
  { id: 'a', createdDate: '2026-01-01', updatedDate: '2026-12-26' },
  { id: 'n', createdDate: null },
  { id: 'b', createdDate: '2026-01-01', updatedDate: '2026-12-27' },
  { id: 'l', createdDate: '2025-11-30', updatedDate: null },
  { id: 'x', createdDate: '2025-02-29', updatedDate: 'invalid' },
];
const expected = {
  default: 'zanblx', createdAsc: 'zlabnx', createdDesc: 'ablznx',
  updatedAsc: 'zabnlx', updatedDesc: 'bzanlx',
};

test('date readers preserve canonical ties and put unknowns last in both directions', () => {
  const original = structuredClone(rows);
  for (const [mode, ids] of Object.entries(expected))
    assert.deepEqual(sorted(rows, mode).map(r => r.id), [...ids], mode);
  assert.deepEqual(rows, original);
  assert.throws(() => sorted(rows, 'unknown'), /Unknown sort/);
});

test('new entries require real ordered dates, translations, search and valid inputs', () => {
  checkMetadata(manifest);
  for (const createdDate of [null, undefined, '', '2025-02-29', '2025-1-01', '2025-01-01T00:00:00Z', '2026-02-01'])
    assert.throws(() => checkMetadata({ ...manifest, createdDate }), /calendar dates/);
  for (const patch of [
    { updatedDate: null }, { updatedDate: '2025-02-29' }, { title: '' }, { ja: 'Sample' },
    { description: 'English' }, { descriptionEn: manifest.description }, { keywords: [] },
    { keywords: ['line', ' '] }, { inputs: [slot, slot] }, { inputs: [{ ...slot, geometry: 'pixel' }] },
    { params: [{ ...manifest.params[0], default: 100 }] },
  ]) assert.throws(() => checkMetadata({ ...manifest, ...patch }));
});

test('strict baseline rejects missing, duplicate, miscategorized and replacement IDs', () => {
  assert.throws(() => checkCollection([]), /Expected 120/);
  assert.throws(() => checkCollection([manifest, manifest]), /Duplicate/);
  const sizes = [15, 12, 11, 11, 12, 14, 10, 14, 10, 11];
  const categories = 'Brush Contours Fluid Growth Harmonics Offset Projection Spatial Tiling Voronoi'.split(' ');
  const fake = categories.flatMap((category, i) => Array.from({ length: sizes[i] },
    (_, j) => ({ category, id: 'fake-' + i + '-' + j })));
  assert.throws(() => checkCollection(fake), /Unexpected identity/);
  fake[0].category = 'Fluid';
  assert.throws(() => checkCollection(fake), /Brush count/);
});

test('only successfully rendered thumbnails count, exactly once per ID', () => {
  checkThumbnails(rows, [...expected.default].reverse());
  assert.throws(() => checkThumbnails(rows, [...'zanbl']), /Thumbnail/);
  assert.throws(() => checkThumbnails(rows, [...'zanbll']), /Thumbnail/);
});

test('examples must execute twice, draw something and agree', async () => {
  const drawLine = (ctx, draw) => { draw.line(ctx.gesture); };
  const sample = (run, patch = {}) => checkSample(manifest, async () => ({
    manifest, run, loadExample: async () => ({ background: '#eeeeee', layers: [], call, ...patch }),
  }));
  await sample(drawLine);
  await assert.rejects(sample(drawLine, { background: undefined }), /background/);
  await assert.rejects(sample(drawLine, { call: { ...call, params: {} } }));
  await assert.rejects(sample(() => {}), /empty output/);
  await assert.rejects(sample(() => { throw Error('execution failed'); }), /execution failed/);
  let width = 1;
  await assert.rejects(sample((ctx, draw) => draw.line(ctx.gesture, 0, width++)), /unstable output/);
});

test('year zero is invalid for writers and sorts with unknowns for readers', () => {
  const zero = '0000-01-01';
  assert.throws(() => checkMetadata({ ...manifest, createdDate: zero }), /calendar dates/);
  const mixed = [{}, { createdDate: zero, updatedDate: zero }, manifest, { updatedDate: null }];
  for (const mode of ['createdAsc', 'createdDesc', 'updatedAsc', 'updatedDesc'])
    assert.deepEqual(sorted(mixed, mode), [manifest, mixed[0], mixed[1], mixed[3]], mode);
});

test('resolved geometry distinguishes identical drawings and detects alternating loads', async () => {
  const row = { ...manifest, inputs: [{ ...slot, geometry: 'bounds' }] };
  const sample = left => checkSample(row, async () => ({
    manifest: row,
    run(ctx, draw) { draw.line(ctx.gesture); },
    loadExample: async () => ({
      background: '#eeeeee',
      layers: [{ type: 'text', id: 'one', box: [left(), 1, 20, 20] }],
      call: { ...call, refs: { source: ['one'] } },
    }),
  }));
  const original = await sample(() => 1);
  const shifted = await sample(() => 0);
  assert.equal(original.output, shifted.output);
  assert.notDeepEqual(original.input, shifted.input);
  let x = 1;
  await assert.rejects(sample(() => x--), /unstable example/);
});

test('the complete built catalog reproduces the initial examples', async () => {
  await validateCatalog(catalog, loadTool);
});

test('viewer date modes agree with the reader on mixed and integrated dates', () => {
  const mixed = [...rows, { id: 'zero', createdDate: '0000-01-01', updatedDate: '0000-01-01' }];
  for (const input of [mixed, catalog]) {
    for (const mode of Object.keys(expected))
      assert.deepEqual(viewerSorted(input, mode).map(r => r.id), sorted(input, mode).map(r => r.id), mode);
  }
});

test('viewer search finds each tool by bilingual metadata and every keyword', () => {
  for (const row of catalog) {
    for (const query of [row.id, row.title, row.ja, row.description, row.descriptionEn, ...row.keywords]) {
      const results = search(catalog, { query, category: row.category });
      assert(results.some(r => r.id === row.id), row.id + ' missing from search');
    }
  }
});
