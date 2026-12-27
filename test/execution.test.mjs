import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { manifest, call } from './fixtures.mjs';

test('seed zero, immutable calls, quantization, paint order and Paper rendering', () => {
  const before = structuredClone(call);
  const tool = { manifest, run(ctx, draw) {
    assert.equal(ctx.random(), 0.23606797284446657);
    const triangle = [[15.0012, 10], [15.0013, 10], [20, 20], [30, 10]];
    draw.line(ctx.gesture, -1, ctx.params.size);
    draw.fill(triangle);
    draw.loop(triangle, 3, 4);
    draw.line([[5, 5], [5, 5]]);
    ctx.params.size = 2;
    ctx.gesture[0][0] = 100;
  } };
  const result = run(tool, [], call);
  assert.deepEqual(call, before);
  assert.deepEqual(run(tool, [], call), result);
  const points = [[15.001, 10], [20, 20], [30, 10]];
  assert.deepEqual(result, { type: 'path-group', paths: [
    { points: call.gesture, color: '#aabbcc', width: 1, fill: false, closed: false },
    { points, color: '#123456', width: 1, fill: true, closed: true },
    { points, color: '#aabbcc', width: 4, fill: false, closed: true },
  ] });
  const drawing = toDrawing(result);
  assert.equal(drawing.version, 1);
  assert.deepEqual(drawing.commands.map(p => [p.type, p.closed, p.stroke, p.fill]), [
    ['path', false, 1, null], ['path', true, 0, '#123456'], ['path', true, 4, null],
  ]);
});

test('Paper clips strokes to the frame and padded obstacles, rejects intersecting fills', () => {
  const inputs = [{ id: 'avoid', label: '枠', geometry: 'bounds', select: 'text', min: 0, max: 1 }];
  const params = [{ type: 'number', label: '幅', id: 'gap', min: 0, max: 10, default: 2, step: 1 }];
  const tool = { manifest: { ...manifest, inputs, params }, run(ctx, draw) {
    assert.equal(ctx.clear([3, 64], [125, 64]), false);
    assert.equal(ctx.clear([47, 64]), true);
    assert.equal(ctx.clear([47, 64], [47, 64], 1), false);
    assert.equal(ctx.clear([1, 64], [1, 64], 2), false);
    draw.line([[-10, 64], [150, 64]]);
    draw.fill([[20, 10], [100, 10], [60, 100]]);
  } };
  const layers = [{ id: 'text', type: 'text', box: [50, 45, 70, 85] }];
  const invocation = { ...call, params: { gap: 2 }, refs: { avoid: ['text'] } };
  const result = run(tool, layers, invocation);
  assert.deepEqual(result.paths.map(p => p.points), [
    [[1.01, 64], [46.99, 64]], [[73.01, 64], [126.99, 64]],
  ]);
});

test('invalid drawing data and over-budget runs fail atomically, next call succeeds', () => {
  const execute = draw => run({ manifest, run: (ctx, d) => draw(d) }, [], call);
  for (const draw of [
    d => d.line([[NaN, 5], [0, 5]]), d => d.line(call.gesture, 1, 129),
    d => d.line(call.gesture, 0.1), () => true,
  ]) assert.throws(() => execute(draw), { code: 'OUTPUT' });
  const lines = n => d => { for (let i = 0; i < n; i++) d.line(call.gesture); };
  assert.equal(execute(lines(1800)).paths.length, 1800);
  assert.throws(() => execute(lines(1801)), { code: 'LIMIT' });
  const points = Array.from({ length: 90001 }, (_, i) => [5, 20 + i % 2]);
  assert.throws(() => execute(d => d.line(points)), { code: 'LIMIT' });
  assert.equal(execute(lines(1)).paths.length, 1);
});

test('drawing callbacks expire and async tools cannot mutate a returned group', () => {
  let leaked;
  const result = run({ manifest, run(ctx, draw) { leaked = draw; } }, [], call);
  assert.throws(() => leaked.line(call.gesture), { code: 'OUTPUT' });
  assert.deepEqual(result.paths, []);
  const asyncTool = { manifest, async run(ctx, draw) { await Promise.resolve(); draw.line(ctx.gesture); } };
  assert.throws(() => run(asyncTool, [], call), { code: 'OUTPUT' });
});
