import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { resolve, run, toDrawing, validateManifest } from '../packages/tools/dist/sdk/src/index.js';

const counts = {
  Brush: 15, Contours: 12, Fluid: 11, Growth: 11, Harmonics: 12,
  Offset: 14, Projection: 10, Spatial: 14, Tiling: 10, Voronoi: 11,
};

// Independent reference fingerprints in canonical order. Never derive these from the build.
const identities = '31876e73944ab6c302c838f060cb7435d0cffed120ebd0a22d548bf2ff400183';
const definitions = 'efe4013dc537e91a40f7c3bb522f23127b5b032c02f63ceb194b706b6905c48b';
const invocations = '19b46eb0dd7763229be09b0ee688b031bcbd514012de33a88757cae49ff80413';
const samples = 'efc33597c4a6399ca0f585b3c7c425c8763e7b5615c97bfdbea2b90236aa8091';
const digest = value => hash('sha256', JSON.stringify(value));

function definition(row) {
  return [row.id, row.version, row.gesture, row.seeded,
    row.inputs.map(s => [s.id, s.geometry, s.select, s.min, s.max]),
    row.params.map(p => [p.id, p.type, p.min, p.max, p.step, p.options, p.default])];
}

export function checkMetadata(row) {
  validateManifest(row);
  for (const key of ['ja', 'description'])
    assert.match(row[key], /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, row.id + ' ' + key);
  for (const key of ['title', 'descriptionEn'])
    assert.match(row[key], /[a-z]/i, row.id + ' ' + key);
  assert(row.keywords.every(word => word.trim()), row.id + ' blank search keyword');
}

export function checkCollection(rows) {
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length, 'Duplicate tool ID');
  assert.equal(rows.length, 120, 'Expected 120 tools');
  const groups = Object.groupBy(rows, r => r.category);
  for (const [name, count] of Object.entries(counts))
    assert.equal(groups[name]?.length, count, name + ' count');
  assert.equal(digest(rows.map(r => [r.category, r.id])), identities, 'Unexpected identity or order');
  for (const row of rows) {
    checkMetadata(row);
    assert.equal(row.createdDate, '2026-12-26', row.id + ' inclusion date');
    assert.equal(row.updatedDate, '2026-12-26', row.id + ' baseline update date');
  }
  assert.equal(digest(rows.map(definition)), definitions, 'Version, gesture, seed flag or input drift');
}

function orderedKeys(_, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
}

export async function checkSample(row, loadTool) {
  const tool = await loadTool(row.id);
  assert.deepEqual(tool.manifest, row, row.id + ' loader mismatch');
  async function render() {
    const { background, call, layers } = await tool.loadExample();
    assert.match(background, /^#[0-9a-f]{6}$/i, row.id + ' preview background');
    const input = [background, structuredClone(call), resolve(row, layers, call)];
    const group = run(tool, layers, call);
    assert(group.paths.length, row.id + ' empty output');
    toDrawing(group);
    return { input, output: digest(group) };
  }
  const first = await render();
  const again = await render();
  assert.equal(again.output, first.output, row.id + ' unstable output');
  assert.deepEqual(again.input, first.input, row.id + ' unstable example');
  return first;
}

// T12 supplies IDs only after the corresponding thumbnails have rendered successfully.
export function checkThumbnails(rows, renderedIds) {
  assert.deepEqual([...renderedIds].sort(), rows.map(r => r.id).sort(), 'Thumbnail coverage');
}

function validDay(value) {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    !value.startsWith('0000') && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

// Reader oracle for canonical input. Writers always go through validateManifest.
export function sorted(rows, mode) {
  if (mode === 'default') return rows.slice();
  const match = /^(created|updated)(Asc|Desc)$/.exec(mode);
  assert(match, 'Unknown sort mode');
  const key = match[1] + 'Date';
  const direction = match[2] === 'Asc' ? 1 : -1;
  return rows.toSorted((a, b) => {
    const x = a[key], y = b[key];
    if (!validDay(x) || !validDay(y)) return Number(validDay(y)) - Number(validDay(x));
    return direction * Math.sign(Date.parse(x) - Date.parse(y));
  });
}

export async function validateCatalog(catalog, loadTool) {
  checkCollection(catalog);
  const results = [];
  for (const row of catalog) results.push(await checkSample(row, loadTool));
  const inputs = JSON.stringify(results.map(r => r.input), orderedKeys);
  assert.equal(hash('sha256', inputs), invocations, 'Preview background, call or resolved geometry drift');
  const outputs = results.map(r => r.output);
  assert.equal(new Set(outputs).size, 120, 'Duplicate example output');
  assert.equal(digest(outputs), samples, 'Canonical example output drift');
}

if (import.meta.main) {
  const { catalog } = await import('../packages/tools/dist/tools/src/generated/catalog.js');
  const { loadTool } = await import('../packages/tools/dist/tools/src/generated/loaders.js');
  await validateCatalog(catalog, loadTool);
  console.log('Verified 120 catalog entries and 120 distinct, repeatable reference outputs');
}
