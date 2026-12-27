import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { run, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

// Original ordered path-group counts and whole-result SHA-256 on Node 26.15.0.
const expected = {
  'brush-echo': [406, 4462, '5756f8b9f11655ef5177688ab065da59e876de746c4715bb115a5d676f830c47'],
  'cable-wrap': [49, 516, 'ce01c848d6f66b878db1404ebf1076ee6b6c3f81dc5b75e682ea56b49e8a6bab'],
  'echo': [25, 2775, '224ae73e81b717c25f5f4f1ce12aa57861f9e6553cb75c696d1a4150e9f142c1'],
  'fins': [99, 246, '03384cae4fe2423caf5842f23665f617ea8506cc2f1eb0b14757a79dfe247521'],
  'frilled-edge': [13, 5528, '903a762503d0d67e5e88c55ca9ad04bdf456a7ed87759020260d989b4036b328'],
  'hatch': [138, 276, '2255efdcc6868241b66659a44b56c5ff3dd87f8d8f47e03f3c7f7c54185f4c3d'],
  'pull': [19, 2646, '2d969997e1c1927a1a2a67aa5b8f8d2e626ec2cd3b1630439e1191878135b809'],
  'reed-organ': [194, 1940, 'bec42721616765b3908ca7b3eb12cde9767f21739100d250f529e0839acc650d'],
  'scales': [182, 4186, '6b4dc6ac5bba8546cd00326a00f54cacfae58e8f6a757ae6b484c1b6763fe206'],
  'spool': [17, 6307, '17001e2eb6226260e3c1555630f5c324e2800a17051fddde167add54b90c30d8'],
  'stitch': [98, 3675, 'e43dfff82ed756987bf25e57b925743c108249e9856548acc201a06374199dc8'],
  'strata': [29, 3216, '6038a888d88ee579586d7cc14f75a4c7935e742cf3505beab6f7e757b878eb5c'],
  'tatami': [36, 144, '8adffbffc4b8f9ef42641d48ec06a185954990ce5688f2badccaf50e94ca93d7'],
  'viaduct': [72, 1818, 'b2393df72caa7f48fc4f2c324f2eb551ae726f2c3cd56e09ea8c4d116cea65c9'],
};
const digest = result => createHash('sha256').update(JSON.stringify(result)).digest('hex');

test('canonical Offset membership and inclusion dates', () => {
  const entries = catalog.filter(m => m.category === 'Offset');
  assert.deepEqual(entries.map(m => m.id), Object.keys(expected));
  for (const m of entries) {
    assert.equal(m.createdDate, '2026-12-26');
    assert.equal(m.updatedDate, m.createdDate);
    for (const f of [...m.inputs, ...m.params]) assert.ok(f.labelEn);
    assert.equal(m.seeded, ['brush-echo', 'fins', 'reed-organ'].includes(m.id));
  }
});

const contour = {
  id: 'guide', type: 'group',
  paths: [{ closed: true, points: [[150, 331], [190, 100], [502, 290], [635, 136],
    [924, 419], [905, 600], [749, 421]] }],
};

for (const [id, [count, vertices, hash]] of Object.entries(expected)) {
  test(id + ' reproduces the sample and respects the seed and parameter ranges', async () => {
    const tool = await loadTool(id);
    const { layers, call } = await tool.loadExample();
    const execute = overrides => run(tool, layers, { ...call, ...overrides });
    for (let pass = 0; pass < 2; pass++) {
      const result = execute({});
      assert.equal(result.paths.length, count);
      assert.equal(result.paths.reduce((n, p) => n + p.points.length, 0), vertices);
      assert.equal(digest(result), hash);
      assert.equal(toDrawing(result).commands.length, count);
    }
    for (const seed of [0, 0xffffffff]) {
      const alternate = digest(execute({ seed }));
      assert.equal(alternate, digest(execute({ seed })));
      assert.equal(alternate !== hash, tool.manifest.seeded);
    }
    for (const p of tool.manifest.params) {
      const params = value => ({ ...call.params, [p.id]: value });
      for (const end of p.type === 'number' ? [p.min, p.max] : [false, true]) {
        const result = execute({ params: params(end) });
        assert.ok(result.paths.length > 0);
        assert.equal(digest(execute({ params: params(end) })), digest(result));
      }
      const invalid = p.type === 'number' ? p.max + p.step : 1;
      assert.throws(() => execute({ params: params(invalid) }), { code: 'PARAMETER' });
    }
    const gesture = call.gesture.length ? [] : [[25, 50]];
    assert.throws(() => execute({ gesture }), { code: 'GESTURE' });
  });

  test(id + ' follows confirmed sources and exclusions only', async () => {
    const tool = await loadTool(id);
    const { call } = await tool.loadExample();
    const refs = { source: ['guide'], avoid: [] };
    const invoke = (layers, changes) => run(tool, layers, { ...call, refs, ...changes });
    const result = invoke([contour]);
    assert.ok(result.paths.length);
    assert.notEqual(digest(result), hash);
    const cover = { id: 'cover', type: 'text', box: [0, 0, ...call.frame] };
    assert.deepEqual(invoke([cover, contour]), result);
    assert.deepEqual(invoke([cover, contour], { refs: { ...refs, avoid: ['cover'] } }).paths, []);
    if (tool.manifest.gesture === 'stroke') {
      assert.deepEqual(invoke([contour], { gesture: [[22, 55], [80, 64]] }), result);
      const fallback = { refs: { source: [], avoid: [] } };
      assert.equal(digest(invoke([contour], fallback)), hash);
    } else {
      assert.throws(() => invoke([], { refs: { ...refs, source: [] } }), { code: 'REFERENCE_COUNT' });
    }
    assert.throws(() => invoke([]), { code: 'MISSING_LAYER' });
    assert.throws(() => invoke([{ ...contour, deleted: true }]), { code: 'MISSING_LAYER' });
    for (const changed of [{ hidden: true }, { unsupported: true }, { opacity: 0 },
      { paths: [{ closed: true, points: [[0, 0], [1, 1], [NaN, 1]] }] }]) {
      assert.throws(() => invoke([{ ...contour, ...changed }]), { code: 'INELIGIBLE_LAYER' });
    }
  });
}

test('hatch pairs crossings of a concave loop and ignores open contours', async () => {
  const tool = await loadTool('hatch');
  const { call } = await tool.loadExample();
  const closed = { closed: true, points: [[10, 10], [60, 10], [60, 30], [45, 30],
    [45, 20], [25, 20], [25, 30], [10, 30]] };
  const open = { ...closed, closed: false };
  const hatch = paths => run(tool, [{ ...contour, paths }], {
    ...call, refs: { source: ['guide'], avoid: [] },
    params: { angle: 0, step: 10, gap: 0, cross: false },
  });
  assert.throws(() => hatch([open]), { code: 'INELIGIBLE_LAYER' });
  assert.deepEqual(hatch([open, closed]).paths.map(p => p.points), [
    [[10, 15], [60, 15]], [[10, 25], [25, 25]], [[45, 25], [60, 25]],
  ]);
});

test('large groups thin predictably and output overflow fails atomically', async () => {
  for (const id of ['echo', 'pull', 'stitch', 'hatch']) {
    const tool = await loadTool(id);
    const { call } = await tool.loadExample();
    const invoke = paths => run(tool, [{ ...contour, paths }], {
      ...call, refs: { source: ['guide'], avoid: [] },
    });
    const small = { closed: true, points: [[402, 200], [425, 212], [401, 233]] };
    const large = Array(33000).fill(small);
    const cap = { echo: 22, pull: 20, stitch: 24, hatch: 72 }[id];
    assert.deepEqual(invoke(large), invoke(large.slice(0, cap)));
    assert.throws(() => invoke(Array(33334).fill(small)), { code: 'INELIGIBLE_LAYER' });
    if (id === 'hatch') {
      assert.throws(() => invoke(Array(72).fill(contour.paths[0])), { code: 'LIMIT' });
      assert.ok(invoke([small]).paths.length);
    }
  }
});
