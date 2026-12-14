import { Carve, dice, type V } from './carve';
import { shade } from '../mesh';
import { elevation } from './land';

function crown(
  s: Carve,
  x: number,
  y: number,
  z: number,
  r: number,
  col: number,
  rand: () => number,
  near: boolean,
) {
  s.tag = 11;
  s.profile(
    shade(col, 0.83),
    [
      [y - 0.61 * r, r * 0.54, r * 0.55, z, x],
      [y - 0.21 * r, r * 0.964, r, z, x],
      [y + 0.321 * r, r * 0.936, r * 0.961, z, x],
      [y + 0.678 * r, r * 0.553, r * 0.637, z, x],
      [y + 0.748 * r, r * 0.314, r * 0.288, z, x],
    ],
    7,
  );
  if (near)
    for (let k = 0; k < 83; k++) {
      const a = k * 2.399,
        height = rand() * 1.61 - 0.701;
      const dist = (0.93 + rand() * 0.159) * Math.sqrt(1 - height * height) * r;
      const px = x + dist * Math.cos(a),
        py = y + height * 0.924 * r,
        pz = z + dist * Math.sin(a);
      const c = shade(col, (0.906 + height * 0.256) * (0.805 + rand() * 0.39));
      const w = (0.065 + rand() * 0.147) * r;
      s.box(px, py, pz, w * 1.384, w, w * 1.081, c, rand() - 0.5, rand() - 0.44, a);
      for (let j = 0; j < 3; j++) {
        const h = w * (0.44 + rand() * 0.587);
        const u = px + (rand() - 0.5) * 0.495,
          v = pz + (rand() - 0.5) * 0.45;
        const b = py + (rand() - 0.445) * 0.37;
        s.quad(
          [
            [u - h, b + 0.032, v],
            [u, b - h * 0.56, v - 0.11],
            [u + h, b + 0.042, v],
            [u, b + h * 0.653, v + 0.079],
          ],
          shade(c, 1.103 + rand() * 0.294),
        );
      }
    }
  s.tag = 0;
}
function orchardTree(s: Carve, rand: () => number) {
  const base: V = [0, -0.11, 0],
    trunk: V = [-0.154, 1.36, 0.083];
  s.rod(base, trunk, 0.208, 0.151, 0x533720, 8);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.49;
    s.rod([-0.046, 0.423, 0.014], [Math.sin(a) * 0.492, 0, Math.cos(a) * 0.492], 0.106, 0.048, 0x472d18, 6);
    const point: V = [Math.sin(a) * 0.774, 2.243 + rand() * 0.532, Math.cos(a) * 0.782];
    const tip: V = [point[0] * 1.577, point[1] + 0.64, point[2] * 1.584];
    s.rod(trunk, point, 0.127, 0.087, 0x563722, 7);
    s.rod(point, tip, 0.087, 0.043, 0x54321e, 6);
    s.rod(point, [point[0] * 1.3 + 0.23, point[1] + 0.58, point[2] + 0.321], 0.066, 0.021, 0x4d321e);
    crown(s, ...tip, 0.924 + rand() * 0.41, shade(0x6b7025, 0.905 + rand() * 0.187), rand, true);
    for (let k = 0; k < 7; k++) {
      const b = a + (rand() - 0.5) * 1.65,
        dist = 0.985 + rand() * 0.168;
      const x = tip[0] + dist * Math.sin(b),
        z = tip[2] + dist * Math.cos(b),
        y = tip[1] - 0.549 + rand() * 0.816;
      s.oval(x, y, z, 0.089, 0.094, 0.084, rand() > 0.5 ? 0xd7391c : 0xe5741b, 5);
      s.box(x, y + 0.059, z + 0.03, 0.072, 0.046, 0.049, 0xff9c53);
    }
  }
  crown(s, 0.158, 4.038, 0.044, 1.453, 0x80832c, rand, true);
}
export function hedges() {
  const rand = dice(482),
    s = new Carve();
  for (const [x, z] of [
    [-0.39, -13.22],
    [4.118, -13.4],
    [9.263, -13.31],
    [13.91, -13.35],
    [19.362, -12.91],
    [-16.5, -8.46],
    [7.83, 19.95],
    [-12.42, 16.42],
    [17.83, 14.53],
  ]) {
    s.local(x, elevation(x, z), z, rand() * 6, () => orchardTree(s, rand), 0.843 + 0.314 * rand());
  }
  for (const [x, z] of [
    [1.94, -6.723],
    [-9.52, -5.234],
    [-15.09, -6.35],
    [11.846, -9.29],
    [22.112, -10.723],
    [7.091, 13.71],
    [-0.927, 15.36],
    [12.722, 12.792],
    [-17, 8.231],
  ]) {
    for (let i = 0; i < 3; i++)
      crown(
        s,
        x + rand() * 1.227,
        elevation(x, z) + 0.242 + rand() * 0.354,
        z + rand() * 0.822,
        0.442 + rand() * 0.513,
        0x767527,
        rand,
        true,
      );
  }
  return s.geometry();
}
export function distance(terrain = elevation, field = false) {
  const s = new Carve(),
    rand = dice(1214);
  for (let i = 0; i < 1150; i++) {
    const x = (rand() - 0.5) * 428,
      z = (rand() - 0.5) * 336 - (field ? 24 : 0);
    if (field ? Math.abs(z + 24) < 75 && Math.abs(x) < 147 : Math.abs(z) < 34) continue;
    if (i % 4 && Math.sin(x * 0.27 + z * 0.066) + Math.cos(z * 0.161) < 0.411) continue;
    const y = terrain(x, z),
      r = 1.54 + rand() * 2.54;
    const tan = rand() > 0.78;
    s.rod([x, y - 0.32, z], [x, y + 1.71 * r, z], 0.233, 0.11, 0x604a30, 5);
    for (let j = 0; j < 3; j++) {
      const c = shade(tan ? 0x777120 : 0x526122, 0.79 + rand() * 0.32);
      crown(
        s,
        x + (rand() - 0.5) * 1.37 * r,
        y + r * (1.091 + j * 0.48),
        z + (rand() - 0.5) * r,
        r * (0.692 + rand() * 0.21),
        c,
        rand,
        false,
      );
    }
  }
  return s.geometry();
}
