import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { resolve, run, suggestRefs } from '@takazudo/zudo-pgen-tool';
import { catalog, loadTool } from '../fixture-dist/catalog.js';
import { loadTool as loadProduct } from '@takazudo/zudo-pgen-tool/loaders';
import { catalog as products, fixtures } from '../dist/catalog.js';
import { compactStroke, date, encode, parseGesture, replay, search, shapes, sorted } from '../web/model.js';

test('date modes keep ties and unknowns in catalog order', () => {
  const rows = [
    ['z', '2024-02-29', '2026-02-01'], ['a', '2025-01-01', '2026-02-01'],
    ['c', null, '2025-02-29'], ['b', '2025-01-01', '2026-03-04'],
    ['d', '2025-04-31', undefined], ['e', '2024-12-31', '2025-09-09'],
  ].map(([id, createdDate, updatedDate]) => ({ id, createdDate, updatedDate }));
  for (const [mode, ids] of Object.entries({
    createdAsc: 'zeabcd', createdDesc: 'abezcd', updatedAsc: 'ezabcd',
    updatedDesc: 'bzaecd', default: 'zacbde',
  })) assert.equal(sorted(rows, mode).map(x => x.id).join(''), ids, mode);
  for (const invalid of ['0000-02-12', '2025-2-12', '2025-02-12T01:00Z', '', null]) {
    assert.equal(date(invalid), null);
  }
});

test('multiword title, description, category, keyword and gesture search across languages', () => {
  for (const query of ['年輪 boxes', 'ＲＩＮＧＳ 実行', 'fixture 見本 layer', '枠 RUN']) {
    assert.deepEqual(search(catalog, { query }).map(row => row.id), ['rings']);
  }
  assert.deepEqual(search(catalog, { category: 'Fixture B', gesture: 'point' }), []);
  assert.equal(search(catalog, { category: 'Fixture A', gesture: 'point' })[0].id, 'rays');
  assert.equal(search([{ ...catalog[0], category: 'Brush' }], { query: 'ブラシ' }).length, 1);
});

test('stroke cap retains endpoints and order', () => {
  const points = Array.from({ length: 900 }, (_, i) => [i, i]);
  const sampled = compactStroke(points);
  assert.equal(sampled.length, 256);
  assert.equal(sampled[0], points[0]);
  assert.equal(sampled.at(-1), points.at(-1));
  assert.ok(sampled.every(([x], i) => !i || x > sampled[i-1][0]));
});

test('links restore only valid versioned settings and distinct references', async () => {
  const tool = await loadTool('bridge');
  const example = await tool.loadExample();
  const state = replay(tool.manifest, example);
  state.call.seed = 0;
  state.call.params.bold = true;
  state.call.refs = { from: ['oval-b'], to: ['oval-a'], avoid: [] };
  const encoded = encode(state);
  assert.ok(!encoded.includes('background') && !encoded.includes('layers'));
  const restored = replay(tool.manifest, example, encoded);
  assert.deepEqual(restored.call, state.call);
  assert.notEqual(example.call.seed, 0);
  for (const invalid of [{ seed: -1 }, { version: '2.0.0' }, { gesture: [] },
    { refs: { from: ['oval-a'], to: ['oval-a'], avoid: [] } }]) {
    assert.throws(() => replay(tool.manifest, example, JSON.stringify({ ...JSON.parse(encoded), ...invalid })));
  }
});

test('viewer ships the original Tool, Paper and zudo-patterns notices separately', () => {
  const paper = createRequire(import.meta.resolve('@takazudo/zudo-pgen-tool')).resolve('@takazudo/zudo-pgen-paper');
  assert.deepEqual(readFileSync('dist/LICENSE.txt'), readFileSync('../../LICENSE'));
  assert.deepEqual(readFileSync('dist/paper/LICENSE.txt'), readFileSync(join(dirname(paper), '../LICENSE')));
  assert.deepEqual(readFileSync('dist/zudo-patterns-LICENSE.txt'), readFileSync('web/zudo-patterns-LICENSE.txt'));
});

test('product build excludes synthetic tools and exposes current examples and source', async () => {
  assert.equal(fixtures, false);
  assert.doesNotMatch(readFileSync('dist/catalog.js', 'utf8'), /Fixture A/);
  for (const row of products) {
    assert.ok(existsSync('dist/source/' + row.id + '.txt'));
    const tool = await loadProduct(row.id);
    const example = await tool.loadExample();
    assert.ok(run(tool, example.layers, example.call).paths.length);
  }
});

test('each fixture runs with real SDK and each manifest accepts generated reference layers', async () => {
  for (const row of [...catalog, ...products]) {
    const tool = await (catalog.includes(row) ? loadTool : loadProduct)(row.id);
    const state = await tool.loadExample();
    if (catalog.includes(row)) assert.ok(run(tool, state.layers, state.call).paths.length);
    state.layers = shapes(state.call.frame);
    state.call.refs = suggestRefs(row, state.layers);
    resolve(row, state.layers, state.call);
  }
});

test('coordinate entry accepts frame edges and precise pairs and rejects malformed or extra points', () => {
  const frame = [720, 480];
  const line = '0, 480\n720, 0';
  assert.deepEqual(parseGesture('.5, 1e-7', 'point', frame), [[.5, 1e-7]]);
  assert.deepEqual(parseGesture(line, 'drag', frame), [[0, 480], [720, 0]]);
  const stroke = Array(128).fill(line).join('\n');
  assert.equal(parseGesture(stroke, 'stroke', frame).length, 256);
  assert.equal(parseGesture(stroke + '\n1, 2', 'stroke', frame), null);
  for (const text of ['', '0,', ',0', '1,2,3', '1e999,2', '0, -1', '721, 0', '0, 481', line]) {
    assert.equal(parseGesture(text, 'point', frame), null);
  }
  assert.equal(parseGesture('1,2', 'stroke', frame), null);
  assert.equal(parseGesture('1,2', 'drag', frame), null);
});
