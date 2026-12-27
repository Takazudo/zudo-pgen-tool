import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { defaultParams, run, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

// Historical path count, vertex count and SHA-256 of the ordered JSON result.
// The second digest covers the list of reference hashes in the variant order below.
const expected = [
  ['branch', 311, 1645,
    '0249c8e9e017d72df0f8333ba4880a7c3a18032d920a3b8611deecf2b77b9967',
    'd59b2dd6fdf919e2015fb3d565b5ded4b8067678d96d8922437e503ab218ef94'],
  ['dandelion', 518, 1834,
    '6b087fef864e0c7a91748a46b6f817ba4cf5f8873ad68cf4130b2ac17418bd09',
    '6a37ceac68f67306025cd52b035a93f5ee24c652385f8863a11042446141fcfe'],
  ['fern-study', 661, 2401,
    '3a07ef2b93e2c37fe2fe92828826d334f4c2581d71fda3fa03acb27b34ec4596',
    'b66fdf22937122074c6346bbfae5b804bea8942ed80337dbff0a4e3ea9aa6c2f'],
  ['firn', 486, 972,
    '47318ba6695a32bfec00a2b080139cf820dd3b76a33dc848690dbca21e2b1fe7',
    '8bd5b9673ac560b0c7fe2488965d66c57567501f93dfef1b3a0aeef77c24b834'],
  ['lotus-press', 192, 11712,
    'a5956e19deacb3d64627be69d7bc0ba73172196dfe1cbe058db85795de981681',
    '74bbb199055a0bfe265dadb24541070e8808b6495411253d372ddd9e5d07fb99'],
  ['nautilus', 131, 5151,
    '4881fc7892d00c5815a16faec396ba529b9b04bea618d5ff7128e32edf2cc824',
    '0e9d4b6f49b7a4d213e64943a0791f55db12b75c21808e5c61332691786ecef9'],
  ['night-garden', 129, 1536,
    'bb8cd9db4408a5fbbb22550d52f293d2c4253527d4b00ebe3cb9bc48de9f8624',
    'e2d0501a276753722d92a7d2fd3b1e9285724d9f622776b9ff17e851078f0f2b'],
  ['reef', 542, 7014,
    '754113c2fb358611b127ebe4f2fddeec053a7f486120eeb2b68b662735573ea9',
    '8df0f054667fbb3a9c8cdeb48aebd584c29e02bb47d2967be4436a35d743e4b6'],
  ['spring-vines', 51, 3711,
    '4c17daa74fb1240a57ca19380e7b3d4a115e0cfe58b24ead2cd2ea3f482e355b',
    'cdd53c4a62a5d5aa3480a5bd80bdd9fd66ef5e6d24465bd3cbe4f7744475f05e'],
  ['sun-core', 598, 2392,
    '09e195f8c99334067f27bdb419f147c45362341d3aaab779bc92750607cb12d6',
    'df27e323e8fd3f0e9c4f6806267924b6fa1f2c9646b89092cd022fe2cb7ba46e'],
  ['trellis', 191, 1406,
    '6ee7d5e6d6aba0ab9e1136caf2f9298055232b4f4fd71c595cd2af4543d1f2d1',
    'cea5196e6ad36cafb62a0a7aeecb6131e62d2bb18f407046ed6f7e36c224e96b'],
];
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('Growth owns exactly the canonical eleven IDs', () => {
  const growth = catalog.filter(m => m.category === 'Growth');
  assert.deepEqual(growth.map(m => m.id), expected.map(([id]) => id));
});

for (const [id, paths, vertices, hash, variants] of expected) {
  test(id + ' reproduces the complete sample and reference variants', async () => {
    const tool = await loadTool(id);
    const { manifest } = tool;
    const { layers, call } = await tool.loadExample();
    assert.deepEqual(call.params, defaultParams(manifest));
    assert.equal(manifest.createdDate, '2026-12-26');
    assert.equal(manifest.updatedDate, manifest.createdDate);
    assert.equal(manifest.version, id === 'branch' ? '0.1.0' : '0.2.0');
    const sample = run(tool, layers, call);
    assert.equal(sample.paths.length, paths);
    assert.equal(sample.paths.reduce((n, p) => n + p.points.length, 0), vertices);
    assert.equal(digest(sample), hash);
    assert.equal(digest(run(tool, layers, call)), hash);
    assert.equal(toDrawing(sample).commands.length, paths);

    const results = [];
    function verify(change, scene = layers) {
      const request = { ...call, ...change };
      const actual = digest(run(tool, scene, request));
      assert.equal(digest(run(tool, scene, request)), actual);
      results.push(actual);
      return actual;
    }
    for (const seed of [0, 0xffffffff]) {
      assert.equal(verify({ seed }) !== hash, manifest.seeded);
    }
    for (const field of manifest.params) {
      const extremes = field.type === 'number' ? [field.min, field.max] : [false, true];
      const set = value => ({ params: { ...call.params, [field.id]: value } });
      for (const value of extremes) verify(set(value));
      const bad = field.type === 'number' ? field.max + field.step : 1;
      assert.throws(() => run(tool, layers, { ...call, ...set(bad) }), { code: 'PARAMETER' });
    }

    const refs = { ...call.refs, avoid: ['mask'] };
    for (const box of [[360, 160, 690, 610], [620, 200, 730, 550]]) {
      verify({ refs }, [{ type: 'image', id: 'mask', box }]);
    }
    assert.equal(digest(results), variants);
    const mask = { id: 'mask', type: 'text', box: [0, 0, 1200, 800] };
    assert.equal(digest(run(tool, [...layers, mask], call)), hash);
    const blocked = { ...call, refs };
    assert.deepEqual(run(tool, [mask], blocked).paths, []);
    for (const change of [{ hidden: true }, { unsupported: true }, { opacity: 0 }, { box: [1, 2, 0, 3] }]) {
      assert.throws(() => run(tool, [{ ...mask, ...change }], blocked), { code: 'INELIGIBLE_LAYER' });
    }
    for (const scene of [[], [{ ...mask, deleted: true }]]) {
      assert.throws(() => run(tool, scene, blocked), { code: 'MISSING_LAYER' });
    }
    const gesture = call.gesture.length ? [] : [[10, 10]];
    assert.throws(() => run(tool, layers, { ...call, gesture }), { code: 'GESTURE' });
  });
}

test('Spring Vines follows only the first selected contour and honors its closing edge', async () => {
  const tool = await loadTool('spring-vines');
  const { call } = await tool.loadExample();
  const points = [[150, 150], [950, 150], [600, 600]];
  const other = { points: [[200, 300], [800, 300]], closed: false };
  const refs = { source: ['vine'], avoid: [] };
  for (const closed of [false, true]) {
    const layer = { type: 'group', id: 'vine', paths: [{ points, closed }, other] };
    const gesture = closed ? [...points, points[0]] : points;
    assert.deepEqual(run(tool, [layer], { ...call, refs }), run(tool, [], { ...call, gesture }));
    for (const patch of [{ hidden: true }, { paths: [] }, { type: 'text' }, { opacity: 0 }]) {
      assert.throws(() => run(tool, [{ ...layer, ...patch }], { ...call, refs }), { code: 'INELIGIBLE_LAYER' });
    }
    assert.throws(() => run(tool, [{ ...layer, deleted: true }], { ...call, refs }), { code: 'MISSING_LAYER' });
  }
});

test('Spring Vines rejects oversized sources, strokes, clipped fragments and off-range curls', async () => {
  const tool = await loadTool('spring-vines');
  const { call } = await tool.loadExample();
  const draw = points => run(tool, [{ type: 'path', id: 'vine', paths: [{ points, closed: false }] }],
    { ...call, refs: { source: ['vine'], avoid: [] } });
  const zigzag = (length, end) => Array.from({ length }, (_, i) => [i % 2 ? 100 : end, 300]);
  assert.throws(() => draw(zigzag(100_001, 200)), { code: 'INELIGIBLE_LAYER' });
  assert.throws(() => draw(zigzag(90_001, 200)), { code: 'LIMIT' });
  assert.throws(() => draw(zigzag(4_200, 1400)), { code: 'LIMIT' });
  assert.throws(() => draw([[200, 300], [50_001, 400]]), { code: 'LIMIT' });
  assert.throws(() => draw([[50_000, 300], [50_000, 500]]), { code: 'LIMIT' });
  assert.ok(draw([[300, 100], [900, 100]]).paths.length > 1);
});

test('Spring Vines preserves the middle curl when a stroke doubles back exactly', async () => {
  const tool = await loadTool('spring-vines');
  const { call } = await tool.loadExample();
  const gesture = [[0, 0], [1200, 800], [0, 0]];
  const request = { ...call, gesture, seed: 0, ink: ['#123456'], params: { n: 7, gap: 0 } };
  const result = run(tool, [], request);
  assert.equal(result.paths.length, 15);
  assert.equal(result.paths.reduce((sum, path) => sum + path.points.length, 0), 862);
  assert.equal(digest(result), '950d7c5fd38fd86d977f28df7f91b5c55b511b95af0937489badb4cbe277ddef');

  const layer = { id: 'fold', type: 'path', paths: [{ points: gesture, closed: false }] };
  const refs = { source: ['fold'], avoid: [] };
  assert.deepEqual(run(tool, [layer], { ...request, refs, gesture: [[0, 0], [1, 1]] }), result);
});
