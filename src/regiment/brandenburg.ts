import type { Sculpt } from './mesh';

// A bay is held up by a pair of columns. Draw the architrave only as
// far as the adjacent bay's half span so the five passages stay open
// at street level. The centre passage is wider for the state carriage.
export const colonnade = [-19, -12, -5, 5, 12, 19];
export function brandenburg(a: Sculpt, index: number) {
  const stone = 0xd5b987,
    sun = 0xf0d69f,
    shade = 0xa58662,
    cut = 0x84684f,
    patina = 0x417465,
    bronze = 0x275048;
  const mid = colonnade[index],
    edge = Math.abs(mid) === 19;
  const l = (mid - (colonnade[index - 1] ?? mid - 5.5)) / 2;
  const r = ((colonnade[index + 1] ?? mid + 5.5) - mid) / 2;
  const dx = (r - l) * 0.5,
    span = l + r;
  // The walls between the Doric colonnades line up with their shafts.
  a.box(0, 3.78, 0, 1.16, 8.05, 5.48, shade);
  for (const side of [-1, 1]) {
    const z = side * 2.75;
    a.box(0, 0.19, z, 2.34, 0.64, 2.34, shade);
    a.cone(0, 0.45, z, 1.06, 0.83, 7.35, 12, stone);
    a.cone(0, 7.69, z, 0.86, 1.07, 0.4, 12, sun);
    a.box(0, 8.12, z, 2.3, 0.28, 2.3, stone);
    a.box(side * 0.64, 4.56, 0, 0.18, 4.04, 2.96, cut);
    a.box(side * 0.73, 4.56, 0, 0.17, 3.78, 2.72, stone);
  }
  for (const [y, h, d, c] of [
    [8.62, 0.76, 7.32, stone],
    [9.03, 0.12, 7.64, sun],
    [9.51, 0.92, 7.26, shade],
    [10.12, 0.37, 8.21, sun],
    [10.34, 0.12, 8.41, cut],
    [10.53, 0.34, 8.83, sun],
    [11.26, 1.17, 6.14, stone],
    [11.96, 0.33, 6.55, sun],
    [12.21, 0.18, 6.81, patina],
  ])
    a.box(dx, y, 0, span + 0.01, h, d, c);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) a.box(-l + ((j + 0.5) * span) / 5, 9.52, 3.71 * s, 0.24, 0.8, 0.23, stone);
    a.box(dx, 11.31, 3.08 * s, span - 0.65, 0.71, 0.09, shade);
    for (let j = -1; j < 2; j++) a.box(dx + j * 1.27, 11.34, 3.16 * s, 0.49, 0.48, 0.17, sun, j * 0.31);
    if (edge) a.box(0, 11.28, 2.98 * s, 0.8, 1.16, 0.53, sun);
  }
  if (Math.abs(mid) !== 5) return;
  const side = Math.sign(mid),
    x = -mid + side * 2.2;
  a.box(x, 12.42, 0, 4.42, 0.4, 5.2, shade);
  a.box(x, 12.69, 0, 4.45, 0.22, 5.4, sun);
  a.box(x, 12.88, 0, 4.43, 0.21, 5.5, patina);
  // Schadow's quadriga looks east, down the avenue. This is the 1806
  // version, before the addition of the Iron Cross on its return.
  for (const h of [0.91, 2.64]) {
    const X = -mid + h * side;
    a.box(X, 14.41, -0.57, 1.08, 1.18, 2.38, bronze, 0.04, 0.07);
    a.beam(X, 14.39, -1.28, X + 0.14 * side, 15.72, -1.88, 0.79, patina);
    a.box(X + 0.14 * side, 15.79, -2.11, 0.62, 0.63, 1.06, bronze, 0, -0.48);
    a.box(X + 0.14 * side, 16.13, -1.88, 0.42, 0.59, 0.27, patina);
    for (const leg of [-1, 1]) {
      a.beam(X + 0.31 * leg, 14.17, 0.16, X + 0.42 * leg, 12.95, 0.33 - 0.19 * leg, 0.29, bronze);
      a.beam(X + 0.31 * leg, 14.28, -1.32, X + 0.32 * leg, 13.71, -1.75 - 0.21 * leg, 0.31, bronze);
      a.beam(
        X + 0.32 * leg,
        13.71,
        -1.75 - 0.21 * leg,
        X + 0.36 * leg,
        13.07,
        -1.82 - 0.24 * leg,
        0.2,
        bronze,
      );
    }
    a.beam(X, 14.84, -1.36, -mid + side * 0.38, 14.97, 1.23, 0.095, bronze);
  }
  a.box(-mid + side * 0.68, 13.65, 1.43, 1.36, 1.14, 1.86, patina);
  a.box(-mid + side * 1.39, 13.72, 1.52, 0.32, 1.27, 1.27, bronze, 0.1, 0.65);
  if (side > 0) return;
  a.cone(-mid, 13.74, 1.35, 0.82, 0.41, 2.49, 6, patina);
  a.box(-mid, 16.53, 1.25, 0.72, 0.8, 0.74, bronze);
  for (const s of [-1, 1]) {
    a.beam(-mid, 15.52, 1.3, -mid + s * 1.98, 17.58, 2.2, 0.66, patina, 0.37);
    a.beam(-mid, 15.68, 1.15, -mid + s * 0.9, 15.39, 0.29, 0.28, bronze);
  }
  a.box(-mid + 0.9, 16.29, 0.27, 0.12, 3.25, 0.12, bronze);
  for (let k = 0; k < 8; k++) {
    const theta = (k * Math.PI) / 4;
    a.box(
      -mid + 0.9 + 0.51 * Math.cos(theta),
      18.28 + 0.51 * Math.sin(theta),
      0.27,
      0.14,
      0.49,
      0.15,
      patina,
      theta,
    );
  }
}
