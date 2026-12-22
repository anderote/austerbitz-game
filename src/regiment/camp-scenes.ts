import { standing } from './baggage';
import { greenBaize, infirmaryStage, quietPlot, rollCall, washStand } from './camp-rounds';
import { cart } from './rear-art';
import type { Campaign } from './regiment';
import type { Sculpt } from './mesh';
const oak = 0x78442d,
  wood = 0xad6e40,
  dark = 0x482e2b,
  red = 0xa72c29,
  cream = 0xffebc8,
  brass = 0xe9af4e;

export function cardTable(a: Sculpt) {
  a.local(greenBaize.x, 0, greenBaize.z, 0, () => {
    for (const x of [-0.54, 0.54]) for (const z of [-0.54, 0.54]) a.box(x, 0.38, z, 0.12, 0.77, 0.12, oak);
    a.box(0, 0.75, 0, 1.33, 0.15, 1.33, wood);
    a.box(0, 0.83, 0, 1.25, 0.02, 1.25, 0x255546);
    for (let i = 0; i < 4; i++) {
      a.local(0, 0, 0, (i * Math.PI) / 2, () => {
        a.box(0, 0.408, 0.98, 0.58, 0.1, 0.49, wood);
        for (const x of [-0.21, 0.21]) a.box(x, 0.2, 0.98, 0.077, 0.4, 0.4, dark);
        // The trick in progress, one card from each side.
        const v = i === 2 ? 0.31 : 0.22;
        a.box(0.075, 0.856, v, 0.129, 0.025, 0.187, cream, 0, 0, 0.21);
        a.box(0.075, 0.872, v, 0.062, 0.01, 0.063, i % 3 === 0 ? 0x21213d : red, 0, 0, 0.92);
      });
    }
    for (let i = 0; i < 8; i++)
      a.cone(
        0.364 + 0.069 * Math.sin(3 * i),
        0.845 + i * 0.009,
        0.365 + 0.081 * Math.cos(i),
        0.05,
        0.05,
        0.012,
        7,
        i % 2 ? brass : cream,
      );
    a.cone(-0.45, 0.85, -0.46, 0.083, 0.087, 0.17, 9, 0xb87741);
    a.cone(-0.45, 1.02, -0.46, 0.067, 0.065, 0.013, 9, dark);
  });
}
export function laundry(a: Sculpt, color: number) {
  for (const x of [-1.56, 1.56]) a.box(x, 1.17, -0.75, 0.093, 2.34, 0.093, oak);
  for (let i = 0; i < 2; i++)
    a.box((i ? 1 : -1) * 0.78, 2.14, -0.75, 1.63, 0.033, 0.035, dark, i ? 0.095 : -0.095);
  for (let i = -1; i <= 1; i++) {
    const dye = i ? cream : color;
    a.local(i * 0.91, i === 0 ? -0.086 : 0, -0.75, -0.046 + i * 0.08, () => {
      a.box(0, 1.71, 0, 0.61, 0.923, 0.086, dye, 0, 0.025);
      for (const side of [-1, 1]) {
        a.box(side * 0.341, 1.97, 0, 0.187, 0.415, 0.093, dye, side * 0.16);
        a.box(side * 0.25, 2.17, 0, 0.052, 0.129, 0.113, wood);
        if (!i) a.box(side * 0.369, 1.82, 0, 0.202, 0.105, 0.099, red, side * 0.16);
      }
      a.box(0, 2.134, 0.03, 0.18, 0.111, 0.09, i ? 0xc0b3a3 : brass);
      if (!i) for (let k = 0; k < 5; k++) a.box(0, 1.93 - 0.126 * k, 0.056, 0.042, 0.042, 0.03, brass);
    });
  }
  a.cone(-0.37, 0.053, 0.53, 0.49, 0.59, 0.694, 14, wood);
  for (const y of [0.12, 0.58]) a.cone(-0.37, y, 0.53, 0.492 + y * 0.156, 0.5 + y * 0.156, 0.056, 14, dark);
  a.cone(-0.37, 0.748, 0.53, 0.525, 0.525, 0.027, 15, 0x80afb7);
  for (let j = 0; j < 6; j++)
    a.box(
      -0.67 + 0.16 * Math.cos(j),
      0.78,
      0.52 + 0.21 * Math.sin(j),
      0.103,
      0.037,
      0.128,
      0xe9faff,
      0,
      0,
      j * 0.7,
    );
  for (let i = 0; i < 4; i++)
    a.box(0.68, 0.105 + i * 0.158, 0.44, 0.64, 0.17, 0.73, i % 2 ? cream : 0xb7bfc9, 0, 0, i * 0.09);
}
export function remembrance(a: Sculpt, c: Campaign) {
  const { markers, recent } = rollCall(c);
  if (!markers) return;
  a.local(quietPlot.x, 0, quietPlot.z, 0, () => {
    for (let i = 0; i < markers; i++) {
      const x = ((i % 3) - 1) * 1.56,
        z = -Math.floor(i / 3) * 2.37;
      a.local(x, 0, z, 0.061 * Math.cos(i), () => {
        a.box(0, 0.064, 0, 1.13, 0.131, 1.97, 0x503129);
        a.box(0, 0.161, 0, 1.01, 0.097, 1.84, i < recent ? 0x885239 : 0x756143);
        if (recent && !i) {
          // The last grave is still open.
          a.box(0, 0.218, 0, 0.842, 0.041, 1.62, 0x2f2226);
          for (let j = 0; j < 7; j++)
            a.box(
              0.62,
              0.183,
              -0.73 + j * 0.249,
              0.39,
              0.3 + 0.15 * Math.sin(j * 1.53),
              0.34,
              0x744232,
              0,
              0.19,
            );
        }
        a.box(0, 0.772, -0.822, 0.155, 1.56, 0.129, oak);
        a.box(0, 1.156, -0.822, 0.865, 0.163, 0.133, wood);
        a.box(0, 0.961, -0.746, 0.36, 0.16, 0.05, cream);
        if (i % 3 === 0) {
          a.cone(0, 1.569, -0.822, 0.217, 0.231, 0.312, 9, 0x272238);
          a.cone(0, 1.831, -0.822, 0.233, 0.241, 0.046, 9, red);
          a.box(0, 1.702, -0.602, 0.117, 0.11, 0.043, brass);
        }
      });
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) a.box(side * 2.74, 0.497, 1.49 - j * 2.45, 0.141, 0.994, 0.14, oak);
      for (const h of [0.42, 0.82]) a.box(side * 2.74, h, -2.16, 0.099, 0.094, 7.45, wood);
      for (let j = 0; j < 4; j++) {
        const x = side * (2.3 - 0.48 * j);
        a.cone(x, 0.065, 1.1, 0.066, 0.075, 0.31, 6, cream);
        a.cone(x, 0.368, 1.1, 0.058, 0.018, 0.16, 6, 0xffb431);
      }
    }
    if (recent) {
      a.local(-0.6, 0, 2.68, 0, () => {
        for (const end of [-0.75, 0.75]) a.box(end, 0.26, 0, 0.137, 0.52, 0.657, oak);
        a.box(0, 0.57, 0, 2.1, 0.226, 0.76, dark);
        for (const [i, col] of [0x244485, cream, red].entries()) {
          a.box((i - 1) * 0.68, 0.72, 0, 0.701, 0.124, 0.774, col);
          for (const side of [-1, 1]) a.box((i - 1) * 0.68, 0.558, side * 0.391, 0.702, 0.4, 0.044, col);
        }
      });
    }
  });
}

export function medicalYard(a: Sculpt, c: Campaign) {
  const n = infirmaryStage(c);
  if (n < 0) return;
  if (n >= 1) {
    a.box(12.21, 0.69, -6.51, 2.16, 0.27, 0.66, wood);
    for (const x of [11.4, 13.01]) a.box(x, 0.31, -6.51, 0.18, 0.6, 0.58, oak);
    for (let i = 0; i < 7; i++) {
      const x = 11.49 + i * 0.214;
      a.cone(x, 0.831, -6.42, 0.095, 0.078, 0.19, 7, [0x336157, 0x87472d, 0x556881][i % 3]);
      a.cone(x, 1.018, -6.42, 0.048, 0.045, 0.083, 7, cream);
    }
  }
  if (n >= 2) {
    for (const side of [-1, 1])
      for (const z of [-6.83, -2.74]) a.box(12.34 + side * 3.08, 1.34, z, 0.115, 2.73, 0.122, oak);
    for (let j = 0; j < 5; j++) {
      const x = 9.66 + j * 1.34;
      a.box(x, 2.8, -5.49, 1.38, 0.102, 3.61, j % 2 ? 0xbb9f7b : cream, 0, 0.115);
      a.box(x, 2.48, -3.68, 1.38, 0.232, 0.062, j % 2 ? 0xb54832 : cream);
    }
  }
  if (n >= 3) {
    a.local(
      21.78,
      0,
      -0.32,
      -0.12,
      () => {
        cart(a, 0);
        for (const side of [-1, 1]) {
          a.box(0, 1.65, side * 1.16, 1.24, 0.97, 0.06, cream);
          a.box(0, 1.64, side * 1.2, 0.772, 0.212, 0.049, red);
          a.box(0, 1.64, side * 1.2, 0.212, 0.772, 0.049, red);
        }
      },
      0.82,
    );
  }
  if (n >= 4) {
    for (const side of [-1, 1]) {
      const x = 14.7 + side * 2.28;
      a.box(x, 1.45, -1.82, 0.18, 2.9, 0.16, dark);
      a.box(x, 2.56, -1.53, 0.148, 0.16, 0.76, wood);
      a.box(x, 2.23, -1.22, 0.22, 0.492, 0.236, 0xffcd6d);
      a.cone(x, 2.46, -1.22, 0.269, 0.103, 0.196, 6, oak);
      a.box(x, 1.177, -1.851, 0.58, 0.83, 0.48, 0x80583e);
    }
  }
  if (n >= 5) {
    for (let j = 0; j < 4; j++) {
      const x = 10.71 + j * 1.89;
      a.box(x, 3.34, -0.84, 1.94, 0.107, 3.16, j % 2 ? cream : 0xd6c1a9, 0, 0.176);
      a.box(x, 3.006, 0.72, 1.94, 0.28, 0.105, 0x21444b);
      a.box(x, 3.018, 0.791, 0.209, 0.21, 0.042, brass);
      a.box(x, 1.46, 0.65, 0.087, 2.92, 0.087, oak);
    }
  }
}

export function campScenes(a: Sculpt, c: Campaign, coat: number) {
  cardTable(a);
  remembrance(a, c);
  if (standing(c, 'ward')) {
    a.local(washStand.x, 0, washStand.z, 0, () => laundry(a, coat), 0.9);
    medicalYard(a, c);
  }
}
