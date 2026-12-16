import { drawGalleries } from './gallery';
import { drawPost } from './post-art';
import { isPost, secondBranch, tier, type Post } from './defences';
import { country } from './geography';
import { landscape } from './world';
import { pointAt, fortSize, redoubtTower } from './engineering';
import { Sculpt, shade } from './mesh';
import { ground } from './world';
import type { Building } from './regiment';

const oak = 0x734531,
  beam = 0x503227,
  snow = 0xdfe9f2,
  iron = 0x30313a;
const cap = (map: number) =>
  !country(map) || country(map).season === 'winter'
    ? snow
    : country(map).season === 'ash'
      ? 0x61524a
      : 0xb38d65;
export function damageStage(w: Pick<Building, 'life' | 'max'>) {
  return w.life <= 0 ? 3 : w.life < w.max * 0.33 ? 2 : w.life < w.max * 0.7 ? 1 : 0;
}

export function infirmary(a: Sculpt, stage: number, map: number) {
  const canvas = 0xb59872,
    linen = 0xf7e5c4,
    red = 0xb7272c;
  for (const side of [-1, 1]) {
    a.box(side * 1.49, 0.54, 0, 0.14, 1.56, 3.26, canvas);
    a.box(side * 0.79, 1.76, 0, 2.02, 0.15, 3.65, linen, -side * 0.66);
    a.box(side * 0.81, 1.83, -0.81, 2, 0.07, 0.55, cap(map), -side * 0.66);
    a.box(side * 1.49, 0.68, 1.64, 0.13, 1.57, 0.15, beam);
    a.box(side * 1.08, 0.65, 1.6, 0.76, 1.32, 0.09, linen);
    a.box(side * 0.69, 0.31, 1.32, 0.88, 0.58, 0.61, oak);
    a.box(side * 0.69, 0.57, 1.32, 0.88, 0.07, 0.61, iron);
  }
  a.box(0, 1.31, 0, 0.15, 2.7, 0.17, beam);
  a.box(0, 0.7, -1.63, 3.02, 1.45, 0.14, canvas);
  a.box(0, 1.92, 1.69, 1.19, 1.13, 0.1, linen);
  a.box(0, 1.94, 1.757, 0.88, 0.27, 0.06, red);
  a.box(0, 1.94, 1.76, 0.27, 0.88, 0.06, red);
  a.box(0, 2.53, 0, 0.14, 0.16, 3.79, oak);
  if (stage < 2) {
    a.box(0, 2.84, -1.73, 0.074, 2.26, 0.074, beam);
    a.box(0.72, 3.43, -1.73, 1.47, 0.9, 0.073, linen);
    a.box(0.72, 3.43, -1.73, 0.25, 0.7, 0.084, red);
    a.box(0.72, 3.43, -1.73, 0.73, 0.24, 0.085, red);
  }
  if (stage) for (let i = 0; i < 3; i++) a.box(-1.56, 0.76, i * 0.29, 0.17, 0.97, 0.19, beam, 0, 0.28);
}

function redoubt(a: Sculpt, site: Building, map: number, stage: number) {
  const angle = site.angle ?? 0;
  const f = fortSize(site),
    level = site.tier ?? 1,
    flag = site.path === 'blue' ? 0x2664aa : site.path === 'gold' ? 0xeeaf23 : 0xa02a2f;
  const timbered = landscape(map) === 1;
  const rock = timbered ? 0x815438 : landscape(map) === 2 ? 0x64657a : 0x776b65;
  // Follow the contours, including the two rear wings. A gate opening
  // is left between them so a company can reach the courtyard.
  function block(x: number, z: number, side: boolean, index: number) {
    const p = pointAt(site, x, z),
      y = ground(p.x, p.z, map);
    const scar = (index * 17 + 31) % 9 < stage * 1.8;
    const ht = stage === 3 ? 0.12 : scar ? 0.59 : index % 2 === 0 ? 1.95 : 1.37;
    a.local(p.x, y, p.z, -angle + (side ? Math.PI * 0.5 : 0), () => {
      a.box(0, ht * 0.5 - 0.23, 0, 0.95, ht + 0.43, 1.16, shade(rock, 0.78 + ((index + 13) % 7) * 0.062));
      if (stage < 3) a.box(0, ht + 0.045, 0, 0.98, 0.15, 1.2, cap(map));
      if (!scar && stage < 3) {
        a.box(0, 0.77, 0, 0.97, 0.15, 1.21, timbered ? beam : 0x544e53);
        if (timbered)
          for (const s of [-0.24, 0.24]) {
            a.box(s, ht * 0.5, 0, 0.4, ht, 1.21, shade(rock, 0.84 + s * 0.39));
            a.cone(s, ht, 0, 0.29, 0, 0.49, 4, 0xbc8e62, 0.78);
          }
      } else a.box(0.13, 0.17, -0.58, 0.64, 0.33, 0.51, rock, 0.25, 0.16, -0.32);
    });
  }
  const wide = site.compact ? 6 : 12,
    deep = site.compact ? 3 : 6;
  for (let i = -wide; i <= wide; i++) {
    block(i * 0.94, -f.z, false, wide + i);
    if (Math.abs(i) > (site.compact ? 3 : 5)) block(i * 0.94, f.z, false, 42 + i);
  }
  for (const side of [-1, 1]) {
    for (let i = -deep; i <= deep; i++) block(side * f.x, i * 0.96, true, 24 + side * 7 + i);
    if (stage === 3) continue;
    const t = redoubtTower(site, side);
    const y = ground(t.x, t.z, map);
    a.local(t.x, y, t.z, -angle, () => {
      const h = stage === 2 && side === 1 ? 1.58 : 3.26;
      a.cone(0, -0.48, 0, 1.24, 1, h + 0.47, 8, rock, 0.39);
      a.cone(0, h - 0.52, 0, 1.12, 1.22, 0.32, 8, timbered ? beam : 0x474552, 0.39);
      a.cone(0, h - 0.2, 0, 1.22, 1.22, 0.32, 8, rock, 0.39);
      a.cone(0, h + 0.12, 0, 1.23, 1.24, 0.12, 8, cap(map), 0.39);
      if (stage < 2 || side === -1) {
        for (let j = 0; j < 6; j++) {
          const theta = (j * Math.PI) / 3;
          a.box(
            0.93 * Math.sin(theta),
            h + 0.48,
            0.93 * Math.cos(theta),
            0.55,
            0.63,
            0.38,
            rock,
            0,
            0,
            theta,
          );
          a.box(
            0.93 * Math.sin(theta),
            h + 0.84,
            0.93 * Math.cos(theta),
            0.59,
            0.14,
            0.43,
            cap(map),
            0,
            0,
            theta,
          );
        }
        a.box(0, h + 1, 0, 0.1, 1.9, 0.1, beam);
        a.box(0.8, h + 1.43, 0, 1.64, 0.89, 0.04, flag);
        a.box(0.66, h + 1.43, 0, 0.29, 0.89, 0.05, 0xf6deaa);
        a.box(0.84, h + 1.45, 0, 1.58, 0.17, 0.06, 0xf6deaa);
      }
      a.box(0, 1.16, 0.98, 0.41, 1, 0.25, iron);
      a.tag = 1;
      a.box(0, 1.12, 1.1, 0.21, 0.58, 0.11, 0xffb74d);
      a.tag = 0;
    });
    if (level >= 2) {
      const back = pointAt(site, side * f.x, f.z);
      a.local(back.x, ground(back.x, back.z, map), back.z, -angle, () => {
        const h = level < 3 ? 2.23 : 3.36;
        a.cone(0, -0.35, 0, 1.25, 1.05, h + 0.35, 8, rock);
        a.cone(0, h, 0, 1.32, 1.32, 0.24, 8, cap(map));
        if (level >= 3) {
          a.box(0, h + 0.54, 0, 1.42, 0.65, 1.45, beam);
          a.box(0, h + 0.59, 0.77, 0.84, 0.18, 0.13, 0xffc662);
          a.cone(0, h + 0.9, 0, 1.64, 0.24, 1.02, 4, site.path ? flag : iron, 0.78);
        }
        if (site.path) {
          a.box(0, h + 2.64, 0, 0.135, 2.39, 0.135, beam);
          a.box(-side * 0.98, h + 3.07, 0, 2.01, 1.31, 0.1, flag);
          for (let j = 0; j < Math.min(3, level - 3); j++)
            a.box(-side * (0.39 + j * 0.57), h + 3.08, 0, 0.23, 0.7, 0.13, 0xffefbc, 0.28);
        }
      });
    }
    const rear = pointAt(site, side * (f.gap + 0.14), f.z);
    a.local(rear.x, ground(rear.x, rear.z, map), rear.z, -angle, () => {
      a.box(0, 0.94, 0, 0.48, 2.42, 0.76, beam);
      a.box(0, 2.17, 0, 0.64, 0.17, 0.78, cap(map));
      a.box(0, 2.69, 0, 0.08, 0.99, 0.08, iron);
      a.tag = 1;
      a.box(0, 2.96, 0, 0.39, 0.55, 0.43, 0xffcc72);
      a.tag = 0;
      a.cone(0, 3.24, 0, 0.42, 0, 0.23, 4, iron, 0.78);
    });
  }
}

function gatehouse(a: Sculpt, w: Building, map: number, stage: number) {
  const height = ground(w.x, w.z, map);
  a.local(w.x, height, w.z, -(w.angle || 0), () => {
    for (const side of [-1, 1]) {
      const x = side * 2.91;
      const p = pointAt(w, x);
      const foot = ground(p.x, p.z, map) - height;
      const top = 4.08 - (side === 1 && stage === 2 ? 0.8 : 0);
      for (let i = 0; i < 3; i++) {
        a.box(
          x,
          foot - 0.2 + i * 0.43,
          0,
          1.48 - i * 0.08,
          0.42,
          1.66 - i * 0.04,
          shade(0x786e67, 0.8 + (i % 2) * 0.23),
        );
      }
      for (let k = -1; k <= 1; k++)
        a.box(x + k * 0.4, (foot + top) / 2, 0, 0.381, top - foot, 1.21, k % 2 ? oak : 0x936041);
      for (const z of [-0.65, 0.65]) {
        a.box(x, 1.72, z, 1.36, 0.14, 0.12, iron);
        a.box(x, top - 0.16, z, 1.36, 0.19, 0.12, iron);
        a.tag = 1;
        a.box(x, 2.54, z * 1.23, 0.34, 0.49, 0.27, 0xffb952);
        a.tag = 0;
        a.box(x, 2.85, z * 1.23, 0.43, 0.12, 0.36, iron);
        a.box(x, 2.24, z * 1.23, 0.41, 0.11, 0.3, iron);
      }
      a.box(x, top, 0, 1.59, 0.23, 1.65, beam);
      a.cone(x, top + 0.1, 0, 1.25, 0, 0.79, 4, 0x424659, 0.785);
      a.cone(x, top + 0.24, 0, 1.14, 0, 0.73, 4, cap(map), 0.785);
    }
    for (const side of [-1, 1]) a.box(0, 3.3, side * 0.37, 5.61, 0.34, 0.25, beam);
    a.box(0, 3.53, 0, 5.67, 0.145, 0.99, cap(map));
    a.box(0, 3.4, 0.55, 1.05, 0.9, 0.1, 0x233455);
    a.box(0, 3.43, 0.621, 0.12, 0.67, 0.08, 0xf3c260);
    a.box(0, 3.47, 0.621, 0.67, 0.12, 0.08, 0xf3c260);
  });
}

// The sliding leaf has its own transform. The posts are baked with the wall.
export function gateLeaf(a: Sculpt, w: Building, map: number) {
  const height = ground(w.x, w.z, map);
  a.local(w.x, height, w.z, -(w.angle || 0), () => {
    for (let i = -5; i <= 5; i++) {
      const p = pointAt(w, i * 0.417);
      const foot = ground(p.x, p.z, map) - height - 0.14;
      a.box(i * 0.417, (2.43 + foot) / 2, 0, 0.23, 2.43 - foot, 0.25, i % 2 ? beam : oak);
      a.box(i * 0.417, 2.35, 0, 0.29, 0.11, 0.28, iron);
    }
    for (const y of [0.72, 1.96]) {
      a.box(0, y, 0, 4.75, 0.19, 0.39, beam);
      for (let i = -2; i <= 2; i++) a.box(i * 0.83, y, 0, 0.105, 0.105, 0.45, 0xd1ae72);
    }
  });
}

// A travelling timber barracks. Blue shutters and the twin canvas roofs
// keep it distinct from white aid tents when viewed from overhead.
export function barracks(a: Sculpt, stage: number, colours?: number[]) {
  const blue = 0x294e75,
    light = 0xf4cf85,
    siding = 0xa87851;
  a.box(0, 0.25, 0, 5.78, 0.7, 4.12, 0x796454);
  a.box(0, 1.09, 0, 5.38, 1.82, 3.7, siding);
  for (const end of [-1, 1]) {
    a.box(2.66 * end, 1.04, 0, 0.15, 1.87, 3.85, beam);
    a.box(2.72 * end, 1.1, 0, 0.12, 0.87, 1.03, blue);
    a.box(2.79 * end, 1.1, 0, 0.08, 0.64, 0.52, light);
    for (let i = -2; i <= 2; i++) {
      a.box(i * 1.25, 1.04, 1.88 * end, 0.15, 1.92, 0.14, beam);
      if (i === 0) continue;
      const x = i * 1.01;
      a.box(x, 1.1, 1.89 * end, 0.76, 0.88, 0.1, blue);
      a.box(x, 1.1, 1.97 * end, 0.44, 0.66, 0.1, light);
      a.box(x, 1.1, 2 * end, 0.075, 0.69, 0.1, oak);
    }
    a.box(0, 1.87, 1.89 * end, 5.6, 0.22, 0.16, beam);
    if (stage < 2 || end === -1) {
      a.box(0, 2.43, end * 1.02, 5.92, 0.18, 2.43, end === 1 ? 0x405679 : 0x293b5e, 0, end * 0.49);
      for (const x of [-2.7, 0, 2.7]) a.box(x, 2.53, end * 1.02, 0.17, 0.12, 2.39, 0xadb3b4, 0, end * 0.49);
    }
  }
  a.box(0, 0.98, 1.99, 0.85, 1.65, 0.135, oak);
  a.box(0, 1.92, 2.05, 1.2, 0.21, 0.27, 0xe0aa51);
  a.box(0, 3.04, 0, 5.92, 0.15, 0.17, brassTrim);
  if (!stage) {
    a.box(-2.03, 3.13, 0.2, 0.082, 3.08, 0.082, beam);
    for (let j = 0; j < 3; j++)
      a.box(-1.77 + 0.45 * j, 4.1, 0.21, 0.455, 0.89, 0.063, (colours ?? [blue, snow, 0xc43429])[j]);
  }
  a.box(2.12, 2.86, -0.73, 0.46, 1.4, 0.51, 0x934632);
  a.box(2.12, 3.56, -0.73, 0.62, 0.21, 0.62, 0x493b3a);
}
const brassTrim = 0xdaa453;
export function drawWorks(a: Sculpt, w: Building, map: number) {
  const { x, z, angle = 0 } = w,
    stage = damageStage(w),
    elevation = ground(x, z, map);
  if (w.kind === 'gate' && stage < 3) return gatehouse(a, w, map, stage);
  if (isPost(w)) {
    drawGalleries(a, w, map, stage);
    if (w.wing && stage < 3) drawWing(a, w, map, stage);
  }
  if (w.kind === 'redoubt') return redoubt(a, w, map, stage);
  if (isPost(w)) return drawPost(a, w, map, stage);
  if (stage < 3 && w.kind === 'barracks') {
    a.local(x, elevation, z, -angle, () => barracks(a, stage));
    return;
  }
  if (stage < 3 && w.kind === 'beacon') {
    a.local(x, elevation, z, 0, () => {
      a.cone(0, 0, 0, 0.64, 0.39, 0.84, 8, oak);
      a.cone(0, 0.84, 0, 0.43, 0.87, 0.58, 8, iron);
      for (let i = 0; i < 8; i++)
        a.box(0.7 * Math.cos(i * 0.785), 1.4, 0.7 * Math.sin(i * 0.785), 0.11, 0.53, 0.11, iron);
      a.tag = 1;
      a.cone(0, 1.39, 0, 0.8, 0, 1.31, 8, 0xff9126);
      a.tag = 0;
    });
    return;
  }
  if (stage < 3 && w.kind === 'aid') {
    a.local(x, elevation, z, -angle, () => infirmary(a, stage, map));
    return;
  }
  const stone = w.kind === 'rampart';
  const spacing = stone ? 0.8 : 0.48;
  const n = w.span ? Math.round(w.span / spacing) : stone ? 9 : w.kind === 'aid' ? 7 : 15;
  const width = w.span ? w.span / n : spacing;
  for (let i = 0; i < n; i++) {
    const offset = (i - (n - 1) * 0.5) * width;
    const pt = pointAt(w, offset);
    const damaged = (i * 7) % 11 < stage * 2.5;
    a.local(pt.x, ground(pt.x, pt.z, map), pt.z, -angle, () => {
      if (stage === 3 || (damaged && stage === 2)) {
        a.box(
          0,
          0.13,
          Math.sin(i) * 0.33,
          width * 0.73,
          0.35,
          stone ? 0.63 : 1.24,
          stone ? 0x746b6a : beam,
          0.14,
          0,
          i * 0.76,
        );
        a.box(0.09, 0.17, 0.57, width * 0.6, 0.21, 0.52, stone ? 0x514d52 : oak, 0.12, 0, -i * 0.38);
        return;
      }
      if (stone) {
        const levels = (i % 2 === 0 ? 4 : 3) - (damaged ? 2 : 0);
        for (let j = 0; j < levels; j++) {
          const d = 1.71 - j * 0.17;
          a.box(
            0,
            j * 0.49 + 0.14,
            0,
            width - 0.014,
            0.478,
            d,
            shade(0x857d77, 0.73 + ((i * 5 + j * 13) % 8) * 0.049),
          );
          if (j === levels - 1) a.box(0, j * 0.49 + 0.42, 0, width + 0.024, 0.104, d + 0.04, cap(map));
        }
        if (i === 1 || (n >= 6 && i === n - 2)) {
          a.box(0, 0.62, 0.92, 0.11, 1.58, 0.12, iron);
          a.tag = 1;
          a.box(0, 1.53, 0.92, 0.3, 0.36, 0.33, 0xffc16b);
          a.tag = 0;
          a.box(0, 1.75, 0.92, 0.39, 0.14, 0.38, iron);
        }
      } else if (w.kind === 'barricade') {
        const ht = (damaged ? 0.71 : 1.46) + Math.sin(i * 32) * 0.21;
        a.box(0, ht * 0.5 - 0.13, 0, width * 0.91, ht, 0.375, i % 2 ? oak : 0x99603e);
        a.cone(0, ht - 0.13, 0, 0.311, 0, 0.44, 4, 0xc18b5b, 0.785);
        a.box(0, 0.52, 0.23, width + 0.01, 0.145, 0.12, beam);
        if (!damaged) {
          a.box(0, 1, 0.23, width + 0.01, 0.13, 0.12, beam);
          a.box(0, 1.09, 0.23, width + 0.01, 0.05, 0.15, cap(map));
        }
        if (i % 4 === 1) a.beam(0, 1.08, 0.21, 0, -0.06, 0.82, 0.16, oak);
      } else {
        a.beam(-0.08, -0.2, -0.63, 0.09, 1.08, 0.61, 0.145, oak);
        if (!damaged) a.beam(0.09, -0.2, 0.63, -0.08, 1.08, -0.61, 0.144, 0x885942);
        a.box(0, 0.45, 0, width + 0.02, 0.14, 0.22, beam);
      }
    });
  }
}

// Rank IX–XII. The new posts sit on the rear corners, clear of the entrance
// and every duty place. The first path keeps its own colours on the parapet.
function drawWing(a: Sculpt, w: Post, map: number, damage: number) {
  const rank = tier(w) - secondBranch;
  const gold = w.wing === 'gold',
    paint = gold ? 0x8c3324 : 0x2f5282;
  const x = w.kind === 'redoubt' ? fortSize(w).x - 1.24 : 8.4;
  const z = w.kind === 'redoubt' ? fortSize(w).z : 6.15;
  for (const side of [-1, 1]) {
    const pt = pointAt(w, side * x, z);
    a.local(pt.x, ground(pt.x, pt.z, map), pt.z, -(w.angle ?? 0), () => {
      const h = 3.31 + 0.38 * rank - 0.52 * damage;
      for (const u of [-0.62, 0.62]) a.box(u, h * 0.5 - 0.21, 0, 0.23, h + 0.37, 0.27, beam);
      a.box(0, h - 0.9, 0, 1.73, 1.52, 0.3, paint);
      for (const end of [-1, 1]) a.box(0, h - 0.88 + end * 0.63, 0, 1.85, 0.13, 0.39, brassTrim);
      for (let i = 0; i < rank; i++) {
        a.box((i - (rank - 1) / 2) * 0.29, h - 0.89, 0, 0.14, 0.57, 0.38, gold ? 0xffdb69 : 0xf2e8c8);
      }
      if (rank >= 2) {
        a.box(0, h - 0.01, 0, 2, 0.27, 1.2, oak);
        a.box(0, h + 0.14, 0, 2.1, 0.13, 1.26, cap(map));
      }
      if (rank >= 3) {
        a.cone(0, h + 0.27, 0, 1.18, 0.16, 0.84, 4, paint);
        a.cone(0, h + 1.11, 0, 0.2, 0.06, 0.42, 6, brassTrim);
      }
      if (rank === 4 && damage < 2) {
        a.box(0, h + 1.51, 0, 0.078, 2.14, 0.083, beam);
        a.box(0.74, h + 2.21, 0, 1.47, 0.69, 0.075, paint);
        a.box(0.25, h + 2.21, 0, 0.15, 0.69, 0.091, gold ? 0xffdb69 : 0xf2e8c8);
      }
    });
  }
}
