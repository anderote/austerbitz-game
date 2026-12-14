import { Sculpt, shade } from './mesh';
export type MillSite = { x: number; y: number; z: number; yaw: number; scale: number };
const wood = 0x54352a,
  pine = 0x986341,
  roof = 0x9f3521;
export function tower(s: Sculpt, m: MillSite, winter: boolean) {
  const slate = winter ? 0x8e98a8 : roof;
  s.local(
    m.x,
    m.y,
    m.z,
    m.yaw,
    () => {
      const n = 12,
        a = Math.PI / n;
      s.tag = 2;
      s.cone(0, -2, 0, 4.18, 3.419, 4.1, n, 0xbda085, a);
      s.tag = 5;
      s.cone(0, 2, 0, 3.43, 2.368, 6.85, n, 0xf1d8af, a);
      s.tag = 0;
      for (const h of [1.98, 4.481, 8.16, 8.61]) {
        const r = 3.85 - h * 0.156;
        s.cone(0, h, 0, r, r, 0.17, n, wood, a);
      }
      for (let j = 0; j < n; j++) {
        s.local(0, 0, 0, j * 2 * a, () => {
          s.beam(0.887, 2, 3.346, 0.644, 8.71, 2.309, 0.107, pine);
          if (j === 0) {
            s.box(0, 1.34, 3.682, 1.63, 2.92, 0.76, wood);
            for (let k = -2; k <= 2; k++)
              s.box(k * 0.283, 1.226, 4.082, 0.271, 2.504, 0.07, k % 2 ? 0x844732 : 0x9f5d37);
            for (const h of [0.73, 2.13]) s.box(0, h, 4.129, 1.4, 0.139, 0.079, wood);
            s.beam(-0.68, 0.788, 4.144, 0.689, 2.1, 4.144, 0.143, pine);
          } else if (j % 2 === 0) {
            const z = j % 4 === 0 ? 2.824 : 3.164;
            const y = j % 4 === 0 ? 6.63 : 3.39;
            s.box(0, y, z - 0.07, 1.111, 1.524, 0.51, wood);
            s.box(0, y, z + 0.198, 0.825, 1.251, 0.051, 0x282023);
            s.box(0, y, z + 0.253, 0.087, 1.254, 0.081, 0xd39f62);
            s.box(0, y, z + 0.253, 0.916, 0.084, 0.081, 0xd39f62);
            s.box(0, y - 0.79, z + 0.23, 1.229, 0.165, 0.382, 0xb47f52);
          }
          s.box(0, 4.55, 3.444, 1.923, 0.162, 1.36, pine);
          s.box(0.85, 4.94, 3.968, 0.11, 0.97, 0.127, wood);
          s.box(0, 5.41, 3.968, 2.149, 0.09, 0.13, wood);
          s.beam(0.753, 3.71, 3.085, 0.835, 4.498, 4.111, 0.119, wood);
        });
      }
      s.tag = 3;
      s.cone(0, 8.81, 0, 3.236, 0.15, 3.73, n, slate, a);
      for (let i = 0; i < 6; i++)
        s.cone(0, 8.81 + i * 0.601, 0, 3.32 - i * 0.493, 3.213 - i * 0.493, 0.104, n, shade(slate, 0.74), a);
      s.tag = 0;
      s.cone(0, 12.49, 0, 0.193, 0.062, 1.26, 7, wood);
      s.cone(0, 13.632, 0, 0.216, 0.094, 0.3, 7, 0xe5af37);
      s.box(0, 8, 3.2, 1.286, 1.328, 2.327, wood);
      s.box(0, 8, 4.47, 0.589, 0.59, 0.95, pine);
    },
    m.scale,
  );
}
export function sails() {
  const s = new Sculpt();
  for (let j = 0; j < 4; j++) {
    const a = j * Math.PI * 0.5;
    function bar(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
      s.box(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z, w, h, d, c, a);
    }
    bar(0, 3.572, 0, 0.208, 7.23, 0.203, wood);
    s.tag = 6;
    for (let k = 0; k < 6; k++)
      bar(-0.748, 2.11 + k * 0.827, 0.035, 1.277, 0.857, 0.075, k % 2 ? 0xf1dcb0 : 0xe3cba0);
    s.tag = 0;
    for (let k = 0; k < 10; k++) bar(-0.695, 1.67 + k * 0.562, 0.083, 1.512, 0.078, 0.093, pine);
    bar(-1.39, 4.139, 0, 0.098, 5.34, 0.119, wood);
    bar(-0.07, 6.61, 0.115, 0.341, 0.42, 0.12, roof);
  }
  s.box(0, 0, 0.132, 0.746, 0.746, 0.339, wood, 0.48);
  s.box(0, 0, 0.343, 0.41, 0.41, 0.187, 0xd0a463);
  return s.geometry();
}
