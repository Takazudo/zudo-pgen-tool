import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const consumer = mkdtempSync(join(tmpdir(), 'pgen-consumer-'));
const target = resolve('packages/tools');
const tsc = resolve('node_modules/.bin/tsc');
const write = (file, data) => writeFileSync(join(consumer, file), data);
const execute = (cmd, args) => execFileSync(cmd, args, { cwd: consumer, stdio: 'inherit' });
try {
  const [pack] = JSON.parse(execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', consumer],
    { cwd: target, encoding: 'utf8' }));
  for (const file of pack.files) {
    assert.match(file.path, /^(package\.json|LICENSE|README\.md|dist\/.+\.(?:js|d\.ts))$/);
  }
  write('package.json', '{"private":true,"type":"module"}');
  execute('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', './' + pack.filename]);
  const lock = JSON.parse(readFileSync(join(consumer, 'package-lock.json'), 'utf8'));
  assert.equal(lock.packages['node_modules/@takazudo/zudo-pgen-paper'].version, '0.1.1');
  copyFileSync('scripts/check-consumer.mjs', join(consumer, 'check.mjs'));
  execute(process.execPath, ['check.mjs']);
  write('index.ts', `
    import { run, toDrawing } from '@takazudo/zudo-pgen-tool';
    import { catalog } from '@takazudo/zudo-pgen-tool/catalog';
    import { loadTool } from '@takazudo/zudo-pgen-tool/loaders';
    const tool = await loadTool(catalog[0].id);
    const { layers, call } = await tool.loadExample();
    toDrawing(run(tool, layers, call));
  `);
  execute(tsc, ['--noEmit', '--strict', '--target', 'es2022', '--lib', 'es2022', '--module', 'nodenext', 'index.ts']);
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
