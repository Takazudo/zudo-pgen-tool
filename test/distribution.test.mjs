import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { manifest, call } from './fixtures.mjs';

test('two synthetic modules pack, load individually and reject stale or duplicate records', t => {
  // Never introduce synthetic IDs into the actual package, even for the first build.
  const cwd = mkdtempSync(join(tmpdir(), 'pgen-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const path = name => join(cwd, name);
  const node = (...args) => execFileSync(process.execPath, args, { cwd, encoding: 'utf8', stdio: 'pipe' });
  for (const name of ['tsconfig.json', 'package.json', 'LICENSE', 'scripts', 'packages/sdk/src', 'packages/sdk/package.json',
    'packages/tools/package.json', 'packages/tools/LICENSE', 'packages/tools/src/sdk.ts']) cpSync(name, path(name), { recursive: true });
  for (const dir of ['node_modules', 'packages/sdk/node_modules', 'packages/tools/node_modules'])
    symlinkSync(resolve(dir), path(dir), 'dir');

  function add(category, id) {
    const dir = path('packages/tools/src/categories/' + category.toLowerCase() + '/' + id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, category, id }));
    writeFileSync(join(dir, 'example.json'), JSON.stringify({
      layers: [], background: '#eeeeee', call: { ...call, tool: id },
    }));
    writeFileSync(join(dir, 'run.ts'), `
      import type { Run } from '../../../sdk.js';
      export const run: Run = (ctx, draw) => { draw.line(ctx.gesture); };
    `);
  }

  add('Test', 'first');
  add('Fixture', 'second');
  node('scripts/gen.mjs', '--build');
  node('scripts/gen.mjs', '--check');
  execFileSync(resolve('node_modules/.bin/tsc'), ['-p', 'tsconfig.json'], { cwd, stdio: 'inherit' });
  assert.match(node('scripts/pack-check.mjs'), /Packed tools verified 2/);
  writeFileSync(path('packages/tools/LICENSE'), 'Incomplete license');
  assert.throws(() => node('scripts/pack-check.mjs'), /Tool license differs from repository LICENSE/);
  writeFileSync(path('packages/tools/src/generated/catalog.ts'), 'stale');
  assert.throws(() => node('scripts/gen.mjs', '--check'), /Stale generated file/);
  add('Other', 'first');
  assert.throws(() => node('scripts/gen.mjs'), /Duplicate tool ID first/);
});
