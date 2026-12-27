import type { Point, Run } from '../../../sdk.js';
import { bearing, placement, polygon, sample, turn } from '../../../shared/harmonics/geometry.js';

export const run: Run = ({ inputs, params, gesture: [from, to], random }, draw) => {
  const rings = Number(params.rings);
  const radius = Number(params.size);
  const heading = bearing(from, to);
  for (const [layer, source] of inputs.source.entries()) {
    if (!('box' in source)) throw new Error('Orbit requires source bounds');
    const [left, top, right, bottom] = source.box;
    const center: Point = [(left + right) / 2, (top + bottom) / 2];

    for (let ring = 0; ring < rings; ring++) {
      // Retain the collection's rounded radians per degree to match clipped coordinates.
      const angle = heading + ring * Number(params.tilt) * 0.017453293;
      const place = placement(center, angle);
      const rx = radius * (0.85 + 0.32 * ring / rings);
      const ry = (0.21 + ring / rings * 0.28) * radius;
      const orbit = (t: number) => place(rx * Math.cos(t * turn), ry * Math.sin(t * turn));
      const ink = layer + Math.floor(ring / 5);
      draw.line(sample(96, orbit), ink, 1.9);
      // One draw from the seed stream per orbit, including clipped or hidden markers.
      const marker = orbit(random());
      draw.fill(polygon(marker, 4 + (ring % 4) * 2, 22), ink + 1);
    }
  }
};
