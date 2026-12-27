// Run from the isolated installation. Track the actual modules that Node loads.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const files = new Set();
registerHooks({
  load(url, context, nextLoad) {
    files.add(url);
    return nextLoad(url, context);
  },
});
const pkg = '@takazudo/zudo-pgen-tool';
const { catalog } = await import(pkg + '/catalog');
if (process.argv[2]) assert.equal(catalog.length, Number(process.argv[2]));
assert.ok([...files].every(url => /\/generated\/(catalog|manifests\/[^/]+)\.js$/.test(url)));
const { loadTool } = await import(pkg + '/loaders');
const { run, toDrawing, validateManifest } = await import(pkg);
const algorithms = () => [...files].filter(file => file.includes('/categories/') && file.endsWith('/run.js'));
assert.deepEqual(algorithms(), []);
assert.ok([...files].some(url => url.includes('/@takazudo/zudo-pgen-paper/dist/')));
await assert.rejects(loadTool('constructor'), /Unknown tool/);
await assert.rejects(loadTool('__proto__'), /Unknown tool/);
for (const [i, manifest] of catalog.entries()) {
  validateManifest(manifest);
  const id = manifest.id;
  const { tool } = await import(pkg + '/tools/' + id);
  assert.equal(tool.manifest, manifest);
  assert.equal(await loadTool(id), tool);
  assert.equal(algorithms().length, i + 1);
  assert.ok(![...files].some(url => url.endsWith('/examples/' + id + '.js')));
  const { example } = await import(pkg + '/examples/' + id);
  const sample = await tool.loadExample();
  assert.deepEqual(sample, example());
  assert.notEqual(sample.call, example().call);
  assert.match(sample.background, /^#[0-9a-f]{6}$/i);
  const result = run(tool, sample.layers, sample.call);
  assert.ok(result.paths.length, id);
  assert.deepEqual(run(tool, sample.layers, sample.call), result, id);
  assert.equal(toDrawing(result).commands.length, result.paths.length);
}
console.log('Packed tools verified', catalog.length);
