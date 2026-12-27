import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { defaultParams, run, suggestRefs, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

// Counts and SHA-256 of the complete ordered path-group from the original examples.
// The SDK emits the same envelope and 0.001-unit coordinates, so no tolerance is needed.
const expected = {
  'atlas': [61, 7867, 'e3a0a8c439752b4fe6b65c31f4d9e2705a1fcd516ee7290357a4eabd840d2b0c'],
  'bore': [55, 215, '399a70fc040e637404397ec262981bee9e60a31c0ee332b0d055d32e6dddbcec'],
  'facet-cloud': [694, 1776, '2de444cb28940e065a46eaeb38fe26fcd4f240a7c963a4b5907bce07a1c071b8'],
  'half-turn': [43, 13373, 'a29d37afcd49a40f0b38b8e59648fcb47b7a9f6dacde7045cf1d85a6671ec7d3'],
  'helix-lift': [103, 412, '321fd9c6551df7fa14731ea4baaf6b09f3c64df8cd6abde6242b51c1a9eb59d4'],
  'lathe': [62, 8108, 'b88b710a7857c32e2939b854d3066b63c0d23930055526daa5431160555a3b47'],
  'origami-grid': [84, 168, '93a516896e81d848adeae6f872ac2a1137dca804af8038a06ea7bc28bf3856d0'],
  'torus-wire': [68, 7096, '294e3136b23c976cd13d5f0458bea74520ac0dc256b6fe018f4c5fbdc2af691e'],
  'twist-tower': [196, 392, '191c6b710d052e317f562a5cbda91e16a78bc88a7ba5d0ae2ac02ebf6d9916d1'],
  'undertow': [56, 9912, 'b1f1bec5bac4ab6d3d801997abfea1a33672604327e4fe0c2b260438d1bcc835'],
};

const hash = result => createHash('sha256').update(JSON.stringify(result)).digest('hex');
const vertices = result => result.paths.reduce((n, p) => n + p.points.length, 0);
const mask = { id: 'area', type: 'image', box: [452, 221, 647, 534] };
const refs = { avoid: [mask.id] };

test('Projection owns exactly the ten canonical entries', () => {
  assert.deepEqual(catalog.filter(m => m.category === 'Projection').map(m => m.id), Object.keys(expected));
});

for (const [id, [count, size, digest]] of Object.entries(expected)) {
  test(id + ' reproduces the original paths and Paper paint order', async () => {
    const tool = await loadTool(id);
    const { manifest } = tool;
    const { call, layers } = await tool.loadExample();
    assert.equal(manifest.version, '0.2.0');
    assert.equal(manifest.createdDate, '2026-12-26');
    assert.equal(manifest.updatedDate, manifest.createdDate);
    assert.equal(manifest.seeded, id === 'facet-cloud');
    assert.equal(manifest.gesture, ['bore', 'undertow'].includes(id) ? 'point' : 'run');
    assert.deepEqual(defaultParams(manifest), call.params);
    assert.ok([...manifest.params, ...manifest.inputs].every(field => field.labelEn));
    const result = run(tool, layers, call);
    assert.equal(result.paths.length, count);
    assert.equal(vertices(result), size);
    assert.equal(hash(result), digest);
    assert.equal(hash(run(tool, layers, call)), digest);
    const drawing = toDrawing(result);
    assert.equal(drawing.commands.length, count);
    drawing.commands.forEach((mark, i) => {
      const path = result.paths[i];
      assert.equal(mark.closed, path.closed);
      assert.equal(mark.ink, path.color);
      assert.equal(mark.fill, path.fill ? path.color : null);
      assert.equal(mark.stroke, path.fill ? 0 : path.width);
    });

    for (const seed of [0, 0xffffffff]) {
      const alternate = { ...call, seed };
      const first = hash(run(tool, layers, alternate));
      assert.equal(hash(run(tool, layers, alternate)), first);
      assert.equal(first !== digest, manifest.seeded);
    }
    if (manifest.gesture === 'point') {
      assert.notEqual(hash(run(tool, layers, { ...call, gesture: [[0, 0]] })), digest);
    }
    const gesture = manifest.gesture === 'point' ? [] : [[0, 0]];
    assert.throws(() => run(tool, layers, { ...call, gesture }), { code: 'GESTURE' });
  });

  test(id + ' honors parameter endpoints and rejects invalid steps', async () => {
    const tool = await loadTool(id);
    const { call } = await tool.loadExample();
    for (const { id: key, min, max, step } of tool.manifest.params) {
      const vary = value => run(tool, [mask], {
        ...call, refs: key === 'gap' ? refs : call.refs, params: { ...call.params, [key]: value },
      });
      const ends = [min, max].map(value => {
        const result = vary(value);
        assert.ok(result.paths.length > 0 && result.paths.length <= 1800);
        assert.ok(vertices(result) <= 90000);
        assert.equal(hash(vary(value)), hash(result));
        return hash(result);
      });
      assert.notEqual(ends[0], ends[1], key);
      for (const invalid of [min - step, max + step, min + step / 2]) {
        assert.throws(() => vary(invalid), { code: 'PARAMETER' });
      }
    }
  });

  test(id + ' only uses confirmed, current bounds', async () => {
    const tool = await loadTool(id);
    const { call } = await tool.loadExample();
    const text = { id: 'text', type: 'text', box: [0, 0, 1200, 800] };
    const selected = { ...call, refs };
    const scene = [text, mask];
    assert.deepEqual(suggestRefs(tool.manifest, scene), { avoid: ['text'] });
    assert.equal(hash(run(tool, scene, call)), digest);
    const clipped = hash(run(tool, scene, selected));
    assert.notEqual(clipped, digest);
    assert.equal(hash(run(tool, [mask], selected)), clipped);
    assert.deepEqual(run(tool, [{ ...mask, box: text.box }], selected).paths, []);
    for (const invalid of [{ hidden: true }, { opacity: 0 }, { unsupported: true },
      { box: [0, 0, NaN, 1] }, { box: [2, 3, 1, 4] }]) {
      assert.throws(() => run(tool, [{ ...mask, ...invalid }], selected), { code: 'INELIGIBLE_LAYER' });
    }
    for (const layers of [[], [{ ...mask, deleted: true }]]) {
      assert.throws(() => run(tool, layers, selected), { code: 'MISSING_LAYER' });
    }
    assert.throws(() => run(tool, scene, { ...call, refs: { avoid: [mask.id, mask.id] } }),
      { code: 'DUPLICATE_ID' });
  });
}

test('Projection handles 24 narrow exclusions at maximum density and stops at the path limit', async () => {
  const stripes = Array.from({ length: 24 }, (_, i) => ({
    id: 't' + i, type: 'text', box: [300 + 25 * i, 0, 301 + 25 * i, 800],
  }));
  const withinLimit = { 'facet-cloud': 1331, 'helix-lift': 2, 'torus-wire': 1597 };
  for (const id of Object.keys(expected)) {
    const tool = await loadTool(id);
    const { call } = await tool.loadExample();
    const n = tool.manifest.params.find(p => p.id === 'n').max;
    const invoke = () => run(tool, stripes, {
      ...call, refs: { avoid: stripes.map(s => s.id) }, params: { ...call.params, n, gap: 0 },
    });
    if (Object.hasOwn(withinLimit, id)) {
      assert.equal(invoke().paths.length, withinLimit[id]);
    } else {
      assert.throws(invoke, { code: 'LIMIT' }, id);
      assert.equal(hash(run(tool, [], call)), expected[id][2]);
    }
  }
});
