import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { run, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

// SHA-256 of the original JSON result, including ordered points, paint and loop state.
const expected = {
  'bent-borders': [508, 6858, '678a0dd62c57b551ba5536c9de5a89e13fc86d15324eff36b2577fabd6353e48'],
  'button-field': [226, 5332, '92cc5839132484bf7afb64ec2981fd532aa696dc46166b91b48868102211bbbf'],
  'cell-comb': [387, 774, '5465ad7768ee50f2886b0a0932c170a01e5edbf61d1511e5be7cc396abb50ff9'],
  'cells': [106, 466, '928d1ef73587c6b05fec6c6201ea9f6264e22a10cfce95bc116dbd1fee68efbe'],
  'delta-fan': [511, 2117, '197737cc3e6c2ca8ceaa7a99e73cd14d75d5eee134c1521cddbe897211adae03'],
  'fault-map': [126, 466, '1d73825e29b0c159a1078693f443f3e9785679a60b98cb4df56a635eb6630dad'],
  'honey-vault': [234, 1777, 'f6e540e1359395c89fd47ee4c5937aa825af42986a8972363f53a3350b06c530'],
  'iris-gate': [264, 1392, '2c52b11038d0aabca443444c8fbfa01a27b5b99afd542aada84c152db7ad0511'],
  'quilt-pins': [832, 8022, '56bb07c91f1d19c8ae02c3de953489297a724977f306cee6739dfdc94848e586'],
  'river-glass': [264, 792, 'd242f9958839d2540b1d317c8f8eb85b10ba371d88b8afc2696fdca71d54edd6'],
  'spun-pots': [22, 7348, 'c6f99472a4c2b8586161eb2cd734d3cd69fd1a88166b7b5a97ee75df852c3853'],
};

const digest = result => createHash('sha256').update(JSON.stringify(result)).digest('hex');
const countVertices = result => result.paths.reduce((n, p) => n + p.points.length, 0);

test('Voronoi has its eleven canonical IDs in order', () => {
  assert.deepEqual(catalog.filter(m => m.category === 'Voronoi').map(m => m.id), Object.keys(expected));
});

for (const [id, [paths, vertices, sha]] of Object.entries(expected)) {
  const tool = await loadTool(id);
  const { layers, call } = await tool.loadExample();
  const { manifest } = tool;

  test(id + ' reproduces ordered geometry and paint', () => {
    assert.equal(manifest.seeded, true);
    assert.equal(manifest.createdDate, '2026-12-26');
    assert.equal(manifest.updatedDate, '2026-12-26');
    assert.equal(manifest.version, id === 'cells' ? '0.1.0' : '0.2.0');
    const original = run(tool, layers, call);
    assert.equal(original.paths.length, paths);
    assert.equal(countVertices(original), vertices);
    assert.equal(digest(original), sha);
    assert.deepEqual(run(tool, layers, call), original);
    assert.equal(toDrawing(original).commands.length, paths);
    for (const seed of [0, 0xffffffff]) {
      const seeded = { ...call, seed };
      const changed = run(tool, layers, seeded);
      assert.notEqual(digest(changed), sha);
      assert.deepEqual(run(tool, layers, seeded), changed);
    }
  });

  test(id + ' checks each parameter endpoint and combined maximum', () => {
    const maximum = {};
    for (const p of manifest.params) {
      const values = p.type === 'boolean' ? [false, true] : [p.min, p.max];
      maximum[p.id] = values[1];
      for (const value of values) {
        const variant = { ...call, params: { ...call.params, [p.id]: value } };
        const result = run(tool, layers, variant);
        assert.ok(result.paths.length > 0);
        assert.deepEqual(run(tool, layers, variant), result);
        if (p.id !== 'gap' && value !== call.params[p.id]) assert.notEqual(digest(result), sha);
      }
      const invalid = p.type === 'boolean' ? 1 : p.max + p.step;
      assert.throws(() => run(tool, layers, {
        ...call, params: { ...call.params, [p.id]: invalid },
      }), { code: 'PARAMETER' });
    }
    const large = run(tool, layers, {
      ...call, frame: [4096, 4096], gesture: call.gesture.map(() => [2048, 2048]), params: maximum,
    });
    assert.ok(large.paths.length > 0 && large.paths.length <= 1800);
    assert.ok(countVertices(large) <= 90000);
    assert.equal(toDrawing(large).commands.length, large.paths.length);
    const small = { ...call, frame: [64, 64], gesture: call.gesture.map(() => [32, 32]) };
    if (id === 'fault-map' || id === 'iris-gate') {
      assert.throws(() => run(tool, layers, small), /Empty Voronoi cell/);
    } else {
      assert.ok(run(tool, layers, small).paths.length);
    }
  });

  test(id + ' respects only confirmed bounds and rechecks references', () => {
    const box = { id: 'block', type: 'text', box: [325, 245, 824, 569] };
    const scene = [...layers, box];
    assert.equal(digest(run(tool, scene, call)), sha);
    const exclude = { ...call, refs: { ...call.refs, avoid: [box.id] } };
    const clipped = digest(run(tool, scene, exclude));
    assert.notEqual(clipped, sha);
    const moved = [...layers, { ...box, box: [530, 100, 620, 700] }];
    assert.notEqual(digest(run(tool, moved, exclude)), clipped);
    assert.notEqual(digest(run(tool, scene, {
      ...exclude, params: { ...call.params, gap: 64 },
    })), clipped);

    assert.throws(() => run(tool, scene, {
      ...call, gesture: call.gesture.length ? [] : [[1, 1]],
    }), { code: 'GESTURE' });
    for (const slot of manifest.inputs) {
      const selected = { ...call, refs: { ...call.refs, [slot.id]: [box.id] } };
      for (const patch of [{ hidden: true }, { opacity: 0 }, { unsupported: true },
        { box: [0, 0, NaN, 2] }, { box: [15, 5, 0, 5] }]) {
        assert.throws(() => run(tool, [...layers, { ...box, ...patch }], selected),
          { code: 'INELIGIBLE_LAYER' });
      }
      assert.throws(() => run(tool, layers, selected), { code: 'MISSING_LAYER' });
      assert.throws(() => run(tool, [...layers, { ...box, deleted: true }], selected),
        { code: 'MISSING_LAYER' });
      assert.throws(() => run(tool, scene, {
        ...call, refs: { ...call.refs, [slot.id]: [box.id, box.id] },
      }), { code: 'DUPLICATE_ID' });
    }
  });

  if (manifest.gesture === 'point') test(id + ' follows the click', () => {
    const click = gesture => run(tool, layers, { ...call, gesture: [gesture] });
    assert.notEqual(digest(click([331, 242])), sha);
    if (id === 'iris-gate') assert.throws(() => click([0, 0]), /Empty Voronoi cell/);
    else assert.ok(click([0, 0]).paths.length);
  });

  if (id === 'cell-comb' || id === 'spun-pots') test(id + ' rejects excessive fragmentation', () => {
    const strips = Array.from({ length: 24 }, (_, i) => ({
      type: 'text', id: 'strip' + i, box: [20 + 50 * i, 0, 21 + 50 * i, 800],
    }));
    const density = id === 'cell-comb' ? { n: 80, teeth: 20 } : { n: 65, laps: 16 };
    assert.throws(() => run(tool, strips, {
      ...call, params: { ...density, gap: 0 }, refs: { avoid: strips.map(s => s.id) },
    }), { code: 'LIMIT' });
  });
}

test('cells uses the supplied centers and their order, including coincident sites', async () => {
  const tool = await loadTool('cells');
  const { layers, call } = await tool.loadExample();
  const withSource = source => run(tool, layers, { ...call, refs: { ...call.refs, source } });
  const [, , sha] = expected.cells;
  assert.notEqual(digest(withSource([])), sha);
  assert.notEqual(digest(withSource(call.refs.source.toReversed())), sha);
  const moved = layers.map((l, i) => i ? l : { ...l, box: [30, 70, 450, 350] });
  assert.notEqual(digest(run(tool, moved, call)), sha);
  const [x, y] = call.gesture[0];
  const same = [{ id: 'same', type: 'image', box: [x, y, x, y] }];
  const result = run(tool, same, { ...call, refs: { source: ['same'], avoid: [] } });
  assert.deepEqual(result.paths[0].points, result.paths[2].points);
  assert.notEqual(result.paths[0].color, result.paths[2].color);
});
