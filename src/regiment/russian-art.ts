import type { Feature } from './geography';
import { shade, type Sculpt } from './mesh';

const brass = 0xe1a02f,
  light = 0xffdb72,
  iron = 0x29323e,
  pine = 0x315e57,
  limestone = 0xf4dfb0;
const darkBrick = 0x8a4331,
  mortar = 0xcd9672;
function cupola(a: Sculpt, x: number, y: number, z: number, k: number, roof: number) {
  a.local(
    x,
    y,
    z,
    0,
    () => {
      a.cone(0, -0.21, 0, 1.1, 1.04, 1.85, 10, limestone);
      for (let i = 0; i < 5; i++)
        a.local(0, 0.69, 0, i * Math.PI * 0.4, () => {
          a.box(0, 0, 1.02, 0.22, 0.93, 0.14, 0x4f4845);
          a.box(0.55, 0.03, 0.84, 0.18, 1.46, 0.18, 0xffefc1);
        });
      a.cone(0, 1.49, 0, 1.2, 1.22, 0.23, 10, roof);
      a.cone(0, 1.7, 0, 1, 1.39, 0.62, 10, shade(roof, 0.8));
      a.cone(0, 2.31, 0, 1.39, 1.2, 0.58, 10, roof);
      a.cone(0, 2.88, 0, 1.2, 0.44, 0.79, 10, shade(roof, 1.19));
      a.cone(0, 3.65, 0, 0.44, 0.1, 0.65, 10, roof);
      a.cone(0, 4.15, 0, 0.22, 0.22, 0.32, 6, brass);
      a.box(0, 4.97, 0, 0.12, 1.34, 0.12, light);
      a.box(0, 5.21, 0, 0.84, 0.12, 0.12, light);
      a.box(0, 4.72, 0, 0.53, 0.1, 0.11, light, -0.32);
    },
    k,
  );
}
// A group of five domes forms the skyline even at command distance.
function church(a: Sculpt, variant: number, snow: boolean) {
  const plaster = [0xf3cc78, 0xebdec0, 0x9ab6aa, 0xedce9d][variant % 4];
  const roof = snow ? 0xb8cfca : pine;
  a.box(0, 0.27, 0, 11.13, 2.18, 9.56, 0x807166);
  a.box(0, 4.32, 0, 10.24, 7.46, 9.13, plaster);
  for (const y of [1.3, 4.64, 7.74, 8.03]) a.box(0, y, 0, 10.64, 0.28, 9.44, limestone);
  for (let i = 0; i < 4; i++)
    a.local(0, 0, 0, (i * Math.PI) / 2, () => {
      const u = i % 2 ? 5.1 : 4.56;
      for (const x of [-4.31, -1.53, 1.53, 4.31]) {
        a.box(x, 4.52, u, 0.42, 6.29, 0.48, limestone);
        a.box(x, 7.38, u, 0.72, 0.52, 0.75, 0xffedc2);
      }
      for (const x of [-2.87, 0, 2.87]) {
        a.box(x, 6.08, u + 0.08, 1.21, 2.2, 0.19, limestone);
        a.box(x, 6.05, u + 0.21, 0.76, 1.72, 0.16, iron);
        a.box(x, 5.64, u + 0.3, 0.76, 0.11, 0.12, brass);
        if (x) {
          a.box(x, 2.69, u + 0.12, 1.28, 2.13, 0.19, limestone);
          a.box(x, 2.73, u + 0.23, 0.84, 1.61, 0.11, 0x6c5245);
        } else {
          a.box(x, 2.56, u + 0.14, 2.53, 3.92, 0.52, limestone);
          a.box(x, 2.34, u + 0.43, 1.62, 3.45, 0.22, 0x4b3226);
          a.box(x, 2.34, u + 0.57, 0.12, 3.45, 0.1, brass);
          a.cone(0, 4.51, u, 1.94, 0, 0.92, 4, roof, Math.PI / 4);
        }
      }
    });
  a.box(0, 8.27, 0, 10.95, 0.43, 9.81, roof);
  a.cone(0, 8.46, 0, 5.28, 3.7, 1.02, 8, roof, 0.4);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) cupola(a, sx * 3.32, 8.46, sz * 2.69, 1.06, variant % 2 ? 0xb88128 : 0x328379);
  cupola(a, 0, 9.37, 0, 1.62, brass);
}

export function russianLandmark(a: Sculpt, f: Feature, snow: boolean) {
  const { finish, variant = 0, height: h, w, d } = f;
  if (finish === 'cathedral') return church(a, variant, snow);
  if (finish === 'palisade') {
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 0.53,
        y = h - 0.19 + ((i * 37) % 7) * 0.059;
      const wood = i % 2 ? 0x643821 : 0x84583c;
      a.cone(x, -0.83, 0, 0.31, 0.28, y + 0.64, 6, wood);
      a.cone(x, y - 0.2, 0, 0.28, 0, 0.56, 6, 0xc79a63);
    }
    for (const y of [0.33, 1.64]) a.box(0, y, 0.32, w * 2, 0.24, 0.18, 0x4a342b);
    return;
  }
  const tower = finish === 'watchtower',
    wall = tower ? h * 0.66 : h - 0.74;
  const color = variant % 3 === 0 ? 0xa04c36 : darkBrick;
  a.box(0, wall * 0.5 - 0.95, 0, 2 * w + 0.12, wall + 1.9, 2 * d, color);
  a.box(0, 0.39, 0, 2 * w + 0.25, 1.26, 2 * d + 0.27, 0x7b5f53);
  for (const y of [1.09, wall - 0.74, wall]) a.box(0, y, 0, w * 2 + 0.29, 0.21, d * 2 + 0.3, mortar);
  for (let i = 0; i < (tower ? 4 : 2); i++)
    a.local(0, 0, 0, (i * Math.PI) / (tower ? 2 : 1), () => {
      for (const x of [-2.48, -1.24, 0, 1.24, 2.48]) {
        a.box(x, wall + 0.4, d - 0.22, 0.75, 0.92, 0.71, color);
        a.box(x, wall + 0.9, d - 0.22, 0.87, 0.16, 0.79, snow ? 0xe2e9ef : mortar);
      }
      for (const x of [-1.9, 0, 1.9]) {
        a.box(x, wall - 1.88, d, 0.34, 1.08, 0.16, iron);
        a.box(x, wall - 2.4, d, 0.64, 0.19, 0.28, 0xc17a59);
      }
      if (tower) a.box(0, 3.37, d, 0.47, 1.25, 0.18, 0x251d22);
    });
  if (tower) {
    const roof = snow ? 0xe1e1dd : 0x474441;
    a.cone(0, wall + 1.16, 0, w * 1.58, w * 0.78, 1.63, 4, roof, Math.PI / 4);
    a.cone(0, wall + 2.78, 0, w * 0.79, 0, h - wall - 2.64, 4, roof, Math.PI / 4);
    a.box(0, h + 0.32, 0, 0.16, 1.38, 0.16, 0xcd8555);
  }
}
