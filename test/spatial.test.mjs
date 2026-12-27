import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { run, suggestRefs, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
// Original counts, complete ordered result digest, and digest of the ordered
// variant hashes below. Both engines round to 0.001 so no tolerance is needed.
const expected = {
  'circuit': [114, 1948,
    '4bb41401204d0a98ab9dc7d243934553c1ea4920360794c3bf354764ca65bc84',
    '8f7a5fb2c279fb813e575cdc6ee2d1fe8b6eb2c3a9a3cef65065f161ed5b4f71'],
  'city-hops': [198, 614,
    '9ef8ea2b38a6e35a6c28d0aaa070eae1dcb086f0a47cfb6ac76e080ed27235ff',
    '7079242b1abcf86f83f58b4a9d9ec4bf45f25dc75df9c99afa84fc2ec60e3ad5'],
  'ferries': [226, 4633,
    'fba9af29e4ed18a8c445e6dd1a675c7f706ab9636abbec6c99a41b33858dcde5',
    '91b7d1bb5358365202270df801ff083c79c4e60a8cf44b84ec8c358cde3badf9'],
  'gravity-web': [510, 9180,
    'f6db2cb165a0710226e4cf448bf22e4f0849f53e54c36865bcd553ed16517acd',
    '2a08bec205dfadd32415bff5ae48f8270a76f651ae8061db761143dae44ccbe9'],
  'island-bridges': [148, 1260,
    '0500cf9e557d4422c289cf703c740690392467e99e8e0006f1b8deb9f10b7006',
    '2aa1ea18095837bf598a3fa2d041bd4db5050aa9d20805dcf2e71f957ccf98ac'],
  'loom': [151, 5255,
    'de087e702bea35c94bdf59fcc31a5af96999a6d23cefe4ecbb9d29d99b8bec5c',
    '162627c52b6b47027d300581c64e7bf7a9f860d38ea82104c37441922ee2efc8'],
  'mirror-neighbors': [304, 608,
    'c9de963a5ba08193ed2949619e177841f89f075ca166cdd691b7d9a50064a3f3',
    'bb488a823689059f81344394121874303f753c1f6d5a3cd5708912f2710db334'],
  'orbital-bonds': [208, 6621,
    'd75046ebb91c844ccdd34c432a4f38091d62b66e4028dc3cee2c5585313e15b8',
    '515c463753eb559ce3e72970efe1fce12441ef4e97e0ecec0f8fb5813cd2ea18'],
  'pack': [242, 9328,
    '6e7bdfd37d614e919490cb253ad3d541aa88647f24b146579833b2e33573ecaa',
    '5257a7ef7885439cdb6fcda316f55ae0f87673ca01cb4c7f4d901a82aa4cd459'],
  'pearl-chains': [470, 9144,
    '5ebec6911df7c32f3ecaf5a939497d87a7e145884fc5d87db726cf61f0ad5911',
    '68c22a0f42f9aee8983c65f26953bc66452170b13fd925213a3264a6bef79735'],
  'pollen-drift': [1028, 10794,
    '308d38ad105d0428dd240b7c865c46daf6745d96e94b0db97abf2babc1057bae',
    '4e95141f609bea485e1afd34735ec49201b6f3b716205ab86d40b59c90498e9d'],
  'rain': [266, 532,
    '4cee2de77ee682c839e315fcc3e22862faf4b01a1b52c521ae9b9a3e1a66abf5',
    'e4b3b81c4833cfc317b21117d8244ab6ae2223aadc32631c4762a3fb4935c7e0'],
  'star-charts': [370, 4004,
    '0bb6af26ab4cc5f5dc8be2c0bdfd2a2164166c942fb8216a436feae33296301b',
    'f76fbf9bea7833b1be1d9c4ab407b693a43c05c651f89e626de4cf698ccef566'],
  'zip-tooth': [451, 1804,
    'fab7c817ac809af439cca28bf129d2d22af597ecabf024b839720928b6ce113f',
    'b92d6de7a1b5780753107c24d81cb85fb09bb8664c038b302920b68409990ad0'],
};

test('Spatial has exactly its canonical IDs, including the four earlier tools', () => {
  const ids = catalog.filter(m => m.category === 'Spatial').map(m => m.id);
  assert.deepEqual(ids, Object.keys(expected));
});

for (const [id, [paths, vertices, baseline, variants]] of Object.entries(expected)) {
  test('Spatial / ' + id, async () => {
    const tool = await loadTool(id);
    const { manifest } = tool;
    const { layers, call } = await tool.loadExample();
    assert.deepEqual(suggestRefs(manifest, layers), call.refs);
    assert.equal(manifest.createdDate, '2026-12-26');
    assert.equal(manifest.updatedDate, manifest.createdDate);
    const result = run(tool, layers, call);
    assert.equal(result.paths.length, paths);
    assert.equal(result.paths.reduce((n, p) => n + p.points.length, 0), vertices);
    assert.equal(hash(result), baseline);
    assert.deepEqual(run(tool, layers, call), result);
    assert.equal(toDrawing(result).commands.length, paths);

    const fingerprints = [];
    const compare = (changes, scene = layers) => {
      const invocation = { ...call, ...changes };
      const digest = hash(run(tool, scene, invocation));
      assert.equal(hash(run(tool, scene, invocation)), digest);
      fingerprints.push(digest);
      return digest;
    };
    for (const seed of [0, 0xffffffff]) {
      assert.equal(compare({ seed }) !== baseline, manifest.seeded);
    }

    const mask = { id: 'mask', type: 'image', box: [300, 180, 800, 540] };
    const masked = { ...call, refs: { ...call.refs, avoid: [mask.id] } };
    const scene = [...layers, mask];
    const withMask = compare(masked, scene);
    const without = compare({ refs: { ...call.refs, avoid: [] } });
    assert.notEqual(withMask, without);
    assert.equal(hash(run(tool, scene, call)), baseline);
    assert.throws(() => run(tool, layers, masked), { code: 'MISSING_LAYER' });
    for (const change of [{ hidden: true }, { opacity: 0 }, { unsupported: true }, { box: [1, 1, 0, 0] }]) {
      assert.throws(() => run(tool, [...layers, { ...mask, ...change }], masked), { code: 'INELIGIBLE_LAYER' });
    }
    assert.throws(() => run(tool, [...layers, { ...mask, deleted: true }], masked), { code: 'MISSING_LAYER' });
    assert.throws(() => run(tool, layers, { ...call, gesture: [[-1, 0]] }), { code: 'GESTURE' });
    if (call.gesture.length) {
      assert.notEqual(compare({ gesture: call.gesture.map((_, i) => [20 + 1160 * i, 20]) }), baseline);
    }

    for (const p of manifest.params) {
      const values = p.options ?? (p.type === 'number' ? [p.min, p.max] : [!p.default]);
      for (const value of values) compare({ params: { ...call.params, [p.id]: value } });
      const params = { ...call.params, [p.id]: p.type === 'number' ? p.max + p.step : null };
      assert.throws(() => run(tool, layers, { ...call, params }), { code: 'PARAMETER' });
    }
    assert.equal(hash(fingerprints), variants);
  });
}

test('Circuit stops at the SDK output limit on a dense full-size frame', async () => {
  const tool = await loadTool('circuit');
  const { layers, call } = await tool.loadExample();
  const params = { ...call.params, grid: 14 };
  assert.throws(() => run(tool, layers, { ...call, frame: [4096, 4096], params }), { code: 'LIMIT' });
});

test('Loom honors confirmed roles, path visibility and the combined vertex budget', async () => {
  const tool = await loadTool('loom');
  const { layers, call } = await tool.loadExample();
  const { from, to, avoid } = call.refs;
  const swap = { ...call, refs: { from: to, to: from, avoid } };
  assert.notEqual(hash(run(tool, layers, swap)), expected.loom[2]);
  const [first, second, ...rest] = layers;
  assert.throws(() => run(tool, [{ ...first, hidden: true }, second, ...rest], call),
    { code: 'INELIGIBLE_LAYER' });
  assert.throws(() => run(tool, layers, { ...call, refs: { from, to: from, avoid } }),
    { code: 'DUPLICATE_ID' });
  const long = (layer, length) => ({
    ...layer, paths: [{ closed: false, points: Array.from({ length }, (_, i) => [i % 1000, 300]) }],
  });
  assert.throws(() => run(tool, [long(first, 50000), long(second, 50001), ...rest], call),
    { code: 'LIMIT' });
});
