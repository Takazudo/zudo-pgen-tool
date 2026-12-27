import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { run, suggestRefs, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

// Original path count, vertex count, full example SHA-256, and digest of the
// ordered variant hashes below. Hash the complete result including paint order,
// widths, colors, closures, fills and coordinates, with no additional rounding.
const expected = {
  'eddy-loom': [64, 5025,
    'f151cea874bd45ced4dfd2e962d9a6cdecc8824e49ca42ef4fca26a22796c5b0',
    'c22047a15157a207d1d8fb2f6dc8c3e2c6e4102988c638e8b3a9ecc3eb3fb0a9'],
  'ink-wake': [84, 14253,
    '45d47347a810f593eca635b001eeefa29402123a94f419a9f7fe939d29511eee',
    '8d5e16bdc51eea8c4e4507de369692354c9509f42afba240ce1ea5589b21a951'],
  'kelp-rise': [43, 6149,
    'ea6fe526f127f4e7fd7fb2423e3124f662c7f2f9f4a200e692ca10b4ab68b377',
    '96d7f09d37de2eec9abc480fce3668c921cf7333002b465194a73956fe5c1ab9'],
  'magnetic-sand': [1050, 2100,
    'd1beb229a9ccf5c8c485a69854efcc9b20aa1367af0a8a4fd51decad03263726',
    'a93f8c9bbbe25d52f8af12d65cb8fa3570c2a941d30b6fe3cfe7ca610cb4c14b'],
  'plankton': [741, 11332,
    '3f01d65f15044426f1cdb393ac11940cc2e422d9046610254e35f1e2b580ff94',
    '4a7d71ae206031965819f096552aa36a3fcb0ecfd661c2a3de5d5c35170e8dc9'],
  'pulse-dye': [23, 3159,
    'a07829dacbc0c2598025f578971c17854aca8b4e1156d73b812afb6b3a6c5fdc',
    'a69cb6bc814e3a0e7fab5ff729883ff17a51beb3e9c0e6e949aea7d1db0b375d'],
  'salt-current': [112, 17355,
    '2d5735cb21588fcc0c3caa1ad948e527727ba9f7008b1de44281fa7d629b16b0',
    '85ad9cd2eeb015b3de0948eebde9628671a4c676eef845bc3ef79bebe98a7517'],
  'storm-eyes': [113, 10634,
    '5bcaf38982ae443262aab5cc220f1f69918d877222f810822c2f7e970a2fbb6f',
    'd129210040362bb8035eb7bde1220562907343bec993f98a8fae2ebe67680088'],
  'tide': [189, 2211,
    '690cd749fb97a352ce832c905400731b291117bf265d402f55bd02a05d0ba037',
    '56290c88338084065e5678e192383ec81308af02afbe882e82ea14b148b32284'],
  'turbine': [90, 8083,
    '55252feeeeb0b7b18c269666f34ea4a10b0c597ef4437b7340241859939a186c',
    'a580980ffdc0b5cb0266daeeb42bd74946d835df04bcaef7fb0cfb0c7e1de584'],
  'weather-vane': [615, 1815,
    'a1a90cf6607cb0de425b9d6653a89307abc0cd20d64e56d6909900e10a1d3be1',
    'b2fe83fef2f8598be905a9d1954f602176c65523efb9841a87ee1316808dd4e1'],
};
const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const ids = Object.keys(expected);
const mask = { id: 'mask', type: 'image', box: [376, 165, 823, 612] };
const refs = { avoid: [mask.id] };

test('Fluid includes the eleven canonical tools in catalog order', () => {
  assert.deepEqual(catalog.filter(m => m.category === 'Fluid').map(m => m.id), ids);
});

for (const id of ids) {
  test(id + ' preserves the example and the original variations', async () => {
    const tool = await loadTool(id);
    const { manifest } = tool;
    const { layers, call } = await tool.loadExample();
    const [paths, vertices, digest, variants] = expected[id];
    const result = run(tool, layers, call);
    assert.equal(result.paths.length, paths);
    assert.equal(result.paths.reduce((sum, path) => sum + path.points.length, 0), vertices);
    assert.equal(toDrawing(result).commands.length, paths);
    assert.equal(hash(result), digest);
    assert.equal(hash(run(tool, layers, call)), digest);
    assert.deepEqual(suggestRefs(manifest, layers), call.refs);
    assert.equal(manifest.createdDate, '2026-12-26');
    assert.equal(manifest.updatedDate, manifest.createdDate);
    assert.equal(manifest.version, id === 'tide' ? '0.1.0' : '0.2.0');
    assert.ok([...manifest.params, ...manifest.inputs].every(field => field.labelEn));

    const hashes = [];
    function record(update, scene = layers) {
      const output = run(tool, scene, { ...call, ...update });
      const digest = hash(output);
      hashes.push(digest);
      return digest;
    }
    for (const seed of [0, 0xffffffff]) {
      assert.equal(record({ seed }) !== digest, manifest.seeded);
    }
    const masked = record({ refs }, [mask]);
    assert.notEqual(masked, record({ refs }, [{ ...mask, box: [30, 40, 500, 710] }]));
    if (call.gesture.length) record({ gesture: call.gesture.map((_, i) => [600 * i, 800 - 800 * i]) });
    for (const p of manifest.params) {
      for (const value of [p.min, p.max]) record({ params: { ...call.params, [p.id]: value } });
      assert.throws(() => run(tool, layers, {
        ...call, params: { ...call.params, [p.id]: p.max + p.step },
      }), { code: 'PARAMETER' });
    }
    for (const end of ['min', 'max']) {
      record({ params: Object.fromEntries(manifest.params.map(p => [p.id, p[end]])) });
    }
    assert.equal(hash(hashes), variants);
  });

  test(id + ' only uses confirmed boxes and rejects stale or unsuitable references', async () => {
    const tool = await loadTool(id);
    const { call } = await tool.loadExample();
    const selected = { ...call, refs };
    const whole = { ...mask, box: [0, 0, ...call.frame] };
    assert.equal(run(tool, [whole], selected).paths.length, 0);
    const empty = { ...call, refs: { avoid: [] } };
    const unmasked = run(tool, [], empty);
    assert.ok(unmasked.paths.length > 0);
    assert.equal(hash(run(tool, [whole], empty)), hash(unmasked));
    for (const flags of [{ hidden: true }, { opacity: 0 }, { unsupported: true }, { box: [2, 0, 1, 1] }]) {
      assert.throws(() => run(tool, [{ ...mask, ...flags }], selected), { code: 'INELIGIBLE_LAYER' });
    }
    for (const layers of [[], [{ ...mask, deleted: true }]]) {
      assert.throws(() => run(tool, layers, selected), { code: 'MISSING_LAYER' });
    }
    assert.throws(() => run(tool, [mask], {
      ...call, refs: { avoid: [mask.id, mask.id] },
    }), { code: 'DUPLICATE_ID' });
    assert.throws(() => run(tool, [mask], {
      ...call, refs: { avoid: Array(25).fill(mask.id) },
    }), { code: 'REFERENCE_COUNT' });
  });
}

test('Weather Vane enforces the original grid budget and SDK path budget independently', async () => {
  const tool = await loadTool('weather-vane');
  const { call } = await tool.loadExample();
  const params = { ...call.params, pitch: 25 };
  const cover = { ...mask, box: [0, 0, 4096, 4096] };
  // 80 × 50 cells are permitted when clipping keeps the output within limits.
  const grid = { ...call, frame: [2000, 1250], params };
  assert.equal(run(tool, [cover], { ...grid, refs }).paths.length, 0);
  assert.throws(() => run(tool, [], grid), { code: 'LIMIT', message: /Output path/ });
  assert.throws(() => run(tool, [cover], {
    ...grid, frame: [4096, 4096], refs,
  }), { code: 'LIMIT', message: /4000 cells/ });
});
