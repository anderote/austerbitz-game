import { Sculpt } from './mesh';

// Ragged silk is built in narrow strips so the same wind bends every thread.
export function blackSilk() {
  const s = new Sculpt();
  s.box(0, 2.1, 0, 0.087, 4.2, 0.087, 0x382433);
  s.box(0, 4.15, 0, 0.52, 0.063, 0.11, 0xc19c53);
  s.box(0, 4.34, 0, 0.28, 0.32, 0.18, 0xcdb884, 0.8);
  for (let i = 0; i < 21; i++) {
    const x = 0.065 + 0.11 * i,
      lo = 2.24 + (i > 11 ? 0.13 * ((i * 7) % 4) : 0.08 * (i % 2));
    const hi = 3.97 - (i > 15 ? 0.12 * ((i * 2) % 5) : 0);
    s.tag = 10;
    s.box(x, (hi + lo) / 2, 0, 0.111, hi - lo, 0.064, 0x28142e);
    s.tag = 9;
    if (i < 19) s.box(x, hi, 0, 0.114, 0.051, 0.071, 0xcdb884);
    s.box(x, lo, 0, 0.111, 0.053, 0.079, 0xb6945a);
    if (i < 15)
      for (const dir of [-1, 1]) s.box(x, 3.12 + dir * (i - 7) * 0.077, 0, 0.112, 0.128, 0.082, 0x9a3559);
    if (i > 16) s.box(x, 2.47 - 0.065 * (i - 15), 0, 0.113, 0.09, 0.064, 0x582242);
  }
  s.box(0.89, 3.17, 0, 0.63, 0.62, 0.104, 0xe7d7ac);
  s.box(0.89, 2.82, 0, 0.39, 0.27, 0.113, 0xe7d7ac);
  for (const side of [-1, 1]) {
    s.box(0.89 + 0.158 * side, 3.18, 0, 0.159, 0.176, 0.121, 0x311832);
    s.box(0.89 + 0.053 * side, 2.77, 0, 0.04, 0.132, 0.121, 0x805d58);
  }
  s.box(0.89, 3, 0, 0.112, 0.109, 0.13, 0x231020);
  return s.geometry();
}
export function burial() {
  const s = new Sculpt();
  for (let i = 0; i < 6; i++) {
    const x = (i % 3) * 1.55 - 1.55,
      z = 1.15 - 2.35 * Math.floor(i / 3);
    const y = i === 1 ? 0.6 : 0.3,
      lean = (i - 2) * 0.096;
    s.box(x, 0.13, z, 1.25, 0.28, 2.1, 0x695440, lean * 0.18);
    s.box(x, 0.29, z, 1.03, 0.23, 1.88, 0x856b58);
    s.box(x, 0.412, z - 0.18, 0.76, 0.08, 1.2, 0x685240);
    s.box(x, 0.68 + y * 0.5, z - 0.71, 0.21, 1.06 + y, 0.23, 0x534239, lean);
    s.box(x - 0.38 * lean, 0.99 + y * 0.69, z - 0.71, 1, 0.17, 0.22, 0x70523e, lean);
    s.box(x, 0.77 + y * 0.56, z - 0.84, 0.38, 0.33, 0.045, 0xc1ad85, lean);
    s.box(x, 0.81 + y * 0.56, z - 0.868, 0.25, 0.052, 0.02, 0x524837, lean);
    if (i === 1 || i === 5) {
      s.box(x, 0.6, z + 0.4, 0.43, 0.38, 0.44, 0x161e31, lean, 0.2);
      s.box(x, 0.76, z + 0.44, 0.44, 0.067, 0.45, 0xc4994f, lean, 0.2);
    }
  }
  return s.geometry();
}
export function lamp() {
  const s = new Sculpt();
  s.box(0, 0.57, 0, 0.118, 1.14, 0.118, 0x412b2a);
  s.box(0, 1.09, 0, 0.495, 0.13, 0.495, 0x726054);
  s.box(0, 1.69, 0, 0.45, 0.118, 0.45, 0x3c2f3c);
  s.tag = 8;
  s.box(0, 1.395, 0, 0.345, 0.49, 0.345, 0xe089ff);
  s.tag = 0;
  for (const x of [-0.19, 0.19])
    for (const z of [-0.19, 0.19]) s.box(x, 1.35, z, 0.056, 0.62, 0.06, 0x562646);
  return s.geometry();
}
export function medalPin() {
  const s = new Sculpt();
  for (const i of [-1, 0, 1]) {
    s.box(0.15 + 0.078 * i, 1.17, -0.226, 0.068, 0.128, 0.037, i === 0 ? 0x375d94 : 0xa62d21);
    s.box(0.15 + 0.078 * i, 1.084, -0.246, 0.071, 0.076, 0.046, 0xffc55b, 0.71);
  }
  return s.geometry();
}
