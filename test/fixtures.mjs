import { defaultParams } from '../packages/tools/dist/sdk/src/index.js';

export const manifest = {
  api: 1, id: 'sample', version: '1.0.0', category: 'Fixture',
  title: 'Sample', ja: '見本', description: '動作確認用の線を描く。',
  descriptionEn: 'Draw a test line.', keywords: ['line', '線'],
  createdDate: '2024-02-29', updatedDate: '2026-01-02', output: 'path-group',
  seeded: true, gesture: 'drag', inputs: [],
  params: [
    { id: 'size', label: '幅', type: 'number', min: 0.5, max: 2, step: 0.5, default: 1 },
    { id: 'reverse', label: '反転', type: 'boolean', default: false },
    { id: 'shape', label: '形', type: 'enum', options: ['a', 'b'], default: 'b' },
  ],
};

export const call = {
  api: 1, tool: manifest.id, version: manifest.version, frame: [128, 128],
  seed: 0, ink: ['#123456', '#aabbcc'], gesture: [[10, 10], [70, 70]],
  refs: {}, params: defaultParams(manifest),
};

export const slot = { id: 'source', label: '線', geometry: 'paths', select: 'first', min: 1, max: 2 };
export const path = {
  type: 'path', id: 'one', box: [1, 1, 20, 20],
  paths: [{ points: [[1, 1], [20, 20]], closed: false }],
};
