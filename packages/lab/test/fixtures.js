import { defaultParams, suggestRefs } from '@takazudo/zudo-pgen-tool';
import { shapes } from './model.js';

// Deliberately separate from the collection. Exercise each control and gesture.
export const fixtures = true;
const entries = [
  ['rings', 'Rings', '年輪', 'run', 'bounds', 'Layer boxes', '枠'],
  ['rays', 'Rays', '光線', 'point', 'closed', 'Closed outlines', '閉じた輪郭'],
  ['bridge', 'Bridge', '橋', 'drag', 'pair', 'Two paths', '二つのパス'],
  ['ribbon', 'Ribbon', 'リボン', 'stroke', 'paths', 'Optional line', '任意の線'],
];
const slot = (id, geometry, select, min, max) => ({
  id, label: { source: '参照', from: '送り側', to: '受け側', avoid: '避ける枠' }[id],
  labelEn: id[0].toUpperCase() + id.slice(1), geometry, select, min, max,
});
export const catalog = entries.map(([id, title, ja, gesture, geometry, en, jp], i) => ({
  api: 1, id, title, ja, gesture, version: '1.0.0', category: i < 2 ? 'Fixture A' : 'Fixture B',
  description: jp + 'を使って描くテスト。', descriptionEn: 'Test drawing · ' + en,
  keywords: ['sample', '見本'], seeded: i !== 3, output: 'path-group',
  createdDate: i === 2 ? '2025-02-01' : '2025-01-01', updatedDate: i < 2 ? '2025-03-01' : '2025-02-01',
  params: [
    { id: 'gap', label: '余白', labelEn: 'Gap', type: 'number', min: 0, max: 80, step: .5, default: 8 },
    { id: 'bold', label: '太線', labelEn: 'Bold', type: 'boolean', default: false },
    { id: 'mode', label: '色', labelEn: 'Color', type: 'enum', options: ['mono', 'duo'], default: 'duo' },
  ],
  inputs: [
    ...geometry === 'pair' ? [slot('from', 'paths', 'first', 1, 1), slot('to', 'paths', 'first', 1, 1)]
      : [slot('source', geometry, i === 3 ? 'none' : 'first', i === 3 ? 0 : 1, 2)],
    slot('avoid', 'bounds', 'text', 0, 3),
  ],
}));

function run(ctx, draw) {
  const { inputs, params, gesture } = ctx;
  const width = params.bold ? 7 : 3;
  for (let i = 0; i < 36; i++) {
    const ink = params.mode === 'duo' ? i % 2 : 0;
    const a = 2 * Math.PI * i / 36;
    const offset = (i - 18) * 5;
    if (inputs.from) {
      const first = inputs.from[0].paths[0].points[i];
      const last = inputs.to[0].paths[0].points[i];
      draw.line([first, ...gesture.map(([x, y]) => [x, y+offset]), last], ink, width);
    } else if (gesture.length === 1) {
      const [x, y] = gesture[0];
      draw.line([[x, y], [x + Math.cos(a)*220, y + Math.sin(a)*200]], ink, width + ctx.random()*5);
    } else if (gesture.length) {
      draw.line(gesture.map(([x, y]) => [x + offset/3, y + offset]), ink, width);
    } else {
      for (const { box: [l, top, r, b] } of inputs.source) {
        const d = i*5 + ctx.random()*3;
        draw.loop([[l-d, top-d], [r+d, top-d], [r+d, b+d], [l-d, b+d]], ink, width);
      }
    }
  }
}

export const source = async () => run.toString();
export async function loadTool(id) {
  const manifest = catalog.find(row => row.id === id);
  return { manifest, run, async loadExample() {
    const frame = [720, 480];
    const layers = id === 'ribbon' ? [] : shapes(frame);
    return { layers, background: ['#fff4df', '#172e34', '#fff0de', '#313344'][catalog.indexOf(manifest)],
      call: { api: 1, tool: id, version: manifest.version, frame, seed: 45,
        ink: ['#e74c2c', '#5289cb'], refs: suggestRefs(manifest, layers), params: defaultParams(manifest),
        gesture: { run: [], point: [[235, 218]], drag: [[270, 110], [455, 385]],
          stroke: [[70, 225], [220, 310], [350, 132], [550, 300], [675, 220]] }[manifest.gesture] } };
  } };
}
