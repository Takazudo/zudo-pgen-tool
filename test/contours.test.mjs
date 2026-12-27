import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { run, suggestRefs, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

const digest = group => createHash('sha256').update(JSON.stringify(group)).digest('hex');

// Original path-group counts and SHA-256. The second digest covers the ordered
// list of hashes for both seeds, each parameter endpoint and a new exclusion.
const expected = {
  'cassini': [31, 4882,
    'e95099cf766f62e74162de7d8e43fbfc098d698ac1555425b83ce7e9133fcf3d',
    '89c6e8948660698b1f90817ecb1605d96684c49122419bc417326ee76bad8729'],
  'cubic-garden': [34, 6596,
    '573dcb671af7e6cd1b152e26446552b206bfad9968117d295ec398c32da4b10b',
    'b2a840e3ca1f3d31752e99ce0f5c6d2a00f344fcf236ee477ea580e805cf92eb'],
  'fringe-lines': [23, 3432,
    'b1e511312dd44c933f85949080c6b6c2f3d1593badb35a249ad8e8f79713b232',
    '9c48e96bb82684c58a123b64cc3d20e544f78ef2e26f1ec6cca1283e6b64e8b6'],
  'interference': [417, 11526,
    '3cc8200bbc8efbe4655b4d816665c2a215cabebfe9f3b31d532ae544c7c13d9e',
    '95ffec758ec8e2ddc162eb2bd4bd90ab1a2709a2a29833ab4e4e56c582010609'],
  'islands': [23, 2498,
    '736283055a54454fa0daba031b0f647776edb20434c49ddd89d455e425a7dc57',
    '4c6a80cfd4b73360e9ea18167165abf7c2383b01ee04bdce1eb905eb8d2122bb'],
  'liquid-checks': [118, 6039,
    '805f142aae1fb66c082ce3e3c8595c651f599aaaa73d138705249158b9fddb98',
    '654150d88b3c79f7e61684e6de50f802f6ed147ce81c0f628476e00521b9ed4b'],
  'neon-maze': [149, 7231,
    'a8a52fad4dd5b458af523a23ac55e3eda68ffc9ec656eab679c745b97eac63b0',
    '9c91a0b466b70787e2e9c6bd3e53ac81f04ded5dc0e583f87b2cf8050e1b5dfa'],
  'ripple-basin': [61, 4576,
    '2e935c8a1150cbb57535bcf99fa68f62cddc7757c9c4043f429804e1a903f05e',
    'bfdcee3c92d9ae559c20435bd33fe7c479bdaed2ac075ebc63c47c3537fe97a4'],
  'salt-flats': [177, 9926,
    '02826c7b68d3311da1f7a07d8976327138eaaabea76e2d469ca6ea9ba5b34664',
    'ccd5308be14cba336cede26ba66a03d6ad328f2a95d5a5490e1483104b42c475'],
  'terraced-peaks': [46, 5100,
    '68ca71f73328203bb23abdf204cfe3ba865d1cda4b6c3e4d83416cf7f4ec0a1b',
    '7787d8f1de4d8db4d11acb973f09b93ecd8d46cfbbca597b28345849268346dd'],
  'torus-cut': [49, 12759,
    '080630362bd2780f6cdf809ab4e1f60e7d5bbdc1150ff1107add83de7f272d57',
    '4e11f54940c9d3964082c926f1a03c2033c25d2f447c597faf391dfdf6e40760'],
  'weather-bands': [54, 4823,
    '31092c1528aa671b5c46853b9e1bd4189f2993af5f2bdd6009997601ba045061',
    '1d80864301504c03e2b80f1a32061de460e067226742bbafc6bffb048ca9157d'],
};

test('Contours owns exactly the twelve canonical entries', () => {
  const entries = catalog.filter(m => m.category === 'Contours');
  assert.deepEqual(entries.map(m => m.id), Object.keys(expected));
  for (const m of entries) {
    assert.equal(m.createdDate, '2026-12-26');
    assert.equal(m.updatedDate, m.createdDate);
    assert.equal(m.seeded, ['ripple-basin', 'terraced-peaks'].includes(m.id));
    assert.ok([...m.inputs, ...m.params].every(p => p.labelEn && p.label));
  }
});

for (const [id, [paths, vertices, exampleHash, variantHash]] of Object.entries(expected)) {
  test(id + ' reproduces paint order, geometry, seeds, endpoints and clipping', async () => {
    const tool = await loadTool(id);
    const { layers, call } = await tool.loadExample();
    const example = run(tool, layers, call);
    assert.equal(example.paths.length, paths);
    assert.equal(example.paths.reduce((sum, p) => sum + p.points.length, 0), vertices);
    assert.equal(digest(example), exampleHash);
    assert.deepEqual(run(tool, layers, call), example);
    assert.equal(toDrawing(example).commands.length, paths);

    const hashes = [];
    for (const seed of [0, 0xffffffff]) {
      const hash = digest(run(tool, layers, { ...call, seed }));
      assert.equal(hash !== exampleHash, tool.manifest.seeded);
      hashes.push(hash);
    }
    for (const { id: key, min, max, step } of tool.manifest.params) {
      const withValue = value => run(tool, layers, {
        ...call, params: { ...call.params, [key]: value },
      });
      hashes.push(digest(withValue(min)), digest(withValue(max)));
      assert.throws(() => withValue(max + step), { code: 'PARAMETER' });
      assert.throws(() => withValue(min + step / 2), { code: 'PARAMETER' });
    }

    const mask = { id: 'mask', type: 'image', box: [350, 330, 810, 520],
      get pixels() { assert.fail('Only bounds may be accessed'); } };
    const scene = [...layers, mask];
    assert.equal(digest(run(tool, scene, call)), exampleHash);
    const clipped = { ...call, refs: { ...call.refs, avoid: [mask.id] } };
    const clippedHash = digest(run(tool, scene, clipped));
    assert.notEqual(clippedHash, exampleHash);
    hashes.push(clippedHash);
    assert.equal(digest(hashes), variantHash);
    assert.throws(() => run(tool, layers, clipped), { code: 'MISSING_LAYER' });
    for (const change of [{ hidden: true }, { opacity: 0 }, { unsupported: true }, { box: [4, 3, 2, 1] },
      { deleted: true }]) {
      const invalid = [...layers, { id: mask.id, type: mask.type, box: mask.box, ...change }];
      assert.throws(() => run(tool, invalid, clipped),
        { code: change.deleted ? 'MISSING_LAYER' : 'INELIGIBLE_LAYER' });
    }
    assert.throws(() => run(tool, layers, { ...call, gesture: [...call.gesture, [0, 0]] }),
      { code: 'GESTURE' });
  });
}

test('Islands honors one confirmed source instead of automatically adding a second', async () => {
  const tool = await loadTool('islands');
  const { layers, call } = await tool.loadExample();
  assert.deepEqual(suggestRefs(tool.manifest, layers), call.refs);
  const single = { ...call, refs: { ...call.refs, source: ['edge-b'] } };
  const result = run(tool, layers, single);
  assert.equal(result.paths.length, 17);
  assert.deepEqual(run(tool, layers.filter(l => l.id !== 'edge-a'), single), result);
  const moved = layers.map(l => l.id === 'edge-b' ? { ...l, box: [10, 20, 80, 150] } : l);
  assert.notEqual(digest(run(tool, moved, single)), digest(result));
  for (const change of [{ deleted: true }, { hidden: true }, { box: undefined }]) {
    const invalid = layers.map(l => l.id === 'edge-b' ? { ...l, ...change } : l);
    assert.throws(() => run(tool, invalid, single),
      { code: change.deleted ? 'MISSING_LAYER' : 'INELIGIBLE_LAYER' });
  }
  assert.throws(() => run(tool, layers, { ...call, refs: { ...call.refs, source: [] } }),
    { code: 'REFERENCE_COUNT' });
  assert.throws(() => run(tool, layers, { ...call, refs: { ...call.refs, avoid: ['edge-b'] } }),
    { code: 'DUPLICATE_ID' });
});

test('Coincident Fringe Lines repeat the first ink at identical thresholds', async () => {
  const tool = await loadTool('fringe-lines');
  const { layers, call } = await tool.loadExample();
  const { paths } = run(tool, layers, { ...call, gesture: [[300, 300], [300, 300]] });
  assert.equal(paths.length, 414);
  assert.ok(paths.every(path => path.color === call.ink[0]));
});

test('Maximum frames respect grid and output limits independently', async () => {
  for (const id of Object.keys(expected)) {
    const tool = await loadTool(id);
    const { layers, call } = await tool.loadExample();
    const large = () => run(tool, layers, { ...call, frame: [4096, 4096] });
    if (id === 'islands') assert.equal(large().paths.length, 21);
    else assert.throws(large, { code: 'LIMIT' }, id);
  }
});

test('Clipping away every vertex still charges the work of tracing the lines', async () => {
  const mask = { id: 'cover', type: 'image', box: [0, 0, 4096, 4096] };
  for (const [id, lastSize, nextSize] of [['cassini', 2512, 2520], ['weather-bands', 3440, 3450]]) {
    const tool = await loadTool(id);
    const { call } = await tool.loadExample();
    const covered = size => run(tool, [mask], {
      ...call, frame: [size, size], refs: { avoid: [mask.id] },
    });
    assert.equal(covered(lastSize).paths.length, 0);
    assert.throws(() => covered(nextSize), { code: 'LIMIT' });
  }
});
