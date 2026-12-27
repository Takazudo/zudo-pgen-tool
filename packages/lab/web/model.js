import { resolve } from '@takazudo/zudo-pgen-tool';

export const categories = {
  Brush: 'ブラシ', Contours: '輪郭', Fluid: '流体', Growth: '成長', Harmonics: '調和',
  Offset: 'オフセット', Projection: '投影', Spatial: '空間', Tiling: 'タイル', Voronoi: 'ボロノイ',
};
export const gestures = { run: '実行', point: '点', drag: 'ドラッグ', stroke: 'ストローク' };
export const modes = {
  default: ['Standard order', '標準の順序'],
  createdAsc: ['Created oldest first', '作成日が古い順'],
  createdDesc: ['Created newest first', '作成日が新しい順'],
  updatedAsc: ['Updated oldest first', '更新日が古い順'],
  updatedDesc: ['Updated newest first', '更新日が新しい順'],
};

export function date(value) {
  return typeof value === 'string' && /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value) ? value : null;
}

export function sorted(rows, mode) {
  if (!Object.hasOwn(modes, mode) || mode === 'default') return rows.slice();
  const key = mode.startsWith('created') ? 'createdDate' : 'updatedDate';
  const sign = mode.endsWith('Asc') ? 1 : -1;
  return rows.toSorted((a, b) => {
    const x = date(a[key]), y = date(b[key]);
    if (!x || !y) return Number(!x) - Number(!y);
    return sign * x.localeCompare(y);
  });
}

const normalize = text => text.normalize('NFKC').toLowerCase();

export function search(rows, { query = '', category, gesture, order }) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return sorted(rows.filter(row => {
    if ((category && category !== row.category) || (gesture && gesture !== row.gesture)) return false;
    const text = normalize([row.id, row.title, row.ja, row.description, row.descriptionEn,
      row.category, categories[row.category], row.gesture, gestures[row.gesture], ...row.keywords].join(' '));
    return words.every(word => text.includes(word));
  }), order);
}

// Independent normalized shapes for trying references even in a blank example.
export function shapes([w, h]) {
  function oval(id, x, y, rx, ry) {
    const points = Array.from({ length: 48 }, (_, i) => {
      const a = i * Math.PI / 24;
      return [(x + rx * Math.cos(a)) * w, (y + ry * Math.sin(a)) * h];
    });
    return { id, type: 'path', box: [(x-rx)*w, (y-ry)*h, (x+rx)*w, (y+ry)*h],
      paths: [{ closed: true, points }] };
  }
  return [oval('oval-a', .25, .42, .15, .27), oval('oval-b', .75, .58, .18, .19),
    { id: 'label', type: 'text', box: [.41*w, .43*h, .59*w, .57*h] }];
}

export function compactStroke(points) {
  if (points.length <= 256) return points;
  return Array.from({ length: 256 }, (_, i) => points[Math.round(i * (points.length - 1) / 255)]);
}

// Shared links can only adjust controls. Never accept code, layers or frame data.
export function replay(manifest, example, encoded) {
  const state = structuredClone(example);
  if (!encoded) return state;
  const { version, synthetic, seed, params, refs, gesture } = JSON.parse(encoded);
  if (version !== manifest.version || typeof synthetic !== 'boolean') throw Error('Invalid link');
  if (synthetic) state.layers = shapes(state.call.frame);
  state.synthetic = synthetic;
  Object.assign(state.call, { seed, params, refs, gesture });
  resolve(manifest, state.layers, state.call);
  return state;
}

export function encode({ call, synthetic = false }) {
  const { version, seed, params, refs, gesture } = call;
  return JSON.stringify({ version, synthetic, seed, params, refs, gesture });
}

// One pair per line. Preserve precision and reject extra points instead of sampling typed input.
export function parseGesture(text, kind, frame) {
  const lines = text.trim().split(/\r?\n/);
  const [min, max] = { point: [1, 1], drag: [2, 2], stroke: [2, 256] }[kind];
  if (lines.length < min || lines.length > max) return null;
  const points = [];
  for (const line of lines) {
    const fields = line.split(',').map(value => value.trim());
    if (fields.length !== 2 || fields.some(value => !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value))) {
      return null;
    }
    const point = fields.map(Number);
    if (point.some((n, axis) => !Number.isFinite(n) || n < 0 || n > frame[axis])) return null;
    points.push(point);
  }
  return points;
}
