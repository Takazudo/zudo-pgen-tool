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

for (const m of catalog.filter(entry => entry.category === 'Brush')) {
  const tool = await loadTool(m.id);
  const { layers, call, background } = await tool.loadExample();
  const result = run(tool, layers, call);
  const [width, height] = call.frame;
  const svg = toSvg(toDrawing(result), { width, height, title: m.title });
  const paper = '<rect width="100%" height="100%" fill="' + background + '"/>';
  await writeFile(join(directory, m.id + '.svg'), svg.replace('</title>', '</title>' + paper));
  const vertices = result.paths.reduce((n, p) => n + p.points.length, 0);
  const instructions = m.gesture === 'drag'
    ? 'Select the source paths and drag from the area you want to affect toward the destination.'
    : 'Draw one continuous stroke with 2–256 points.';
  const source = m.inputs.find(slot => slot.id === 'source');
  const notes = [instructions];
  if (source?.min === 0) notes.push(source.max === 1
    ? 'An explicit source replaces the stroke with its first contour.'
    : 'An explicit selection replaces the stroke. Up to eight contours are sampled across the selection.');
  if (m.inputs.some(slot => slot.id === 'avoid')) {
    notes.push('Confirm bounds to keep clear. The gap sets extra clearance in drawing units.');
  }
  const page = [
    '# ' + m.title + ' / ' + m.ja,
    '',
    m.descriptionEn,
    '',
    m.description,
    '',
    '![' + m.title + '](' + m.id + '.svg)',
    '',
    notes.join(' '),
    '',
    '| Parameter | English | 日本語 | Values | Example |',
    '| --- | --- | --- | --- | --- |',
    ...m.params.map(p => '| ' + [p.id, p.labelEn, p.label, range(p), call.params[p.id]].join(' | ') + ' |'),
    '',
    '## Example',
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
