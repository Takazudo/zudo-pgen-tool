import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { defaultParams, run, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

// Reference path and vertex counts, SHA-256 of the complete example, then SHA-256 of
// the ordered list of parameter endpoint hashes. All digests cover UTF-8 JSON.stringify.
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const expected = {
  'crossfade': [82, 16431,
    'b7ccd54e69b70d4cf52f9b5000cf7bad62a4f2b8aa58c5380bf8e885570d5097',
    '4222c1bdfffbe2cbae0c7248c5fd0a7c56a1ef7fa0389c790eb2b3ba76125623'],
  'guilloche': [16, 9696,
    '11dc2f21f05df8d87e1828ebb11854f2d2a9f10acae57105f34a05fe7f940762',
    '1d808cada1947b95ff0283e0185e6da683b26e44ef92442a23c82f8c589720b2'],
  'harp': [188, 11092,
    '21af310c7f5057114d145633c16c39d344e0020def2cbb2e06da0d8fefd668df',
    '8c216dcb5d92d1be44a20362fb2b8573698b5f239442486383d8260e9aea20d0'],
  'metronome': [48, 11568,
    'b880ba4ee540971d696639e830e318460336adf7a91e8c1af954b58f36e21eef',
    '0f53cba26b0a5d490bce355245b75f3bd056fdbe0b87472f1cf877e5c2ead057'],
  'mod-table': [298, 596,
    '1f7ffe0b6e7b7d0e9b150cf4c63d62544c332c75d3b43b84b696be7c59077d30',
    'fce7928203263a1bf4ce4c87e83d22d9b1c8246ff6ea8ec2b6b7744619385242'],
  'orbit': [52, 3094,
    'd0b012aac7fc18be3bd9239a59b2e8f376b9d688515bafb1d019e53cdc917609',
    'ca6df8cea064729584b76f766e24738827e5d138150ff8833bfa4053b6fd2a0c'],
  'orrery': [126, 504,
    '162fa0207bca89720ed31376d1abe0624ae071775b2d4dd8cd5e5f527a354a93',
    '603954a5cdf20610cdaf135e19471e72877d8333bbe09c8aa6752c7780bf6f1c'],
  'phase-lock': [23, 14743,
    '781e8553652a9bc17bc46b343da8f8f4e55100fe5fc181552d3b83fb6f263358',
    '1f9a7a2b13d42eb2ab31aa77716c343a0ee1416589209d73ef100db3137dc4ac'],
  'pulse-tiles': [690, 13800,
    'ee6b02c281f2c6beb479a5fb0d80643140a5780f068654e581e3181c70dac8a3',
    'c9721a2e9911ec8d264f210709de9e65fee6e830a87bc01c0b509d3e325ae09d'],
  'rose-lattice': [44, 23804,
    'd7cd6984265a099c099599cec945bdab2d610f663d367ab8800ae5ebcb0eaa61',
    'aafab2526558854cc8548c8c95d4ebe43a6a517ff49a5b2e01dbba0d4cf770b2'],
  'twin-focus': [180, 13352,
    'dddc53adc3ac53710f02533b04f64635a71a882c1b453ef0a57d500d05ede252',
    'b478e5e698d908df3caa0a52a9aba3e9ef7e7e4b50fbd39d1141487fafdb5a4f'],
  'vinyl': [27, 12987,
    'f7d08eb24e411481ae7da6fbd4ef596680d708e724d21a77eb7aed34d82c3ed1',
    'a46a520d6e39689b282e6e16bd743b3027a04efaf65aafa6836b47ebb6e011e6'],
};

test('Harmonics contains exactly its canonical entries', () => {
  assert.deepEqual(catalog.filter(m => m.category === 'Harmonics').map(m => m.id), Object.keys(expected));
});

for (const [id, [paths, vertices, hash, endpoints]] of Object.entries(expected)) {
  test(id + ' reproduces the original example, seed behavior and parameter limits', async () => {
    const tool = await loadTool(id);
    const { manifest } = tool;
    const { layers, call } = await tool.loadExample();
    const evaluate = changes => run(tool, layers, { ...call, ...changes });
    assert.deepEqual(call.params, defaultParams(manifest));
    assert.equal(manifest.seeded, id === 'orbit');
    // First documented collection inclusion, with no later revision recorded.
    assert.equal(manifest.createdDate, '2026-12-26');
    assert.equal(manifest.updatedDate, manifest.createdDate);
    for (const field of [...manifest.inputs, ...manifest.params]) assert.ok(field.labelEn);

    const result = evaluate();
    assert.equal(result.paths.length, paths);
    assert.equal(result.paths.reduce((n, path) => n + path.points.length, 0), vertices);
    assert.equal(toDrawing(result).commands.length, paths);
    assert.equal(digest(result), hash);
    assert.equal(digest(evaluate()), hash);

    for (const seed of [0, 0xffffffff]) {
      const alternate = digest(evaluate({ seed }));
      assert.equal(digest(evaluate({ seed })), alternate);
      assert.equal(alternate !== hash, manifest.seeded);
    }
    assert.throws(() => evaluate({ gesture: [[0, 0], [0, 0], [0, 0]] }), { code: 'GESTURE' });
    if (call.gesture.length) {
      const gesture = call.gesture.map(([x, y]) => [x + 35, y - 17]);
      // Orbit depends on drag direction, independent of the drag's absolute position.
      assert.equal(digest(evaluate({ gesture })) === hash, id === 'orbit');
    }

    const hashes = [];
    for (const p of manifest.params) {
      const change = value => evaluate({ params: { ...call.params, [p.id]: value } });
      for (const value of p.options ?? [p.min, p.max]) hashes.push(digest(change(value)));
      const invalid = p.options ? ['invalid'] : [p.min - p.step, p.max + p.step, p.min + p.step / 2];
      for (const value of invalid) assert.throws(() => change(value), { code: 'PARAMETER' });
    }
    assert.equal(digest(hashes), endpoints);
  });

  test(id + ' only uses explicitly selected, eligible bounds', async () => {
    const tool = await loadTool(id);
    const { layers, call } = await tool.loadExample();
    const mask = { id: 'mask', type: 'image', box: [420, 260, 810, 540] };
    const scene = [...layers, mask];
    assert.equal(digest(run(tool, scene, call)), hash);
    const masked = { ...call, refs: { ...call.refs, avoid: [mask.id] } };
    if (!tool.manifest.inputs.length) {
      assert.throws(() => run(tool, scene, masked), { code: 'CALL' });
      return;
    }
    const render = gap => digest(run(tool, scene, { ...masked, params: { ...call.params, gap } }));
    assert.notEqual(render(0), hash);
    assert.notEqual(render(0), render(64));
    assert.throws(() => run(tool, layers, masked), { code: 'MISSING_LAYER' });
    for (const state of [{ hidden: true }, { unsupported: true }, { opacity: 0 },
      { deleted: true }, { box: [0, 0, -1, 1] }]) {
      assert.throws(() => run(tool, [...layers, { ...mask, ...state }], masked),
        { code: state.deleted ? 'MISSING_LAYER' : 'INELIGIBLE_LAYER' });
    }
  });
}

test('Orbit follows selected source order and consumes a marker per ring', async () => {
  const tool = await loadTool('orbit');
  const { layers, call } = await tool.loadExample();
  const select = (source, avoid = []) => run(tool, layers, { ...call, refs: { source, avoid } });
  const [a, b] = call.refs.source;
  assert.notEqual(digest(select([a, b])), digest(select([b, a])));
  assert.throws(() => select([]), { code: 'REFERENCE_COUNT' });
  assert.throws(() => select([a], [a]), { code: 'DUPLICATE_ID' });
  assert.throws(() => select(['missing']), { code: 'MISSING_LAYER' });
  for (const state of [{ hidden: true }, { unsupported: true }, { opacity: 0 }, { deleted: true }]) {
    const changed = layers.map(l => l.id === a ? { ...l, ...state } : l);
    assert.throws(() => run(tool, changed, call),
      { code: state.deleted ? 'MISSING_LAYER' : 'INELIGIBLE_LAYER' });
  }
  const sources = Array.from({ length: 10 }, (_, i) =>
    ({ id: 's' + i, type: 'group', box: [500, 500, 700, 700] }));
  const full = {
    ...call, frame: [4096, 4096], params: { rings: 32, size: 390, gap: 0, tilt: 30 },
    refs: { source: sources.map(s => s.id), avoid: [] },
  };
  const { paths } = run(tool, sources, full);
  assert.equal(paths.length, 640);
  paths.forEach((p, i) => {
    assert.equal(p.fill, i % 2 === 1);
    assert.equal(p.points.length, p.fill ? 22 : 97);
  });
  assert.notDeepEqual(paths[1].points, paths[65].points);
});

test('Pulse Tiles respects grid and output limits before and after clipping', async () => {
  const tool = await loadTool('pulse-tiles');
  const { call } = await tool.loadExample();
  const render = (frame, n, layers = []) => run(tool, layers, {
    ...call, frame, gesture: [[32, 32]], params: { ...call.params, n },
    refs: { avoid: layers.map(l => l.id) },
  });
  assert.equal(render([1200, 1200], 30).paths.length, 1800);
  assert.throws(() => render([1200, 1200], 31), { code: 'LIMIT' });
  const cover = [{ id: 'all', type: 'image', box: [0, 0, 4096, 4096] }];
  assert.equal(render([1200, 1200], 36, cover).paths.length, 0);
  assert.throws(() => render([360, 1600], 36, cover), { code: 'LIMIT' });
  assert.throws(() => render([90, 3010], 9, cover), { code: 'LIMIT' });
});
