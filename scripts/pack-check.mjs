import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { appendFileSync, constants, copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values: { version, out } } = parseArgs({ options: { version: { type: 'string' }, out: { type: 'string' } } });
if (version !== undefined || out !== undefined) {
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  assert(version !== '0.0.0' && out, 'A release needs a non-placeholder version and output directory');
}
const consumer = mkdtempSync(join(tmpdir(), 'pgen-consumer-'));
const target = resolve('packages/tools');
const tsc = resolve('node_modules/.bin/tsc');
const write = (file, data) => writeFileSync(join(consumer, file), data);
const execute = (cmd, args) => execFileSync(cmd, args, { cwd: consumer, stdio: 'inherit' });
try {
  const manifest = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8'));
  const license = readFileSync('LICENSE');
  assert.equal(manifest.license, 'MIT');
  assert(readFileSync(join(target, 'LICENSE')).equals(license), 'Tool license differs from repository LICENSE');
  const cwd = version ? join(consumer, 'staging') : target;
  if (version) {
    assert.equal(manifest.name, '@takazudo/zudo-pgen-tool');
    assert.equal(manifest.repository.url, 'git+https://github.com/Takazudo/zudo-pgen-tool.git');
    assert.equal(manifest.version, '0.0.0');
    manifest.version = version;
    mkdirSync(cwd);
    write('staging/package.json', JSON.stringify(manifest, null, 2) + '\n');
    cpSync(join(target, 'dist'), join(cwd, 'dist'), { recursive: true });
    copyFileSync(join(target, 'README.md'), join(cwd, 'README.md'));
    copyFileSync(join(target, 'LICENSE'), join(cwd, 'LICENSE'));
  }
  // npm 11 returns an array. npm 12 keys the same records by package name.
  const records = Object.values(JSON.parse(execFileSync('npm',
    ['pack', '--ignore-scripts', '--json', '--pack-destination', consumer], { cwd, encoding: 'utf8' })));
  assert.equal(records.length, 1);
  const [pack] = records;
  assert.equal(pack.filename, 'takazudo-zudo-pgen-tool-' + manifest.version + '.tgz');
  const file = join(consumer, pack.filename);
  assert.equal(pack.integrity, 'sha512-' + hash('sha512', readFileSync(file), 'base64'));
  assert.equal(pack.files.filter(f => f.path === 'LICENSE').length, 1);
  for (const file of pack.files) {
    assert.match(file.path, /^(package\.json|LICENSE|README\.md|dist\/.+\.(?:js|d\.ts))$/);
  }
  write('package.json', '{"private":true,"type":"module"}');
  execute('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', './' + pack.filename]);
  const lock = JSON.parse(readFileSync(join(consumer, 'package-lock.json'), 'utf8'));
  const tool = lock.packages['node_modules/' + manifest.name];
  assert.equal(tool.version, manifest.version);
  assert.equal(tool.integrity, pack.integrity);
  const installed = join(consumer, 'node_modules', manifest.name);
  assert.equal(JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8')).license, 'MIT');
  assert(readFileSync(join(installed, 'LICENSE')).equals(license), 'Installed Tool license differs from repository LICENSE');
  assert.equal(lock.packages['node_modules/@takazudo/zudo-pgen-paper'].version, '0.1.1');
  copyFileSync('scripts/check-consumer.mjs', join(consumer, 'check.mjs'));
  execute(process.execPath, version ? ['check.mjs', '120'] : ['check.mjs']);
  const sample = pack.files.find(f => f.path.includes('/categories/') && f.path.endsWith('/run.js')).path.split('/').at(-2);
  write('index.ts', `
    import { run, toDrawing } from '@takazudo/zudo-pgen-tool';
    import { catalog } from '@takazudo/zudo-pgen-tool/catalog';
    import { loadTool } from '@takazudo/zudo-pgen-tool/loaders';
    import { tool as single } from '@takazudo/zudo-pgen-tool/tools/${sample}';
    import { example } from '@takazudo/zudo-pgen-tool/examples/${sample}';
    toDrawing(run(single, example().layers, example().call));
    const tool = await loadTool(catalog[0].id);
    const { layers, call } = await tool.loadExample();
    toDrawing(run(tool, layers, call));
  `);
  execute(tsc, ['--noEmit', '--strict', '--target', 'es2022', '--lib', 'es2022', '--module', 'nodenext', 'index.ts']);
  if (version) {
    mkdirSync(out, { recursive: true });
    copyFileSync(file, join(out, pack.filename), constants.COPYFILE_EXCL);
    console.log(pack.filename, pack.integrity, pack.size, 'bytes');
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'integrity=' + pack.integrity + '\n');
  }
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
