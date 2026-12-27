import { cpSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { catalog } from '@takazudo/zudo-pgen-tool/catalog';

// A static, relocatable ES module site. No server-side execution or deployment.
const fixtures = process.argv.includes('--fixtures');
const out = fixtures ? 'fixture-dist' : 'dist';
const paper = dirname(createRequire(import.meta.resolve('@takazudo/zudo-pgen-tool'))
  .resolve('@takazudo/zudo-pgen-paper'));
rmSync(out, { recursive: true, force: true });
cpSync('web', out, { recursive: true });
cpSync('../../LICENSE', join(out, 'LICENSE.txt'));
const modules = { recursive: true, filter: file => statSync(file).isDirectory() || file.endsWith('.js') };
cpSync(paper, join(out, 'paper'), modules);
cpSync(join(paper, '../LICENSE'), join(out, 'paper/LICENSE.txt'));
cpSync('../tools/dist/sdk', join(out, 'collection/sdk'), modules);
mkdirSync(join(out, 'source'));
if (fixtures) {
  cpSync('test/fixtures.js', join(out, 'catalog.js'));
} else {
  cpSync('../tools/dist/tools', join(out, 'collection/tools'), modules);
  for (const { id, category } of catalog) {
    cpSync(join('../tools/src/categories', category.toLowerCase(), id, 'run.ts'),
      join(out, 'source', id + '.txt'));
  }
}
console.log(out, fixtures ? 'Synthetic fixtures only' : catalog.length + ' catalog entries');
