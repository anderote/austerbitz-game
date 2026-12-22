import type { Sculpt } from './mesh';
import type { Finish } from './settlements';

// Sun-dried mud brick, dressed stone and timber. The shaduf straddles
// a shallow feeder ditch, with a suspended bucket and counterweight.
export function easternLandmark(a: Sculpt, finish: Finish) {
  const dark = 0x4b3524,
    palm = 0x90603a,
    stone = 0xc59861,
    lime = 0xf5d598,
    lapis = 0x2d6564;
  if (finish === 'lift') {
    for (const x of [-1.22, 1.22]) {
      a.beam(x, -0.52, 0, x, 3.61, 0, 0.29, palm);
      for (const sign of [-1, 1]) a.beam(x, -0.2, sign * 1.25, x, 1.43, 0, 0.17, dark);
    }
    a.beam(-1.57, 3.34, 0, 1.57, 3.34, 0, 0.21, dark);
    a.beam(0, 4.07, -1.74, 0, 2.23, 2.78, 0.16, 0xad7b41);
    a.box(0, 3.68, -1.55, 1.03, 0.94, 0.82, 0xa56239);
    a.beam(0, 2.3, 2.54, 0, 0.49, 2.54, 0.045, dark);
    a.cone(0, 0.19, 2.54, 0.31, 0.43, 0.54, 8, dark);
    a.cone(0, 0.71, 2.54, 0.4, 0.36, 0.05, 8, 0x537771);
    for (const z of [-1.21, -0.8, -0.37]) a.box(-1.56, 0.13, z, 1.45, 0.3, 0.36, stone);
    return;
  }
  if (finish === 'cistern') {
    a.cone(0, -0.87, 0, 2.64, 2.31, 1.2, 12, 0x9f784a);
    a.cone(0, 0.21, 0, 2.24, 2.24, 0.72, 12, lime);
    a.cone(0, 0.94, 0, 1.81, 1.81, 0.07, 12, 0x325959);
    for (const s of [-1, 1]) a.box(s * 1.82, 1.76, 0, 0.27, 3.01, 0.28, palm);
    a.box(0, 3.1, 0, 4.25, 0.24, 0.32, dark);
    a.beam(0.57, 3.13, 0, 0.57, 1.35, 0, 0.07, 0xc6a869);
    a.cone(0.57, 1.26, 0, 0.3, 0.41, 0.61, 7, palm);
    return;
  }
  if (finish === 'obelisk') {
    a.box(0, -0.12, 0, 3.8, 1.7, 3.8, 0x9e6247);
    a.box(0, 0.82, 0, 3.43, 0.51, 3.43, 0xb57e58);
    a.cone(0, 1, 0, 1.96, 1.16, 15.3, 4, 0xb26d4b, Math.PI / 4);
    a.cone(0, 16.26, 0, 1.16, 0, 1.83, 4, 0xd69765, Math.PI / 4);
    for (let j = 0; j < 18; j++)
      for (const s of [-1, 1]) {
        const y = 1.96 + j * 0.774,
          r = (1.96 - (0.8 * (y - 1)) / 15.3) * 0.707;
        a.box(0, y, r * s, 0.44 + (j % 3) * 0.095, 0.091, 0.05, 0x8c4b34);
        a.box((j % 2 ? -1 : 1) * 0.08, y - 0.2, r * s, 0.093, 0.24, 0.061, 0x8c4b34);
        a.box(r * s, y, 0, 0.052, 0.14, 0.42, 0x8c4b34);
      }
    return;
  }
  // An open arcade at the entrance, an octagonal drum and a small minaret.
  a.box(0, 2, 0, 10.5, 6, 8.63, stone);
  a.box(0, 4.93, 0, 10.91, 0.46, 9.02, lime);
  a.box(0, 5.37, 0, 10.05, 0.48, 8.24, 0x986e42);
  for (let i = 0; i < 15; i++)
    for (const side of [-1, 1]) a.box((i - 7) * 0.73, 5.5, 4.27 * side, 0.45, 0.92, 0.38, lime);
  a.cone(-0.76, 5.23, 0, 3.22, 3.22, 1.15, 8, lime);
  for (let j = 0; j < 6; j++) {
    const y = j / 6,
      t = (j + 1) / 6;
    a.cone(
      -0.76,
      6.34 + y * 3,
      0,
      3.1 * Math.sqrt(1 - y * y),
      3.1 * Math.sqrt(1 - t * t),
      0.54,
      12,
      j % 2 ? 0xe6cb98 : 0xf0d7ae,
    );
  }
  a.cone(-0.76, 9.24, 0, 0.25, 0.06, 1, 7, 0xe9a449);
  for (const side of [-1, 1])
    for (const x of [-3.67, -1.84, 0, 1.84, 3.67]) {
      const h = x === 0 ? 2.91 : 2;
      a.box(x, 2, side * 4.35, 1.2, h, 0.12, dark);
      a.cone(x, 2 + 0.5 * h, side * 4.34, 0.64, 0, 0.83, 4, dark, Math.PI / 4);
      a.box(x, 2, side * 4.47, 0.13, h, 0.1, lapis);
      a.box(x, 1 + 0.3 * h, side * 4.48, 1.29, 0.15, 0.14, lime);
    }
  for (let i = 0; i < 4; i++) a.box(0, 0.2 * i, 4.94 - 0.2 * i, 2.62, 0.32, 0.92, lime);
  const x = 3.92,
    z = -2.67;
  a.cone(x, 4.85, z, 1.31, 1.08, 5.45, 8, lime);
  for (const h of [7.56, 10.11]) {
    a.cone(x, h - 0.41, z, 1.21, 1.6, 0.43, 10, lapis);
    a.cone(x, h, z, 1.66, 1.66, 0.32, 12, lime);
  }
  a.cone(x, 10.37, z, 0.91, 0.53, 1.59, 8, stone);
  a.cone(x, 11.92, z, 0.85, 0.04, 2, 8, lapis);
  a.cone(x, 13.76, z, 0.11, 0.065, 0.62, 6, 0xeaba50);
}
