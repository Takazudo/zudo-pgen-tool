// Run after a build. Timings are observations. Correctness checks fail the run.
import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { run, toDrawing } from '../packages/tools/dist/sdk/src/index.js';
import { catalog } from '../packages/tools/dist/tools/src/generated/catalog.js';
import { loadTool } from '../packages/tools/dist/tools/src/generated/loaders.js';

const digest = result => hash('sha256', JSON.stringify(result));
const ms = n => Number(n.toFixed(3));
const mib = bytes => Number((bytes / 2 ** 20).toFixed(2));
function memory() {
  global.gc();
  const { heapUsed, rss } = process.memoryUsage();
  return { heapMiB: mib(heapUsed), rssMiB: mib(rss) };
}

function prepare(id, execute) {
  const first = execute();
  assert(first.paths.length > 0, id);
  assert.equal(toDrawing(first).commands.length, first.paths.length, id);
  const expected = digest(first);
  assert.equal(digest(execute()), expected, id);
  const times = [];
  return {
    id, times,
    measure() {
      const start = performance.now();
      const group = execute();
      times.push(performance.now() - start);
      assert.equal(digest(group), expected, id);
    },
  };
}

async function extremes() {
  const frame = [4096, 4096];
  const seed = 0xffffffff;
  const ink = Array.from({ length: 8 }, (_, i) => '#' + String(i).repeat(6));
  const kaleido = await loadTool('kaleido');
  const stroke = {
    ...(await kaleido.loadExample()).call, frame, seed, ink,
    gesture: Array.from({ length: 256 }, (_, i) => [i * 16, 1900 + 500 * Math.sin(i / 16)]),
    params: { copies: 32, width: 13, mirror: true },
  };
  const a = prepare('256-point stroke', () => run(kaleido, [], stroke));
  assert.throws(() => run(kaleido, [], { ...stroke, gesture: [...stroke.gesture, [0, 0]] }),
    { code: 'GESTURE' });
  const loom = await loadTool('loom');
  const path = (id, x) => ({
    id, type: 'path',
    paths: [{ closed: false, points: Array.from({ length: 50_000 }, (_, i) => [x, 300 + i / 15]) }],
  });
  const avoid = Array.from({ length: 24 }, (_, i) =>
    ({ id: 'box' + i, type: 'text', box: [2000, i * 160, 2100, i * 160 + 20] }));
  const layers = [path('left', 200), path('right', 3800), ...avoid];
  const call = {
    ...(await loom.loadExample()).call, frame, seed, ink,
    gesture: [[0, 0], [0, 60]], params: { strands: 176, folds: 7, reverse: true, gap: 64 },
    refs: { from: ['left'], to: ['right'], avoid: avoid.map(b => b.id) },
  };
  const b = prepare('100,000 vertices and 24 boxes', () => run(loom, layers, call));
  const points = layers[0].paths[0].points;
  points.push([200, 3800]);
  assert.throws(() => run(loom, layers, call), { code: 'LIMIT' });
  points.pop();
  return [a, b];
}

assert(global.gc, 'Use node --expose-gc scripts/benchmark.mjs');
assert.equal(catalog.length, 120);
const samples = [];
for (const { id } of catalog) {
  const tool = await loadTool(id);
  const { layers, call } = await tool.loadExample();
  samples.push(prepare(id, () => run(tool, layers, call)));
}
const limits = await extremes();
const snapshots = [memory()];
for (let pass = 0; pass < 7; pass++) {
  for (let i = 0; i < samples.length; i++) samples[(i + pass * 37) % samples.length].measure();
  for (const item of limits) item.measure();
  snapshots.push(memory());
}
const median = ({ id, times }) => ({ id, ms: ms(times.toSorted((a, b) => a - b)[3]) });
const results = samples.map(median).sort((a, b) => a.ms - b.ms);
console.log(JSON.stringify({
  node: process.version, platform: process.platform + '-' + process.arch, passes: 7,
  medianMs: ms((results[59].ms + results[60].ms) / 2), p95Ms: results[113].ms,
  slowest: results.slice(-8).reverse(), limits: limits.map(median),
  afterGC: snapshots, peakRssMiB: mib(process.resourceUsage().maxRSS * 1024),
}, null, 2));
