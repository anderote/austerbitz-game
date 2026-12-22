import { streetArt } from './street-fighting';
import type { Battle } from './battle';
import type { Sculpt } from './mesh';
import { ground, bankWidth } from './world';

// Independent, infrequently updated mesh. Restoring a plank does not
// invalidate the shadow bake for the whole city.
export function drawRepairs(a: Sculpt, b: Battle) {
  streetArt(a, b);
  for (const { x, z, h, j } of b.pyres.woods.stumps) {
    const y = ground(x, z, b.map);
    const dx = 0.6 * Math.sin(j),
      dz = 0.6 * Math.cos(j);
    a.box(x, y + 0.31, z, 0.29, 0.77, 0.31, 0x291c17, j * 0.47);
    a.beam(x, y + 0.35, z, x + dx * 0.71, y + h * 0.19, z + dz * 0.71, 0.17, 0x332528);
    a.beam(x + dx * 0.5, y + 0.12, z + dz * 0.5, x + dx * 2.3, y + 0.12, z + dz * 2.3, 0.18, 0x281e1a);
    a.box(x - dz * 0.5, y + 0.1, z + dx * 0.5, 0.28, 0.14, 0.28, 0x473631);
  }
  const timber = 0x553629,
    fresh = 0xc18d52,
    plank = 0x8e5b38,
    iron = 0x332c29;
  for (const q of b.engineering.spans.values()) {
    if (!q.building) continue;
    const { x, z, width: w } = q,
      run = bankWidth[b.map] + 2;
    const ready = 2 + Math.floor(q.completion * 8);
    // Cross braced trestles and separate baulks, with deck planks
    // progressing inwards from the two construction parties.
    for (const side of [-1, 1]) {
      for (let j = 0; j <= ready; j += 3) {
        const u = z + side * (1 - (j + 0.25) / 11) * run,
          y = ground(x, u, b.map);
        const v = w * 0.39;
        for (const dir of [-1, 1]) {
          a.box(x + v * dir, y - 0.61, u, 0.29, 2.4, 0.32, timber);
          a.box(x + v * dir, y + 0.57, u, 0.25, 0.11, 0.28, fresh);
          a.beam(x - v * dir, y - 0.12, u, x + v * dir, y - 1.18, u, 0.18, plank);
        }
        a.box(x, y - 0.25, u, w + 0.38, 0.37, 0.35, plank);
      }
      for (let j = 0; j < ready; j++) {
        const u = z + side * (1 - (j + 0.5) / 10) * run,
          y = ground(x, u, b.map);
        a.box(x, y - 0.047, u, w - (j % 2) * 0.12, 0.23, run / 10 - 0.018, j % 3 === 1 ? fresh : plank);
        for (const dir of [-1, 1]) {
          a.box(x + dir * w * 0.45, y + 0.13, u, 0.23, 0.19, run / 10, iron);
          if (j % 3 === 0) a.box(x + dir * w * 0.45, y + 0.36, u, 0.15, 0.66, 0.16, timber);
        }
      }
      const u = z + side * (run + 1.24);
      const v = x + side * (w * 0.5 + 1.37),
        y = ground(v, u, b.map);
      for (let i = 0; i < 4; i++)
        a.box(
          v + (i % 2) * 0.2,
          y + i * 0.19 + 0.12,
          u,
          0.95,
          0.18,
          3.86,
          i % 2 ? fresh : plank,
          0.03,
          0,
          0.13,
        );
    }
  }
  const gate = b.engineering.gate;
  if (gate) {
    const y = ground(gate.x, gate.z, b.map);
    if (gate.masonry) {
      // Exposed brick courses, a chipped parapet and broken stone in the
      // expanding breach. Keep the centre open once the pioneers get in.
      const colours = [0xaf6648, 0xc88957, 0x995137, 0xb77450, 0xc58d67, 0xa16144];
      for (let row = 0; row < 9; row++)
        for (let i = 0; i < 14; i++) {
          const x = gate.x + (i - 6.5) * 0.86 + ((row % 2) - 0.5) * 0.34;
          const seed = i * 23 + row * 79,
            chipped = Math.sin(seed);
          const edge = Math.abs(x - gate.x) / 6.14 + 0.065 * chipped;
          const face = colours[seed % colours.length];
          if (
            gate.remaining <= 0 ||
            (edge - (0.12 * row) / 8 < (1 - gate.remaining) * 0.94 && gate.remaining < 0.99)
          ) {
            if (row % 2 === 1) continue;
            a.box(
              x,
              y + 0.1 + 0.13 * Math.abs(chipped),
              gate.z + 1.9 * Math.sin(seed * 9),
              0.69,
              0.33,
              0.56,
              face,
              chipped * 0.5,
              0,
              seed,
            );
          } else if (row < 8 || i % 3 !== 0) {
            a.box(
              x,
              y + 0.192 + row * 0.39,
              gate.z,
              0.847,
              0.377,
              row === 8 ? 2.24 : 2.02,
              row === 8 ? 0xe0b987 : face,
            );
            if (row === 5 && i % 3 === 1) a.box(x, y + 2.14, gate.z + 1.02, 0.33, 0.26, 0.04, 0x442521);
          }
        }
    } else
      for (const side of [-1, 1]) {
        for (let i = 0; i < 16; i++) {
          const x = side * (i * 0.375 + 0.195);
          const fallen = (i + 0.1) / 16 < 1 - gate.remaining;
          const h = 3.08 + Math.cos(i * 7) * 0.2;
          if (fallen) {
            const z = gate.z + 1.76 * Math.sin(i * 71);
            a.box(x, y + 0.12, z, 0.32, 0.25, h, plank, 0, 0, i * 1.92);
            continue;
          }
          a.box(x, y + h / 2, gate.z, 0.38, h, 0.62, i % 3 === 0 ? plank : timber);
          a.box(x, y + h, gate.z, 0.32, 0.11, 0.51, fresh);
          for (const lift of [0.5, 2.4]) {
            a.box(x, y + lift, gate.z + 0.34, 0.38, 0.24, 0.17, iron);
            a.box(x, y + lift, gate.z + 0.45, 0.06, 0.09, 0.1, 0x998269);
          }
          if (i % 4 === 0) a.beam(x, y + 0.1, gate.z + 1.52, x, y + 1.88, gate.z + 0.41, 0.31, plank);
        }
        if (gate.remaining > 0.55)
          a.beam(side * 0.29, y + 2.58, gate.z + 0.51, side * 5.72, y + 0.57, gate.z + 0.51, 0.32, 0xa9763e);
      }
  }
  // Scars open at the foot of a damaged building before the roof falls.
  for (const [f, damage] of b.engineering.hits) {
    if (b.ruins.has(f)) continue;
    for (let i = 0; i < Math.ceil(damage * 7); i++) {
      const x = f.x + f.w * Math.sin(i * 13.2 + 0.33),
        z = f.z + f.d + 0.32;
      const y = ground(x, z, b.map);
      a.box(x, y + 0.16, z, 0.54, 0.3, 0.38, i % 2 ? timber : 0x816b54, 0.23, i * 0.19, i * 5);
      a.box(x, y + f.height * (0.24 + 0.067 * i), z - 0.29, 0.39, 0.34, 0.15, iron, 0.09, 0.12, i * 0.8);
    }
  }
}
