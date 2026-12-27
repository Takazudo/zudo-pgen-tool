import type { Color } from '@takazudo/zudo-pgen-paper';

export type Point = readonly [x: number, y: number];
export type Box = readonly [left: number, top: number, right: number, bottom: number];
export type Gesture = 'run' | 'point' | 'drag' | 'stroke';
export type ParamValue = number | boolean | string;

interface Field {
  readonly id: string;
  readonly label: string;
  readonly labelEn?: string;
}

export type Parameter = Field & (
  | { readonly type: 'number'; readonly min: number; readonly max: number;
      readonly step: number; readonly default: number }
  | { readonly type: 'boolean'; readonly default: boolean }
  | { readonly type: 'enum'; readonly options: readonly string[]; readonly default: string }
);

export interface Slot extends Field {
  readonly geometry: 'bounds' | 'paths' | 'closed';
  readonly select: 'first' | 'pair' | 'all' | 'text' | 'none';
  readonly min: number;
  readonly max: number;
}

export interface ToolManifest {
  readonly api: 1;
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly ja: string;
  /** Japanese description. */
  readonly description: string;
  readonly descriptionEn: string;
  readonly category: string;
  readonly keywords: readonly string[];
  readonly createdDate: string;
  readonly updatedDate: string;
  readonly gesture: Gesture;
  readonly inputs: readonly Slot[];
  readonly params: readonly Parameter[];
  readonly seeded: boolean;
  readonly output: 'path-group';
}

export interface Invocation {
  readonly api: 1;
  readonly tool: string;
  readonly version: string;
  readonly frame: Point;
  readonly seed: number;
  readonly ink: readonly Color[];
  readonly gesture: readonly Point[];
  readonly refs: Readonly<Record<string, readonly string[]>>;
  readonly params: Readonly<Record<string, ParamValue>>;
}

export interface Path {
  readonly points: readonly Point[];
  readonly closed: boolean;
}

export interface Layer {
  readonly id: string;
  readonly type: 'path' | 'group' | 'text' | 'image';
  readonly hidden?: boolean;
  readonly unsupported?: boolean;
  readonly deleted?: boolean;
  readonly opacity?: number;
  readonly box?: Box;
  readonly paths?: readonly Path[];
}

export type Input =
  | { readonly id: string; readonly box: Box }
  | { readonly id: string; readonly paths: readonly Path[] };

export interface ToolContext {
  readonly w: number;
  readonly h: number;
  readonly inputs: Readonly<Record<string, readonly Input[]>>;
  readonly params: Invocation['params'];
  readonly seed: number;
  readonly random: () => number;
  readonly gesture: readonly Point[];
  readonly colors: number;
  readonly clear: (a: Point, b?: Point, radius?: number) => boolean;
}

export interface Draw {
  line(points: readonly Point[], inkIndex?: number, width?: number): void;
  loop(points: readonly Point[], inkIndex?: number, width?: number): void;
  fill(points: readonly Point[], inkIndex?: number): void;
}

export interface ToolExample {
  readonly background: Color;
  readonly layers: readonly Layer[];
  readonly call: Invocation;
}

export type Run = (context: ToolContext, draw: Draw) => void;
export interface Tool {
  readonly manifest: ToolManifest;
  readonly run: Run;
  readonly loadExample: () => Promise<ToolExample>;
}

export interface ToolPath extends Path {
  readonly color: Color;
  readonly width: number;
  readonly fill: boolean;
}
export interface ToolResult {
  readonly type: 'path-group';
  readonly paths: readonly ToolPath[];
}
