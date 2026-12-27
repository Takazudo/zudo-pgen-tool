import type { Color } from '@takazudo/zudo-pgen-paper';
import type { Parameter, Point, ToolManifest } from './types.js';

type Problem = 'MANIFEST' | 'CALL' | 'PARAMETER' | 'GESTURE' | 'DUPLICATE_ID'
  | 'REFERENCE_COUNT' | 'MISSING_LAYER' | 'INELIGIBLE_LAYER' | 'LIMIT' | 'OUTPUT';

export class ToolError extends Error {
  readonly code: Problem;
  constructor(code: Problem, detail: string) {
    super(detail);
    this.name = 'ToolError';
    this.code = code;
  }
}

export function check(ok: unknown, code: Problem, detail: string): asserts ok {
  if (!ok) throw new ToolError(code, detail);
}

export function exact(value: unknown, keys: string[]): boolean {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
}

export function list<T>(value: readonly T[], valid: (v: T) => boolean): boolean {
  if (!Array.isArray(value)) return false;
  for (const item of value) if (!valid(item)) return false;
  return true;
}

export const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
export const color = (v: unknown): v is Color => text(v) && /^#[0-9a-f]{6}$/i.test(v);
export const coordinate = (v: number) => Number.isFinite(v) && Math.abs(v) <= 1e6;
export const point = (p: Point) => Array.isArray(p) && p.length === 2 && list(p, coordinate);
const id = (v: string) => text(v) && v !== 'constructor' && /^[a-z][a-z0-9-]*$/.test(v);
const date = (v: string) => text(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !v.startsWith('0000') &&
  Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

export function accepts(p: Parameter, v: unknown): boolean {
  switch (p.type) {
    case 'boolean': return typeof v === 'boolean';
    case 'enum': return typeof v === 'string' && p.options.includes(v);
    case 'number': {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < p.min || v > p.max) return false;
      const steps = (v - p.min) / p.step;
      return Math.abs(Math.round(steps) - steps) < 1e-6;
    }
    default: return false;
  }
}

export function validateManifest(m: ToolManifest): void {
  check(m && m.api === 1 && id(m.id) && text(m.version) && /^\d+\.\d+\.\d+$/.test(m.version)
    && m.output === 'path-group' && typeof m.seeded === 'boolean'
    && ['run', 'point', 'drag', 'stroke'].includes(m.gesture), 'MANIFEST', 'Invalid tool identity or API');
  check([m.title, m.ja, m.description, m.descriptionEn, m.category].every(text) &&
    list(m.keywords, text) && m.keywords.length, 'MANIFEST', 'Missing labels or keywords');
  check(date(m.createdDate) && date(m.updatedDate) && m.createdDate <= m.updatedDate,
    'MANIFEST', 'Expected ordered calendar dates');
  check(Array.isArray(m.inputs) && m.inputs.length <= 12 && Array.isArray(m.params) && m.params.length <= 32,
    'MANIFEST', 'Expected at most 12 slots and 32 parameters');
  for (const fields of [m.inputs, m.params]) {
    const ids = new Set<string>();
    for (const f of fields) {
      check(f && id(f.id) && text(f.label) && (f.labelEn === undefined || text(f.labelEn)),
        'MANIFEST', 'Invalid field');
      check(!ids.has(f.id), 'DUPLICATE_ID', f.id);
      ids.add(f.id);
    }
  }
  for (const slot of m.inputs) {
    check(['bounds', 'paths', 'closed'].includes(slot.geometry) &&
      ['first', 'pair', 'text', 'all', 'none'].includes(slot.select) &&
      Number.isInteger(slot.min) && Number.isInteger(slot.max) &&
      slot.min >= 0 && slot.max >= 1 && slot.min <= slot.max && slot.max <= 24, 'MANIFEST', slot.id);
    if (slot.id === 'avoid') {
      check(slot.geometry === 'bounds' && m.params.some(p => p.id === 'gap' && p.type === 'number' && p.min >= 0),
        'MANIFEST', 'Avoidance requires bounds and a nonnegative gap');
    }
  }
  for (const p of m.params) {
    if (p.type === 'number') {
      check([p.min, p.max, p.step].every(Number.isFinite) && p.min <= p.max && p.step > 0,
        'MANIFEST', p.id);
    } else if (p.type === 'enum') {
      check(list(p.options, text) && p.options.length && p.options.length <= 24 && new Set(p.options).size === p.options.length,
        'MANIFEST', p.id);
    }
    check(accepts(p, p.default), 'MANIFEST', p.id);
  }
}

export function defaultParams(m: ToolManifest) {
  return Object.fromEntries(m.params.map(p => [p.id, p.default]));
}
