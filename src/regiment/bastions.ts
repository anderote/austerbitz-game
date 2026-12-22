import type { Region } from './district';
import { shade, type Sculpt } from './mesh';
import type { Finish } from './settlements';

// Limestone from the quarry, ochre courses weathering to honey in the sun.
// The portal is split at the keystone so that either pier can be hit.
export function masonry(a: Sculpt, kind: Finish, w: number, d: number, h: number, region: Region) {
  const stone = region === 'maltese' ? 0xd5ab73 : region === 'iberian' ? 0xbf865f :
    region === 'rhine' && (kind === 'bastion' || kind === 'curtain') ? 0xa64b37 : 0xc5ae94;
  const trim = shade(stone, 1.19),
    foot = shade(stone, 0.76),
    shadow = 0x3c2929,
    iron = 0x423f44,
    gold = 0xe0ae4b,
    tile = 0xbc5033;
  function cornice(width: number, depth: number, y: number) {
    a.box(0, y - 0.26, 0, width + 0.18, 0.36, depth + 0.18, foot);
    a.box(0, y, 0, width + 0.63, 0.25, depth + 0.65, trim);
  }
  function slit(x: number, y: number, z: number, width: number, height: number) {
    a.box(x, y, z, width + 0.34, height + 0.35, 0.26, trim);
    a.box(x, y, z + 0.15, width, height, 0.1, shadow);
    a.box(x, y - height / 2, z + 0.14, width + 0.45, 0.21, 0.32, foot);
    a.box(x, y + height * 0.41, z + 0.14, width * 0.95, 0.07, 0.1, iron);
  }
  function cross(x: number, y: number, z: number, size: number) {
    a.box(x, y, z, 0.14 * size, 1.4 * size, 0.14 * size, gold);
    a.box(x, y + 0.12 * size, z, 0.82 * size, 0.15 * size, 0.15 * size, gold);
  }
  if (kind === 'duomo') {
    // Twin bell towers framing a pediment and the drum of a tiled dome.
    a.box(0, 3.68, 0, w * 2, 10.58, d * 2, stone);
    cornice(w * 2, d * 2, 9);
    for (const side of [-1, 1]) {
      const x = (w - 1.44) * side;
      a.box(x, 5.3, d - 1.12, 3.08, 13.11, 3.72, stone);
      for (const y of [1.3, 5.25, 9.23, 11.86, 14.26]) a.box(x, y, d - 1.12, 3.49, 0.33, 4.18, trim);
      a.box(x, 13, d - 1.12, 2.91, 2.25, 3.59, foot);
      slit(x, 12.99, d + 0.68, 1.36, 1.78);
      a.cone(x, 12.32, d + 0.87, 0.51, 0.25, 0.99, 8, gold);
      a.local(x, 10.42, d + 0.84, 0, () => {
        for (let i = 0; i < 4; i++) a.box(0, 0, 0, 1.6, 0.73, 0.2, shadow, (i * Math.PI) / 4);
        a.box(0.11, 0.17, 0.13, 0.14, 0.49, 0.08, trim, -0.61);
        a.box(-0.21, 0, 0.13, 0.49, 0.12, 0.08, trim);
      });
      a.cone(x, 14.39, d - 1.12, 2.33, 0.27, 1.87, 4, tile, 0.7854);
      cross(x, 16.87, d - 1.12, 0.95);
      for (const u of [1.95, 2.94]) {
        a.cone(side * u, 0.18, d + 0.26, 0.37, 0.31, 8.19, 7, trim);
        for (const y of [0.27, 4.95, 8.56]) a.box(side * u, y, d + 0.24, 0.92, 0.42, 0.95, trim);
      }
      for (const z of [-5.85, -2.75, 0.35, 3.45]) {
        a.box(side * (w + 0.09), 4.9, z, 0.51, 8.2, 0.48, trim);
        a.box(side * (w + 0.03), 6.31, z + 1.42, 0.04, 2.5, 0.91, shadow);
      }
      a.beam(0, 11.49, d + 0.47, side * 3.5, 9.05, d + 0.47, 0.48, trim);
    }
    a.box(0, 9.9, d - 0.19, 4.74, 1.7, 0.72, stone);
    for (let i = 0; i < 3; i++) a.box(0, 0.1 + i * 0.18, d + 1.05 - i * 0.34, 4.36, 0.26, 1.19, trim);
    slit(0, 2.41, d + 0.12, 2.54, 4.03);
    slit(0, 6.73, d + 0.14, 1.92, 2.63);
    a.box(0, 2.35, d + 0.39, 0.13, 3.86, 0.09, 0x83543b);
    cross(0, 11.86, d, 0.97);
    a.cone(0, 8.88, -1.2, 4.93, 4.93, 3.41, 12, stone);
    for (let i = 0; i < 12; i++)
      a.local(0, 0, -1.2, (i * Math.PI) / 6, () => slit(0, 10.43, 4.68, 0.92, 1.94));
    a.cone(0, 12.07, -1.2, 5.17, 5.17, 0.61, 12, trim);
    let r = 4.95,
      y = 12.62;
    for (let i = 1; i <= 6; i++) {
      const u = i * 0.23,
        R = Math.cos(u) * 4.95,
        Y = 12.62 + 4.75 * Math.sin(u);
      a.cone(0, y, -1.2, r, R, Y - y + 0.01, 12, i % 2 ? tile : 0xb7452a);
      r = R;
      y = Y;
    }
    for (let i = 0; i < 12; i++)
      a.local(0, 0, -1.2, ((i + 0.5) * Math.PI) / 6, () => {
        const v = (t: number) => [12.62 + 4.75 * Math.sin(t), 4.95 * Math.cos(t) * 0.968];
        for (let j = 0; j < 6; j++) {
          const [y, z] = v(j * 0.23),
            [Y, Z] = v((j + 1) * 0.23);
          a.beam(0, y, z, 0, Y, Z, 0.14, trim);
        }
      });
    a.cone(0, y, -1.2, 0.99, 0.94, 1.29, 8, trim);
    a.cone(0, y + 1.29, -1.2, 1.15, 0.22, 0.68, 8, iron);
    cross(0, y + 2.53, -1.2, 1.16);
    return;
  }
  if (kind === 'palace') {
    a.box(0, (h - 1.8) / 2, 0, 2 * w, h + 1.8, d * 2, stone);
    for (const y of [1.03, 4.66, h]) cornice(w * 2, d * 2, y);
    for (let i = -3; i <= 3; i++) {
      const x = (i * (w - 0.97)) / 3;
      slit(x, 6.92, d, 1.15, 2.67);
      slit(x, i ? 2.72 : 1.93, d, i ? 1.16 : 2, i ? 2.29 : 3.85);
      if (i % 2 === 0) for (const y of [5.8, 8.42]) a.box(x, y, d + 0.21, 1.78, 0.23, 0.41, trim);
    }
    a.box(0, 5.21, d + 0.66, 6, 0.43, 1.76, trim);
    for (let i = -8; i <= 8; i++) a.box(i * 0.33, 5.91, d + 1.4, 0.14, 1.12, 0.16, iron);
    a.box(0, 6.37, d + 1.4, 5.75, 0.11, 0.19, iron);
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        a.box(side * (w + 0.07), 6.94, i * 2.69, 0.16, 2.36, 1.09, shadow);
        a.box(side * (w + 0.07), 8.31, i * 2.69, 0.34, 0.25, 1.69, trim);
      }
      a.box(0, h + 0.37, side * (d - 0.21), 2 * w, 0.85, 0.42, trim);
      a.box(side * (w - 0.21), h + 0.37, 0, 0.42, 0.85, 2 * d, trim);
    }
    return;
  }
  const pier = kind === 'archLeft' || kind === 'archRight',
    bastion = kind === 'bastion';
  const W = w * 2 + 0.13,
    D = d * 2 + 0.17;
  a.box(0, h * 0.5 - 1, 0, W, h + 2, D, stone);
  for (const y of [0.39, h * 0.66, h - 0.22]) cornice(W, D, y);
  const ashlar = Math.max(3, Math.round(w / 1.03));
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < ashlar; i++) {
      const width = (W - 0.04) / ashlar;
      a.box(
        (i + 0.5 - ashlar * 0.5) * width,
        0.96 + j * 0.65,
        d + 0.118,
        width - 0.05,
        0.61,
        0.08,
        shade(stone, 0.89 + ((i * 13 + j * 31) % 7) * 0.026),
      );
    }
  if (pier) {
    const side = kind === 'archLeft' ? 1 : -1;
    for (const sign of [-1, 1]) {
      for (const x of [w - 1.24, w - 2.42]) {
        a.cone(x * side, 0, sign * (d + 0.24), 0.49, 0.38, h - 0.74, 8, trim);
        for (const y of [0.62, h - 0.92]) a.box(x * side, y, sign * (d + 0.24), 1.11, 0.64, 0.98, trim);
      }
      a.box(-1.29 * side, 4.3, sign * (d + 0.09), 1.16, 2.83, 0.19, foot);
      a.box(-1.29 * side, 4.3, sign * (d + 0.19), 0.29, 2.02, 0.19, shadow);
      a.cone(-1.55 * side, h, sign * (d - 0.39), 0.56, 0.18, 1.44, 6, stone);
    }
    for (let i = 0; i < 12; i++) {
      const r = 4.35,
        x = ((i + 0.5) * r) / 12,
        top = 3.45 + Math.sqrt(r * r - x * x);
      a.box((7.5 - x) * side, (top + h) / 2, 0, r / 12 + 0.025, h - top, D, stone);
      for (const s of [-1, 1])
        a.box((7.5 - x) * side, top + 0.24, s * (d + 0.16), r / 12, 0.49, 0.36, i === 0 ? foot : trim);
    }
    a.box(side * 5.33, h, 0, 4.36, 0.42, D + 0.81, trim);
    a.box(side * 5.33, h + 0.68, 0, 4.36, 1.01, D + 0.21, stone);
    for (const s of [-1, 1]) {
      a.beam(side * 7.5, h + 2.04, s * d, side * 3.1, h + 0.54, s * d, 0.42, trim);
      a.box(side * 7.03, h + 0.8, s * (d + 0.35), 0.94, 1.29, 0.32, 0xad3d30);
      a.box(side * 7.41, h + 0.8, s * (d + 0.55), 0.18, 1.13, 0.13, trim);
      a.box(side * 7.17, h + 0.8, s * (d + 0.55), 0.69, 0.19, 0.13, trim);
    }
    return;
  }
  a.box(0, h - 0.025, d - 0.56, W, 0.89, 1.11, stone);
  for (const side of [-1, 1]) a.box(side * w * 0.62, h + 0.43, d - 0.55, W * 0.38, 0.66, 1.08, trim);
  if (!bastion) return;
  for (const s of [-1, 1]) a.box(s * (w - 0.47), h + 0.17, 0, 0.89, 1.18, D, stone);
  a.local(w - 0.74, 0, d - 0.75, 0, () => {
    a.cone(0, h - 1.8, 0, 0.31, 1.46, 1.6, 8, foot);
    a.cone(0, h - 0.2, 0, 1.57, 1.57, 3.11, 8, trim);
    a.cone(0, h + 2.9, 0, 1.74, 1.67, 0.27, 8, foot);
    a.cone(0, h + 3.12, 0, 1.61, 0.29, 1.23, 8, stone);
    for (let i = 0; i < 6; i++)
      a.local(0, 0, 0, (i * Math.PI) / 3, () => a.box(0, h + 1.69, 1.53, 0.35, 1.06, 0.19, shadow));
    a.cone(0, h + 4.33, 0, 0.26, 0.13, 0.74, 6, foot);
  });
}
