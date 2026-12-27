import { add, point, type Point } from '@takazudo/zudo-pgen-paper';
import type { Point as Pair, ToolContext } from '../../sdk.js';

type Field = (position: Point) => Point;
type Vortex = [center: Pair, strength: number, radius: number];

// One zero-valued border cell surrounds the 72 × 48 simulation, regardless of frame size.
const columns = 72, rows = 48, stride = columns + 2;
const plane = () => new Float32Array(stride * (rows + 2));

function cells(visit: (index: number, x: number, y: number) => void) {
  for (let y = 1; y <= rows; y++) {
    for (let x = 1; x <= columns; x++) visit(y * stride + x, x, y);
  }
}

function interpolate(values: Float32Array, col: number, row: number) {
  const x = Math.min(columns + 0.5, Math.max(0.5, col));
  const y = Math.min(rows + 0.5, Math.max(0.5, row));
  const index = Math.floor(y) * stride + Math.floor(x);
  const tx = x % 1, ty = y % 1;
  const top = values[index] * (1 - tx) + values[index + 1] * tx;
  const bottom = values[index + stride] * (1 - tx) + values[index + stride + 1] * tx;
  return top * (1 - ty) + bottom * ty;
}

function transport(values: Float32Array, i: number, x: number, y: number) {
  const neighbors = values[i - 1] + values[i + 1] + values[i - stride] + values[i + stride];
  return 0.94 * interpolate(values, x, y) + 0.015 * neighbors;
}

export function flow({ w, h }: ToolContext, wind: Pair, steps: number, sources: Vortex[]): Field {
  const vx = plane(), vy = plane(), movedX = plane(), movedY = plane();
  const pressure = plane(), divergence = plane();
  const vortices = sources.map(([[x, y], strength, radius]) => ({
    x: x * columns / w, y: y * rows / h, strength,
    variance: Math.max(0.1, (radius * columns / w) ** 2),
  }));

  // Accumulate each impulse directly in Float32. Rounding only at the end changes the flow.
  cells((i, x, y) => {
    vx[i] = wind[0];
    vy[i] = wind[1];
    for (const vortex of vortices) {
      const dx = x - vortex.x, dy = y - vortex.y;
      const spin = vortex.strength * Math.exp(-(dx * dx + dy * dy) / vortex.variance);
      vx[i] -= dy * spin;
      vy[i] += dx * spin;
    }
  });

  for (let step = 0; step < steps; step++) {
    cells((i, x, y) => {
      const fromX = x - 0.42 * vx[i], fromY = y - 0.42 * vy[i];
      movedX[i] = transport(vx, i, fromX, fromY);
      movedY[i] = transport(vy, i, fromX, fromY);
    });
    pressure.fill(0);
    cells(i => {
      divergence[i] = (movedX[i + 1] - movedX[i - 1] + movedY[i + stride] - movedY[i - stride]) * -0.5;
    });
    // Pressure relaxation is in-place. Each sweep already sees the new left and top neighbors.
    for (let sweep = 0; sweep < 15; sweep++) {
      cells(i => {
        pressure[i] = (divergence[i] + pressure[i - 1] + pressure[i + 1]
          + pressure[i - stride] + pressure[i + stride]) / 4;
      });
    }
    cells(i => {
      vx[i] = movedX[i] - (pressure[i + 1] - pressure[i - 1]) / 2;
      vy[i] = movedY[i] - (pressure[i + stride] - pressure[i - stride]) / 2;
    });
  }

  return position => {
    const x = position.x * columns / w, y = position.y * rows / h;
    return point(interpolate(vx, x, y), interpolate(vy, x, y));
  };
}

// Midpoint integration slows down near a stationary point instead of amplifying noise.
function direction({ x, y }: Point) {
  const speed = Math.max(0.05, Math.hypot(x, y));
  return point(x / speed, y / speed);
}

export function trace(field: Field, start: Point, steps: number, length: number, trail?: Point[]) {
  let p = start;
  trail?.push(p);
  for (let i = 0; i < steps; i++) {
    const midpoint = add(p, direction(field(p)), length / 2);
    p = add(p, direction(field(midpoint)), length);
    trail?.push(p);
  }
  return p;
}

export function stream(field: Field, start: Point, steps: number, length: number) {
  const trail: Point[] = [];
  trace(field, start, steps, length, trail);
  return trail;
}
