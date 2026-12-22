import type { Sculpt } from './mesh';

const brick = 0xa7452f,
  fired = 0x732b22,
  lime = 0xe2ba8e,
  dark = 0x332428,
  slate = 0x344451,
  copper = 0x398076,
  brass = 0xf1bd52;

// The two halves leave the street and the sentries beneath it open.
// Lübeck's middle Mill Gate still had its late seventeenth-century caps
// in 1806. The Holsten towers are round with much steeper roofs.
export function brickGate(a: Sculpt, east: boolean, round: boolean) {
  const side = east ? -1 : 1,
    n = round ? 12 : 6,
    h = round ? 13.6 : 10.8;
  a.cone(0, -0.75, 0, 3.46, 3.45, h + 0.75, n, brick);
  for (const [y, w, c] of [
    [0, 3.57, 0x89736a],
    [4.65, 3.49, fired],
    [5, 3.5, lime],
    [8.34, 3.53, fired],
    [h - 0.6, 3.67, lime],
    [h - 0.22, 3.81, fired],
  ])
    a.cone(0, y, 0, w, w, 0.38, n, c);
  for (let i = 0; i < n; i++)
    a.local(0, 0, 0, (2 * Math.PI * i) / n + Math.PI / 2 + Math.PI / n, () => {
      const z = round ? 3.37 : 3.02;
      if (!round) a.box(1.68, 5.26, z, 0.24, 10.5, 0.29, lime);
      for (const y of [3.16, 6.81, h - 1.65]) {
        a.box(0, y, z, 0.78, 1.52, 0.2, fired);
        a.box(0, y, z + 0.12, 0.41, 1.21, 0.17, dark);
        a.box(0, y - 0.72, z + 0.15, 0.86, 0.15, 0.23, lime);
      }
    });
  if (round) a.cone(0, h, 0, 3.99, 0.13, 7.89, n, slate);
  else {
    a.cone(0, h, 0, 3.87, 2.66, 1.36, n, copper);
    a.cone(0, h + 1.32, 0, 2.66, 1.19, 0.93, n, copper);
    a.cone(0, h + 2.25, 0, 1.17, 1.39, 0.73, n, slate);
    a.cone(0, h + 2.96, 0, 1.78, 0.16, 1.6, n, copper);
  }
  a.cone(0, h + (round ? 7.7 : 4.49), 0, 0.28, 0.05, 1.36, 6, brass);
  const top = round ? 11.6 : 9.32;
  for (let i = 0; i < 10; i++) {
    const x = (i + 0.5) * 0.44,
      y = 3.65 + Math.sqrt(4.4 * 4.4 - x * x);
    a.box(side * (7.5 - x), (top + y) / 2, 0, 0.46, top - y, 4.56, brick);
    for (const s of [-1, 1])
      a.box(side * (7.5 - x), y + 0.23, 2.36 * s, 0.44, 0.47, 0.27, i % 2 ? fired : lime);
  }
  for (const y of [top - 0.34, top]) {
    a.box(side * 5.1, y, 0, 4.81, 0.34, 4.97, y === top ? lime : fired);
  }
  for (let j = 0; j < 4; j++) {
    const w = 4.5 - j * 1.13;
    a.box(side * (7.5 - w / 2), top + 0.69 + j * 0.9, 0, w, 0.98, 4.7, brick);
    a.box(side * (7.5 - w / 2), top + 1.17 + j * 0.9, 0, w + 0.18, 0.18, 4.95, lime);
    for (const sign of [-1, 1])
      a.box(side * (7.5 - w + 0.61), top + 0.64 + j * 0.9, sign * 2.38, 0.38, 0.61, 0.18, dark);
  }
  if (round)
    for (const sign of [-1, 1])
      for (const x of [4.13, 5.91, 7.16]) a.box(side * x, top - 1.89, sign * 2.32, 0.5, 1.52, 0.18, dark);
}

export function minster(a: Sculpt) {
  a.box(0, 5.6, -0.65, 10.71, 12.5, 13.15, brick);
  for (const s of [-1, 1]) {
    a.box(2.72 * s, 14.45, -0.65, 8.29, 0.52, 14.69, fired, -s * 0.87);
    a.box(s * 5.47, 10.55, -0.65, 0.46, 0.34, 13.69, lime);
    for (const z of [-5.53, -2.33, 0.87]) {
      a.box(s * 5.51, 4.67, z - 1.63, 0.82, 9.6, 0.77, brick);
      a.box(s * 5.78, 4.02, z - 1.63, 0.96, 8, 0.8, fired);
      a.box(s * 5.46, 5.81, z, 0.39, 6.56, 1.83, lime);
      a.box(s * 5.57, 5.81, z, 0.32, 6.23, 1.57, dark);
      a.box(s * 5.76, 5.81, z, 0.16, 6.34, 0.12, lime);
    }
    a.local(s * 3.42, 0, 4.86, 0, () => {
      a.box(0, 8.62, 0, 5.73, 18.1, 5.8, brick);
      for (const y of [1.05, 7.1, 10.38, 16.66, 17.37])
        a.box(0, y, 0, 6.07, 0.33, 6.16, y === 16.66 ? fired : lime);
      for (let j = 0; j < 4; j++)
        a.local(0, 0, 0, (j * Math.PI) / 2, () => {
          for (const x of [-1.37, 0, 1.37]) {
            a.box(x, 13.6, 2.96, 1.03, 4.63, 0.2, fired);
            a.box(x, 13.6, 3.06, 0.7, 4.24, 0.13, dark);
            a.box(x, 13.6, 3.13, 0.12, 4.2, 0.08, lime);
            a.box(x, 8.76, 3.03, 0.68, 2.02, 0.3, lime);
          }
          a.box(-2.61, 8.44, 2.89, 0.73, 17.1, 0.8, brick);
        });
      a.cone(0, 17.5, 0, 4.39, 3, 2.1, 4, copper, Math.PI / 4);
      a.cone(0, 19.37, 0, 2.94, 0.14, 10.8, 8, copper);
      a.cone(0, 30, 0, 0.24, 0.18, 0.63, 6, brass);
      a.box(0, 31, 0, 0.15, 1.57, 0.15, brass);
      a.box(0, 31.27, 0, 1.07, 0.15, 0.15, brass);
    });
  }
  a.box(0, 4.75, 6.97, 5.15, 10.24, 1.43, fired);
  a.box(0, 2.14, 7.79, 3.08, 4.55, 0.43, dark);
  a.box(0, 4.42, 7.81, 2.18, 2.18, 0.36, dark, Math.PI / 4);
  a.box(0, 2.33, 8.06, 0.19, 4.88, 0.08, brick);
  a.box(0, 7.13, 7.86, 1.71, 1.74, 0.22, lime, Math.PI / 4);
}
