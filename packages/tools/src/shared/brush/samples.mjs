// After pnpm build, run this file with a new output directory outside the source tree.
// Generate one Markdown page and one standalone Paper SVG per Brush.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { toSvg } from '@takazudo/zudo-pgen-paper';
import { run, toDrawing } from '@takazudo/zudo-pgen-tool';
import { catalog } from '@takazudo/zudo-pgen-tool/catalog';
import { loadTool } from '@takazudo/zudo-pgen-tool/loaders';

const directory = process.argv[2];
if (!directory) throw Error('Pass a destination directory for the Brush examples');
await mkdir(directory);

function range(p) {
  if (p.type === 'boolean') return 'true / false';
  if (p.type === 'enum') return p.options.join(' / ');
  return p.min + '–' + p.max + ' (step ' + p.step + ')';
}

function usage(manifest) {
  const hints = {
    braid: ['Draw a single freehand stroke.', '自由な線を一本引く。'],
    fray: ['Select the contours and drag from the area you want to fray.',
      '輪郭を選び、ほぐしたい部分から引っ張る。'],
    kaleido: ['Draw an arc away from the center of the frame.', '画面の中心から離れた場所で弧を描く。'],
    shatter: ['Select the paths and drag from the break point in the direction the shards should fly.',
      'パスを選び、砕く場所から破片を飛ばす方向へドラッグする。'],
    spark: ['Sweep the pointer as if drawing with a brush.', '筆を走らせるように描く。'],
  };
  const [en, ja] = hints[manifest.id] ?? ['Draw a freehand stroke.', '自由な線を引く。'];
  const english = [en];
  const japanese = [ja];
  if (manifest.gesture === 'stroke') {
    english.push('Use 2–256 points.');
    japanese.push('線は2〜256点で指定する。');
  }
  const source = manifest.inputs.find(slot => slot.id === 'source');
  if (source?.min === 0) {
    if (source.max === 1) {
      english.push('An explicit source replaces the stroke with its first contour.');
      japanese.push('参照する線を指定すると、手描きの線の代わりに最初の輪郭を使う。');
    } else {
      english.push('An explicit selection replaces the stroke with up to eight evenly selected contours.');
      japanese.push('参照する線を指定すると、手描きの線の代わりに輪郭を最大8本まで等間隔に選んで使う。');
    }
  }
  if (manifest.inputs.some(slot => slot.id === 'avoid')) {
    english.push('Confirm bounds to keep clear. The gap sets extra clearance in drawing units.');
    japanese.push('避ける枠を指定し、枠からの余白を描画単位で設定する。');
  }
  return [english.join(' '), '', japanese.join('')];
}

for (const m of catalog.filter(entry => entry.category === 'Brush')) {
  const tool = await loadTool(m.id);
  const { layers, call, background } = await tool.loadExample();
  const result = run(tool, layers, call);
  const [width, height] = call.frame;
  const svg = toSvg(toDrawing(result), { width, height, title: m.title });
  const paper = '<rect width="100%" height="100%" fill="' + background + '"/>';
  await writeFile(join(directory, m.id + '.svg'), svg.replace('</title>', '</title>' + paper));
  const vertices = result.paths.reduce((n, p) => n + p.points.length, 0);
  const page = [
    '# ' + m.title + ' / ' + m.ja,
    '',
    m.descriptionEn,
    '',
    m.description,
    '',
    '![' + m.title + '](' + m.id + '.svg)',
    '',
    '## How to use / 使い方',
    '',
    ...usage(m),
    '',
    '| Parameter | English | 日本語 | Values | Example |',
    '| --- | --- | --- | --- | --- |',
    ...m.params.map(p => '| ' + [p.id, p.labelEn, p.label, range(p), call.params[p.id]].join(' | ') + ' |'),
    '',
    '## Example / 使用例',
    '',
    'Brush · ' + m.id + ' v' + m.version + ' · ' + width + ' × ' + height +
      ' · ' + (m.seeded ? 'Seed ' + call.seed : 'Seed independent') +
      ' · ' + result.paths.length + ' paths · ' + vertices + ' vertices',
    '',
    '```js',
    "import { run } from '@takazudo/zudo-pgen-tool';",
    "import { tool } from '@takazudo/zudo-pgen-tool/tools/" + m.id + "';",
    "import { example } from '@takazudo/zudo-pgen-tool/examples/" + m.id + "';",
    'const { layers, call } = example();',
    'const result = run(tool, layers, call);',
    '```',
    '',
    'First documented in this collection on ' + m.createdDate + '.',
    '',
  ];
  await writeFile(join(directory, m.id + '.md'), page.join('\n'));
}
