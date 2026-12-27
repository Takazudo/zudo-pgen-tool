import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { defaultParams, run, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

// Counts and SHA-256 of the complete ordered example result, followed by
// SHA-256 of the ordered list of result digests from the original cases below.
const expected = {
  'bow-chain': [48, 2208,
    'd289dc3a2b0d661bc0874cf176d8e304b7e34558216d81ff44ecde6b7e538ec6',
    'c688eb245e40c66da363c776c0229218e8ebea2441f731cc996241e7359deb81'],
  'braid': [170, 5435,
    '05ae058d094c63fc25b14d18dff49a31e6e2627d85e88542fe258329935b2e89',
    'f85ff57df8b8bd387225088359f26f629acfcf962fa65732c90278803145e5dd'],
  'fan-stroke': [299, 871,
    'b3f637f58be1315d40d56be90b5b7a16a6d03bf4e2572428d6e89308c2317564',
    'b8853f9f680e5c67789b9063f15be63ff18920e9dd8ea53da5b6cc1d05b91c97'],
  'fire-trail': [414, 4140,
    'f24ec467bbb895751dbbf24fa4d7ac5cfe519b9dcaf3887fd064d594d29c3a76',
    '34f0c0e1f19bf7eaab00b26ff51c7e3709f784ed3cd630be7fca135ecf836dad'],
  'fray': [265, 8124,
    '24479e5dd5b928d1ad586324b808a72fa7129e51db6ff87ffc1a2ea73313aad8',
    '4be6d5f270ab3945dc58efbc26ea60c6920b491d49fbdbc7a67314b8b281e0d8'],
  'kaleido': [28, 2736,
    '8bf16f24510cc3d94ef039365dcad192cb6af435d9352dd16bb60ca7dcafd252',
    '2e622b8e45152868f170c64c24d914c5e1d912d5b9538370f935670786c8af8c'],
  'kite-string': [34, 606,
    'cbbdb687da7f397ead48c5a211df8fc69f9bc82fe808e919636d0104bf064d5b',
    'e573d2ffa08a8db11121c03f162630d572cef764f0d5eb1fbe010b93b0e4c74e'],
  'murmur': [269, 807,
    'ce9ccc0db7919d0be6a21dd6856fba75bc12fbc0aeeed6a52b27d60eeecc0c13',
    '881ad4c9e496aa50c151f72ca1fe2d0c2d6dbfe25c17f831f25c563e1fcf5799'],
  'ruler': [168, 701,
    'f6778dcc7952ee067dc7e18fcb5c3acf867c131a40762693de0952c4e64e720d',
    'd7a93aef1193cc2f0136b41f6861942d2964099d4cbfd0fc443632e83d22a087'],
  'shatter': [409, 1227,
    'a748fd37961fa00bd1418652cd95fc4c094f6b0aced324f7e8a81fd82096d5a7',
    'dee23315fa412ded4bc5a73fb43fd7916a74579dd5b31680d26d6c6b92e11300'],
  'signal-flags': [49, 511,
    '16a89b8abf91a8db519efd3d25fcd918f6d918b0ae1bca44aa07c633993134f6',
    '545310b0bfc643c25b8c99e2c9f7890fca91df7b4b608bae4e39e9325ce366c5'],
  'spark': [231, 1848,
    '34987fa3fb79109836aa01c1561b5fd235110535edce40e1dbe6c502d221e2eb',
    'd8db71c0f9907cd690b04f27c512701c4580a8c14b47573784a3ac412c332b0f'],
  'spatter': [782, 14076,
    '60d653224abf1805faeeaa0d1907974fbcf78f75980e94ec0790ffc663487a88',
    'ecf4f662be6ac9926560bbd9d1e86d1a12499abdf41a05aa72dac0c5eeca864b'],
  'split-ends': [90, 12690,
    '2ae6cf86371ae0bbce9f5124c93825648f7db2a66995a515b9f95a46938f5272',
    'f707209bd6d0ac75aa6c38c7d2afcd62ee0b4ca029c9e90ca3a3e5b967463cde'],
  'split-nib': [558, 2232,
    '644335828d861a5d4c9d940ab0f84bddc60785c25717dd8331e53c3a99ff7dbd',
    'cbfd4b9b5924c4d627ea16866a12a434c43e3369703a70f446889342c3fe9166'],
};
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('Brush has exactly the 15 canonical entries in order', () => {
  const brush = catalog.filter(m => m.category === 'Brush');
  assert.deepEqual(brush.map(m => m.id), Object.keys(expected));
  for (const m of brush) {
    assert.equal(m.createdDate, '2026-12-26');
    assert.equal(m.updatedDate, m.createdDate);
    assert.ok([...m.inputs, ...m.params].every(p => p.labelEn));
    assert.ok(m.keywords.some(k => /[a-z]/i.test(k)));
    assert.ok(m.keywords.some(k => /[ぁ-んァ-ヶ一-龯]/.test(k)));
  }
});

const source = { id: 'changed', type: 'path',
  paths: [{ closed: true, points: [[187, 148], [630, 682], [1053, 243]] }] };
const mask = { id: 'mask', type: 'text', box: [240, 290, 730, 515] };
const many = { id: 'many', type: 'group', paths: Array.from({ length: 11 }, (_, i) =>
  ({ closed: false, points: [[100, 60 + i * 56], [800, 109 + i * 56]] })) };

function choices(param) {
  if (param.type === 'boolean') return [true, false];
  if (param.type === 'enum') return param.options;
  return [param.min, param.max];
}

for (const [id, [pathCount, vertexCount, original, suite]] of Object.entries(expected)) {
  test('Brush replay and variations / ' + id, async () => {
    const tool = await loadTool(id);
    const { layers, call } = await tool.loadExample();
    const scene = [...layers, source, mask, many];
    const hashes = [];
    function check(variant, input = scene) {
      const result = run(tool, input, variant);
      const hash = digest(result);
      assert.equal(digest(run(tool, input, variant)), hash);
      hashes.push(hash);
      assert.ok(result.paths.length <= 1800);
      assert.ok(result.paths.reduce((n, p) => n + p.points.length, 0) <= 90000);
      return result;
    }
    const base = check(call, layers);
    assert.equal(base.paths.length, pathCount);
    assert.equal(base.paths.reduce((n, p) => n + p.points.length, 0), vertexCount);
    assert.equal(hashes[0], original);
    assert.equal(toDrawing(base).commands.length, pathCount);

    for (const seed of [0, 0xffffffff]) {
      check({ ...call, seed });
      assert.equal(hashes.at(-1) !== original, tool.manifest.seeded);
    }
    for (const param of tool.manifest.params) {
      for (const value of choices(param)) {
        check({ ...call, params: { ...call.params, [param.id]: value } });
      }
      const invalid = param.type === 'number' ? param.max + param.step : 'unknown';
      assert.throws(() => run(tool, layers, {
        ...call, params: { ...call.params, [param.id]: invalid },
      }), { code: 'PARAMETER' });
    }
    if (call.refs.source) check({ ...call, refs: { ...call.refs, source: [source.id] } });
    if (call.refs.avoid) check({ ...call, refs: { ...call.refs, avoid: [mask.id] } });
    check({ ...call, gesture: [[113, 252], [982, 532]] });
    if (id === 'split-nib') check({ ...call, refs: { ...call.refs, source: [many.id] } });
    assert.equal(digest(hashes), suite);

    // Extra layers, including matching text boxes, must never become implicit inputs.
    assert.equal(digest(run(tool, scene, call)), original);
    assert.throws(() => run(tool, layers, { ...call, gesture: [[10, 10]] }), { code: 'GESTURE' });
    for (const slot of tool.manifest.inputs) {
      const layer = slot.id === 'avoid' ? mask : source;
      const variant = { ...call, refs: { ...call.refs, [slot.id]: [layer.id] } };
      const execute = patch => run(tool, [...layers, { ...layer, ...patch }], variant);
      assert.throws(() => run(tool, layers, variant), { code: 'MISSING_LAYER' });
      assert.throws(() => execute({ deleted: true }), { code: 'MISSING_LAYER' });
      for (const patch of [{ hidden: true }, { opacity: 0 }, { unsupported: true },
        slot.id === 'avoid' ? { box: [5, 5, 0, 0] } : { paths: [] }]) {
        assert.throws(() => execute(patch), { code: 'INELIGIBLE_LAYER' });
      }
      if (slot.min) {
        assert.throws(() => run(tool, scene, { ...call, refs: { ...call.refs, [slot.id]: [] } }),
          { code: 'REFERENCE_COUNT' });
      }
    }
  });
}

test('Brush limits apply to large confirmed sources and clipped output', async () => {
  const nib = await loadTool('split-nib');
  const { call } = await nib.loadExample();
  const large = { id: 'large', type: 'path', paths: [{ closed: false,
    points: Array.from({ length: 100_000 }, (_, i) => [100 + i / 100, 350]) }] };
  const refs = { source: [large.id], avoid: [] };
  assert.equal(run(nib, [large], { ...call, refs }).paths.length, 558);
  assert.throws(() => run(nib, [large, source], {
    ...call, refs: { ...refs, source: [large.id, source.id] },
  }), { code: 'LIMIT' });

  const ruler = await loadTool('ruler');
  const sample = await ruler.loadExample();
  // Repeatedly crossing a confirmed exclusion splits the baseline into >1,800 pieces.
  const zigzag = { id: 'zigzag', type: 'path', paths: [{ closed: false,
    points: Array.from({ length: 4000 }, (_, i) => [i % 2 ? 950 : 120, 430]) }] };
  assert.throws(() => run(ruler, [zigzag, mask], {
    ...sample.call, refs: { source: [zigzag.id], avoid: [mask.id] },
  }), { code: 'LIMIT' });
});

// A change in the arithmetic order can flip the normal at a reversal or
// nudge a flag across a half-thousandth boundary before SDK quantization.
const reversal = y => [[300, y], [600, y], [300, y]];
const precisionCases = [
  ['ruler', reversal(400), 'df3699b4b79274a5f27d71b677ab2d2a2d2a4bdc7015347e775bfe556a738885'],
  ['braid', reversal(400), '8b5f32db23ad55197134002cf7210c09f99c4333f5883bcdfdb14b01c0d16ecc'],
  ['fan-stroke', reversal(400), '6f23b721f8ba226aacb0db8a5186d7606f465d3e6212db94b45e1106ee29b666'],
  ['fan-stroke', reversal(100), '447d3943167ff962acbc4b53b60d7ffd33615ab58d69ea800f67c1bc8226b81a'],
  ['kite-string', reversal(400), '534a3d1f13fd1d9fef9ad611cd70b5523f8c9adc5e228cc7f1855ffb1804b21f'],
  ['signal-flags', [[100, 60], [800, 109]], 'a225bdfcdadc0e2c0303e0f6ff1ba856ac76f585cae2f8de2429bc22f15dc07e'],
];

for (const [id, points, original] of precisionCases) {
  for (const mode of id === 'braid' ? ['gesture'] : ['gesture', 'reference']) {
    test('Brush interpolation / ' + id + ' / y=' + points[0][1] + ' / ' + mode, async () => {
      const tool = await loadTool(id);
      const { call } = await tool.loadExample();
      const refs = Object.fromEntries(tool.manifest.inputs.map(slot => [slot.id, []]));
      const layers = [];
      if (mode === 'reference') {
        refs.source = ['rail'];
        layers.push({ id: 'rail', type: 'path', paths: [{ closed: false, points }] });
      }
      const variant = {
        ...call, seed: 42, frame: [1200, 800], params: defaultParams(tool.manifest), refs,
        gesture: mode === 'reference' ? [[100, 100], [200, 200]] : points,
      };
      const result = run(tool, layers, variant);
      if (id === 'ruler') assert.deepEqual(result.paths[84].points.at(-1), [600, 324.96]);
      if (id === 'fan-stroke' && points[0][1] === 100) assert.equal(result.paths.length, 304);
      if (id === 'signal-flags') assert.equal(result.paths[23].points[2][0], 447.813);
      assert.equal(digest(result), original);
      assert.equal(digest(run(tool, layers, variant)), original);
    });
  }
}

test('Brush interpolation handles stationary and repeated endpoint samples', async () => {
  const tool = await loadTool('ruler');
  const { call } = await tool.loadExample();
  const draw = gesture => run(tool, [], { ...call, gesture });
  const a = [300, 400], b = [600, 400];
  assert.deepEqual(draw([a, a, b, b]), draw([a, b]));
  const stationary = draw([a, a, a]);
  assert.deepEqual(stationary.paths[0].points, [a, [300, 512]]);
  assert.deepEqual(draw([a, a]), stationary);
});
