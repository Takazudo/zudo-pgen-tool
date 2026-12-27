import type { Point, Run } from '../../../sdk.js';
import { measure, offset, tau, tuple } from '../../../shared/brush/geometry.js';

export const run: Run = ({ params, gesture }, draw) => {
  const width = Number(params.width);
  const threads = Number(params.threads);
  const turns = Number(params.turns);
  const lineWidth = Math.max(1.6, width * 0.18 / threads);
  const path = measure(gesture);
  const spine = Array.from({ length: 421 }, (_, i) => {
    const t = i / 420;
    return { origin: path.at(t), normal: path.normal(t), cycles: turns * t };
  });

  for (let band = 0; band < 3; band++) {
    const weave = spine.map(({ cycles }) => {
      const phase = tau * (cycles + band / 3);
      const displacement = Math.sin(phase);
      const under = Math.cos(phase) < 0 && Math.abs(Math.abs(displacement) - 0.5) < 0.16;
      return under ? null : displacement;
    });
    for (let thread = 0; thread < threads; thread++) {
      const shift = 0.31 * ((thread + 0.5) / threads - 0.5);
      let strand: Point[] = [];
      for (const [index, value] of weave.entries()) {
        if (value === null) {
          if (strand.length > 1) draw.line(strand, band, lineWidth);
          strand = [];
        } else {
          const { origin, normal } = spine[index];
          strand.push(tuple(offset(origin, normal, width * (value + shift))));
        }
      }
      if (strand.length > 1) draw.line(strand, band, lineWidth);
    }
  }
};
