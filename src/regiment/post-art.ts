import { tier, type Post } from './defences';
import { pointAt } from './engineering';
import { ground } from './world';
import { shade, Sculpt } from './mesh';
import { country } from './geography';

const brass = 0xe3af49,
  iron = 0x333341,
  wood = 0x6b4129,
  brick = 0x974634,
  beam = 0x4b3028;
export function drawPost(a: Sculpt, w: Post, map: number, damage: number) {
  const level = Math.min(tier(w), 3),
    rank = Math.min(tier(w), 8) - 3,
    gold = w.path === 'gold',
    silk = gold ? 0xe9ad36 : 0x3660a5,
    pit = w.kind === 'riflePit',
    yard = w.kind === 'remount',
    farm = w.kind === 'farmhouse',
    battery = w.kind === 'bastion';
  const accent = pit ? 0x43764c : yard ? 0x8e2937 : battery ? 0xd8a337 : farm ? 0x8f412c : 0x214d85;
  const snow = !country(map) || country(map).season === 'winter';
  const place = (x: number, z: number, build: () => void, turn = 0) => {
    const p = pointAt(w, x, z);
    a.local(p.x, ground(p.x, p.z, map), p.z, turn - (w.angle ?? 0), build);
  };
  const height =
    damage === 3
      ? 0.26
      : ((pit ? 0.76 : yard ? 0.93 : farm ? 1.56 : battery ? 1.15 : 1.42) + 0.13 * (level - 1)) *
        (1 - damage * 0.16);
  const wall = (x: number, z: number, j: number, side = false) =>
    place(
      x,
      z,
      () => {
        const h = height + Math.cos(x * 3 + z * 5) * 0.063;
        const dark = damage === 3;
        const material = dark ? 0x534243 : farm ? 0x9f9281 : pit ? 0x976c41 : battery ? 0x786654 : wood;
        if (yard && !dark) {
          a.box(0, h * 0.48, 0, 0.19, h + 0.77, 0.19, wood);
          for (const y of [0.47, h]) a.box(0, y, 0, 1.17, 0.17, 0.17, 0xb18754);
          return;
        }
        a.box(0, h * 0.5 - 0.55, 0, 1.15, h + 1.09, 1.29, shade(material, 0.94 + Math.sin(j * 4) * 0.08));
        if (dark) return;
        if (pit || battery) {
          for (const k of [-1, 1])
            a.box(0.28 * k, h + 0.09, 0, 0.55, 0.25, 1.16, k === -1 ? 0xc5a56b : 0xb58b57, 0, 0, 0.06 * k);
          if (level > 1) a.box(0, h + 0.27, 0, 1.02, 0.21, 1.15, snow ? 0xf1f4f7 : 0xb19b69);
        } else if (farm) {
          a.box(0, h + 0.06, 0, 1.11, 0.21, 1.4, snow ? 0xe6eff9 : 0x625852);
          if (!(j % 2)) a.box(0, h + 0.36, 0, 0.67, 0.55, 1.13, 0xa99b88);
          a.box(0.36, h - 0.42, -0.663, 0.34, 0.24, 0.07, 0x887966);
        } else {
          for (const k of [-1, 1])
            a.box(k * 0.26, h * 0.5 - 0.16, -0.53, 0.49, h + 0.49, 0.37, shade(wood, 1.16 + 0.13 * k));
          a.box(0, h * 0.77, 0.69, 1.1, 0.21, 0.13, 0xa97440);
          a.box(0, h + 0.13, 0, 1.1, 0.19, 1.48, snow ? 0xe6edf7 : 0xa2754f);
        }
      },
      side ? Math.PI * 0.5 : 0,
    );
  for (let j = -9; j <= 9; j++) {
    const u = j * 1.055;
    if (!yard || Math.abs(u) > 3.6) wall(u, -6, j);
    if (Math.abs(u) > 4.7) wall(u, 6, j);
  }
  for (const side of [-1, 1]) {
    for (let j = -5; j <= 5; j++) wall(side * 10, j * 1.12, j, true);
    if (damage === 3) continue;
    if (farm || yard || level === 3)
      place(9.88 * side, 3.87, () => {
        const h = farm ? 3.52 + level * 0.57 : yard ? 2.12 : 2.54;
        const roof = snow ? 0xdbe5f1 : yard ? 0x835336 : farm ? brick : 0x47506a;
        a.box(0, h * 0.5 - 0.38, 0, 2.55, h + 0.85, 4.96, farm ? 0xd9b986 : 0x87563b);
        for (const k of [-1, 1]) {
          a.box(k * 0.79, h + 0.43, 0, 2.04, 0.25, 5.65, roof, -k * 0.57);
          a.box(k * 1.21, h * 0.48, 2.47, 0.24, h + 0.2, 0.24, beam);
          a.box(k * 1.3, h * 0.54, 0.71, 0.13, 0.78, 1, iron);
          a.box(k * 1.38, h * 0.54, 0.71, 0.13, 0.59, 0.77, 0xf8c162);
        }
        a.box(0, h + 0.91, 0, 0.27, 0.31, 5.79, beam);
        a.box(0, h * 0.5, 2.5, 0.82, h * 0.56, 0.17, iron);
        a.box(0, h * 0.5, 2.6, 0.59, h * 0.43, 0.1, brass);
        if (farm) a.box(0.57, h + 1, 0.75, 0.62, 2.12, 0.65, 0x974e34);
      });
    if (battery || pit)
      place(side * 9.8, -5.9, () => {
        a.cone(0, -0.4, 0, 1.53, 1.3, 2.25, 8, 0x9a7953);
        a.cone(0, 1.78, 0, 1.4, 1.2, 0.32, 8, iron);
        for (let j = 0; j < level + 1; j++)
          a.box(0, 2.21 + j * 0.34, 0, 1.86, 0.33, 1.62, j % 2 ? wood : 0x987349);
        if (pit) a.box(0, 2.55 + 0.34 * level, 0, 2.9, 0.28, 2.54, snow ? 0xe6edf8 : 0x667148);
        else for (let i = -1; i < 2; i++) a.cone(i * 0.62, 2.46 + 0.34 * level, 0, 0.31, 0.19, 0.32, 6, iron);
      });
    if (rank > 0) {
      place(side * 9.85, 3.74, () => {
        // A gilded signal cupola or slate guardhouse rises over the rear roof.
        const h = (farm ? 5.23 : yard ? 2.12 : 2.54) + 1.04;
        a.box(0, h - 0.22, 0, 1.86, 0.32, 2.07, beam);
        const lift = 1.35 + 0.36 * (rank - 1);
        if (gold) {
          for (const x of [-0.76, 0.76])
            for (const z of [-0.76, 0.76]) a.box(x, h + lift * 0.5, z, 0.19, lift, 0.19, beam);
          a.box(0, h + 0.43, 0, 1.68, 0.88, 1.68, accent);
          a.cone(0, h + lift, 0, 1.64, 0.43, 1.1, 4, snow ? 0xebf0ef : 0x8e5030);
          a.cone(0, h + lift + 1, 0, 0.27, 0.04, 0.55, 6, brass);
        } else {
          a.box(0, h + lift * 0.5, 0, 1.81, lift, 1.81, farm ? 0xa29d93 : 0x705b47);
          for (const s of [-1, 1]) {
            a.box(0, h + lift * 0.64, s * 0.91, 0.83, 0.35, 0.12, iron);
            a.box(s * 0.91, h + lift * 0.64, 0, 0.12, 0.35, 0.83, iron);
            for (const t of [-1, 1]) a.box(s * 0.72, h + lift + 0.34, t * 0.72, 0.57, 0.65, 0.57, 0x756c65);
          }
          a.box(0, h + lift, 0, 2.26, 0.31, 2.26, snow ? 0xe2edf7 : 0xaba399);
        }
      });
      if (rank >= 2)
        for (let i = -7; i <= 7; i++) {
          if (yard && Math.abs(i) < 4) continue;
          place(i * 1.055, -6, () => {
            a.box(0, height * 0.77, -0.75, 0.97, 0.24, 0.18, iron);
            if (!(i % 3)) a.box(0, height * 0.64, -0.88, 0.53, 0.87, 0.14, silk);
          });
        }
      if (rank >= 3)
        place(side * 5.38, 5.9, () => {
          a.box(0, 6, 0, 0.15, 2.56, 0.15, beam);
          a.box(side * 1.49, 6.24, 0, 2.96, 1.67, 0.13, silk);
          a.box(side * 1.48, 6.24, 0, 0.73, 0.73, 0.2, gold ? 0x712b22 : 0xffedcc, 0.785);
          a.cone(0, 7.12, 0, 0.21, 0, 0.54, 6, brass);
        });
    }
    if (level >= 2) {
      for (let i = 0; i < 3; i++)
        place(side * (5.5 + i * 1.31), 5.89, () => {
          a.box(0, 1.4, 0, 1.13, 1.14, 1.05, 0xb27943);
          for (const k of [-1, 1]) a.box(0.36 * k, 1.4, 0, 0.095, 1.24, 1.12, iron);
        });
    }
    place(side * 5.37, 6.02, () => {
      a.box(0, 2.45, 0, 0.17, 5.45, 0.17, beam);
      a.cone(0, 5.19, 0, 0.23, 0, 0.51, 6, brass);
      a.box(side * 0.99, 4.17, 0, 1.97, 1.5, 0.12, rank > 0 ? silk : accent);
      for (let i = 0; i < level; i++)
        a.box(
          side * (0.46 + i * 0.52),
          4.17,
          0.02,
          0.28,
          0.64,
          0.15,
          rank > 0 && gold ? 0x63281f : brass,
          0.33 * side,
        );
      a.box(0, 2.39, 0, 0.61, 0.74, 0.58, iron);
      a.tag = 1;
      a.box(0, 2.39, 0, 0.66, 0.52, 0.62, 0xffc055);
      a.tag = 0;
    });
  }
}
