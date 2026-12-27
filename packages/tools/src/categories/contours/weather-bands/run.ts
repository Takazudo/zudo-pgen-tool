import type { Point } from '@takazudo/zudo-pgen-paper';
import type { Run } from '../../../sdk.js';
import { levels, trace } from '../../../shared/contours/trace.js';

// Keep one zero-valued border cell on all sides. Each assignment rounds to
// single precision, including every pressure correction and vortex addition.
const columns = 72, rows = 48, stride = columns + 2;
const grid = () => new Float32Array(stride * (rows + 2));

function interior(update: (i: number, x: number, y: number) => void) {
  for (let y = 1; y <= rows; y++) {
    for (let x = 1; x <= columns; x++) update(y * stride + x, x, y);
  }
}

function interpolate(values: Float32Array, x: number, y: number) {
  const u = Math.min(columns + 0.5, Math.max(0.5, x));
  const v = Math.min(rows + 0.5, Math.max(0.5, y));
  const top = Math.floor(v) * stride + Math.floor(u);
  const dx = u % 1, dy = v % 1;
  const horizontal = (i: number) => (1 - dx) * values[i] + dx * values[i + 1];
  return (1 - dy) * horizontal(top) + dy * horizontal(top + stride);
}

function advance(u: Float32Array, v: Float32Array, steps: number) {
  const horizontal = grid(), vertical = grid();
  const divergence = grid(), pressure = grid();
  function diffuse(field: Float32Array, i: number, x: number, y: number) {
    const neighbors = field[i - 1] + field[i + 1] + field[i - stride] + field[i + stride];
    return 0.94 * interpolate(field, x, y) + 0.015 * neighbors;
  }

  for (let step = 0; step < steps; step++) {
    interior((i, x, y) => {
      const fromX = x - u[i] * 0.42;
      const fromY = y - v[i] * 0.42;
      horizontal[i] = diffuse(u, i, fromX, fromY);
      vertical[i] = diffuse(v, i, fromX, fromY);
    });
    interior(i => {
      divergence[i] = (horizontal[i + 1] - horizontal[i - 1]
        + vertical[i + stride] - vertical[i - stride]) * -0.5;
    });

    // Solve in place from top left to bottom right, then subtract the gradient.
    pressure.fill(0);
    for (let pass = 0; pass < 15; pass++) {
      interior(i => {
        pressure[i] = (divergence[i] + pressure[i - 1] + pressure[i + 1]
          + pressure[i - stride] + pressure[i + stride]) / 4;
      });
    }
    interior(i => {
      u[i] = horizontal[i] - (pressure[i + 1] - pressure[i - 1]) / 2;
      v[i] = vertical[i] - (pressure[i + stride] - pressure[i - stride]) / 2;
    });
  }
}

export const run: Run = (ctx, draw) => {
  const gridX = (x: number) => x * columns / ctx.w;
  const gridY = (y: number) => y * rows / ctx.h;
  const u = grid(), v = grid();
  interior(i => {
    u[i] = 0.43;
    v[i] = 0.36;
  });
  function vortex(index: number, strength: number, radius: number) {
    const [cx, cy] = ctx.gesture[index];
    const scale = Math.max(0.1, gridX(radius) ** 2);
    interior((i, x, y) => {
      const dx = x - gridX(cx), dy = y - gridY(cy);
      const spin = strength * Math.exp(-(dx * dx + dy * dy) / scale);
      u[i] -= spin * dy;
      v[i] += spin * dx;
    });
  }
  vortex(0, 1, 265);
  vortex(1, -0.73, 308);
  advance(u, v, Number(ctx.params.n));
  const speed = ({ x, y }: Point) => Math.hypot(
    interpolate(u, gridX(x), gridY(y)),
    interpolate(v, gridX(x), gridY(y)),
  );
  trace(ctx, draw, 10, levels(15, i => i * 0.46 + 0.3), 3, { sample: 7, setup: 50_013 }, speed);
};
