import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { defaultParams, run, suggestRefs, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Recorded from the original tools on Node 26.15.0. Hash the entire ordered result,
// including colors, widths, fill and closure flags. The second digest in each row
// covers the array of individual variant hashes in the order below.
const expected = {
  'arc-switch': [576, 13248,
    '61b7e65a68a3c6b1b76e2e4cc5ee2185f08917d676de238616fc8e9c76bf791c',
    '7516d1c07ee23aa6e3f50109ce43dd6d35e8515aa6981e44fa3782287cade534'],
  'diagonal-press': [432, 918,
    '1e9d2084a693d9d904d13fde2c4649e4086f9e9c627e514fd238bd1e48256201',
    '97618854f0820267eccd86657f8e549115b3a28bdf6407eb7e343af8af8c0ed8'],
  'hex-relay': [344, 1178,
    '95ff86837072cb34238fb3f7819ccbeed372345995e9394e6d4e68564068fd05',
    'a5081e5257426f7d62aeca60589f3f7f3b6f7252b4d18e16c24f997cf8989d85'],
  'hourglass': [252, 756,
    '05ff6c803e42d30726aae7140058bb3ece3859b6c69fc75b72d52d61dcb54696',
    'd40be912fb3e96432d1ace073481ab2a695c4b2b68b7c21fb1055c360e91d6ba'],
  'knotted-tiles': [18, 3618,
    '9f98033220a147540c663cab7d26bfbb37a45f382051e8b1754098b773963067',
    '80c5bac61e3e49c961dbc487efbc613003d202ae43dfb153c96a8ca2c5b8f486'],
  'op-blocks': [251, 974,
    '12ae1d48da611bac2f20829779834bf4e4802d7c824760e61ccf0d3b9e070ee2',
    '7001f667828ae0f90b30041b25884e798dc52cd7a63dbea80232a734c522027c'],
  'phase-clock': [270, 3375,
    'a4e01339db0cda48c9e68ea465c0fca639a0df4a9402fa03a0f2330fd495da45',
    '11fa22b291ff27b4438e3d21ccc9c38ee992eface5f421e599b9359d55fea41d'],
  'rattan': [775, 3100,
    '883d321e1b39faa6c4cd57ffebf95282e6f1a0299465ede9c265dbc389dd1291',
    '3d099f1d28fc22c666bb5dfd6d8ab185b002490d5c8a8f5c4b8f4327b41db91c'],
  'stairs': [400, 1200,
    '3c73622802bb98637f1d6220c960cee718e3556246480b5009d697a05ab1dc2b',
    '6ffd0ae9c42b3a7c47dbfc721d82aee93409fe2f811195571152c8afb81bf507'],
  'wave-fan': [473, 15059,
    '18c61da6e476f29c2fc16f78bdffb697cd6a5c13989da4e730c56df7c663f128',
    '127db72bf01c7cdc637cae7b8336a1231707774e92db9358e420d7bf0479b0f7'],
};

test('Tiling contains the ten canonical IDs in order', () => {
  assert.deepEqual(catalog.filter(m => m.category === 'Tiling').map(m => m.id), Object.keys(expected));
});

const box = { id: 'title', type: 'text', box: [285, 215, 760, 509] };
const refs = { avoid: ['title'] };

for (const [id, [paths, vertices, sampleHash, variantHash]] of Object.entries(expected)) {
  test(id + ' reproduces the sample, parameters, seeds, frame, gesture and exclusions', async () => {
    const tool = await loadTool(id);
    const { manifest } = tool;
    const { layers, call } = await tool.loadExample();
    assert.deepEqual(layers, []);
    assert.deepEqual(call.params, defaultParams(manifest));
    assert.deepEqual(call.refs, { avoid: [] });
    assert.equal(manifest.createdDate, '2026-12-26');
    assert.equal(manifest.updatedDate, manifest.createdDate);
    assert.equal(manifest.version, '0.2.0');
    assert.deepEqual(suggestRefs(manifest, [box]), refs);
    const result = run(tool, layers, call);
    assert.equal(result.paths.length, paths);
    assert.equal(result.paths.reduce((sum, p) => sum + p.points.length, 0), vertices);
    assert.equal(digest(result), sampleHash);
    assert.deepEqual(run(tool, layers, call), result);
    assert.equal(toDrawing(result).commands.length, paths);

    function replay(change, scene = []) {
      const input = { ...call, ...change };
      const hash = digest(run(tool, scene, input));
      assert.equal(digest(run(tool, scene, input)), hash);
      return hash;
    }
    const [control] = manifest.params;
    const adjust = value => ({ ...call.params, [control.id]: value });
    const variants = [
      replay({ seed: 0 }), replay({ seed: 0xffffffff }), replay({ ink: ['#352101'] }),
      replay({ params: adjust(control.min) }), replay({ params: adjust(control.max) }),
      replay({ params: { ...call.params, gap: 0 }, refs }, [box]),
      replay({ params: { ...call.params, gap: 64 }, refs }, [box]),
      replay({ refs }, [{ ...box, box: [165, 5, 310, 720] }]),
      replay({ refs }, [box]), replay({ frame: [957, 681] }),
    ];
    if (manifest.gesture === 'point') {
      variants.push(replay({ gesture: [[1200, 800]] }), replay({ gesture: [[80, 75]] }));
    }
    assert.equal(digest(variants), variantHash);
    assert.equal(variants[0] !== sampleHash, manifest.seeded);
    assert.equal(replay({}, [box]), sampleHash);
    assert.equal(replay({ refs }, [{ ...box, box: [0, 0, 1200, 800] }]),
      digest({ type: 'path-group', paths: [] }));

    const dense = { ...call, frame: [4096, 4096],
      params: adjust(control.id === 'n' ? control.max : control.min) };
    if (['diagonal-press', 'hourglass', 'knotted-tiles', 'stairs'].includes(id)) {
      const large = run(tool, [], dense);
      assert.equal(digest(large), variants[4]);
    } else {
      assert.throws(() => run(tool, [], dense), { code: 'LIMIT' });
    }
    if (id === 'phase-clock') {
      assert.throws(() => run(tool, [], { ...call, frame: [64, 64], gesture: [[0, 0]] }), { code: 'LIMIT' });
    }
  });

  test(id + ' rejects invalid references, controls and gestures', async () => {
    const tool = await loadTool(id);
    const { call } = await tool.loadExample();
    const selected = { ...call, refs };
    for (const state of [{ hidden: true }, { opacity: 0 }, { unsupported: true }, { box: [1, 2, 0, 5] }]) {
      const layer = { ...box, ...state };
      assert.deepEqual(suggestRefs(tool.manifest, [layer]), { avoid: [] });
      assert.throws(() => run(tool, [layer], selected), { code: 'INELIGIBLE_LAYER' });
    }
    for (const layers of [[], [{ ...box, deleted: true }]]) {
      assert.throws(() => run(tool, layers, selected), { code: 'MISSING_LAYER' });
    }
    assert.throws(() => run(tool, [box], { ...call, refs: { avoid: ['title', 'title'] } }),
      { code: 'DUPLICATE_ID' });
    assert.throws(() => run(tool, [box], { ...call, refs: { avoid: Array(25).fill('title') } }),
      { code: 'REFERENCE_COUNT' });
    for (const p of tool.manifest.params) {
      for (const value of [p.min - 1, p.max + 1, p.min + 0.5, NaN]) {
        const params = { ...call.params, [p.id]: value };
        assert.throws(() => run(tool, [], { ...call, params }), { code: 'PARAMETER' });
      }
    }
    const gesture = call.gesture.length ? [] : [[0, 0]];
    assert.throws(() => run(tool, [], { ...call, gesture }), { code: 'GESTURE' });
  });
}

test('Arc Switch enforces its computation budget even when every arc is excluded', async () => {
  const tool = await loadTool('arc-switch');
  const { call } = await tool.loadExample();
  const layers = [{ ...box, box: [0, 0, 72, 1516] }];
  const params = { ...call.params, n: 18 };
  // Four units per tile. Row 380 crosses the original budget.
  assert.throws(() => run(tool, layers, { ...call, frame: [72, 1516], params, refs }), { code: 'LIMIT' });
});

// The SDK admits values within 1e-6 of a step. The original tools use the
// unrounded value for spacing but visit only complete columns. Each digest
// covers the five ordered result hashes from the original tools.
const nearStep = {
  'arc-switch': '6008a06e17afe36d50ca2f6551ab41e6df992689c4709a5dac24df767d04a2b7',
  'diagonal-press': '4594e6f29ea7a209995a0748c9a8a00afb0b976260af9c6c09b95322100c11b3',
  'hourglass': 'da1721e9957fa0127cf524d25f3bdb9c928f50dd351bc4321f027657ee647994',
  'knotted-tiles': '6bda1ee4a414ef22247f9159fc64489cdbcbeb186c7c707fff449d078a5c5a85',
  'phase-clock': '6b3177b8e8856ba042e99ebfd178e9019eff38789ad313a52f547f5c7d6c7afe',
  'stairs': 'bf30a3e5ac0b71eb443dc633007613709cb22d478cb83d8d4b90cd7036d48ad5',
};

for (const [id, expectedHash] of Object.entries(nearStep)) {
  test(id + ' preserves spacing and truncates near-step column counts', async () => {
    const tool = await loadTool(id);
    const { call, layers } = await tool.loadExample();
    const hashes = [-1e-14, -5e-7, 0, 1e-14, 5e-7].map(delta => {
      const params = { ...call.params, n: call.params.n + delta };
      return digest(run(tool, layers, { ...call, params }));
    });
    assert.equal(digest(hashes), expectedHash);
  });
}

test('Arc Switch charges only visited columns against the computation budget', async () => {
  const tool = await loadTool('arc-switch');
  const { call } = await tool.loadExample();
  const layers = [{ ...box, box: [0, 0, 72, 1520] }];
  const params = { ...call.params, n: 17.9999995 };
  const result = run(tool, layers, { ...call, frame: [72, 1520], params, refs });
  assert.deepEqual(result.paths, []);
});
