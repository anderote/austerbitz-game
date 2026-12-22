import type { Structure } from './building-fire';
import { uniforms } from './career';
import { tentCount, campRanks } from './baggage';
import type { Battle } from './battle';
import { deckSpacing, type CampSite } from './rear';
import { barracks, infirmary, damageStage } from './forts';
import { Sculpt, shade } from './mesh';
import { ground } from './world';
import { medicalTent } from './camp';
const oak = 0x95593a,
  bar = 0x563426,
  timber = 0xad7045,
  iron = 0x30313d,
  canvas = 0xf4dfb5,
  blue = 0x224575,
  gold = 0xe7af54;

export function crates(a: Sculpt, n: number) {
  for (let i = 0; i < n; i++) {
    const x = ((i % 3) - 1) * 0.93,
      y = 0.38 + Math.floor(i / 3) * 0.75;
    a.box(x, y, 0, 0.9, 0.72, 0.87, timber);
    for (const side of [-0.32, 0.32]) a.box(x + side, y, 0, 0.07, 0.75, 0.89, iron);
    a.box(x, y + 0.33, 0, 0.93, 0.08, 0.91, 0xc69059);
    a.box(x, y, -0.447, 0.93, 0.07, 0.04, gold, 0.55);
  }
}
function guidon(a: Sculpt, x: number, y: number, z: number) {
  a.box(x, y + 1, z, 0.089, 2.86, 0.089, bar);
  a.cone(x, y + 2.43, z, 0.13, 0.03, 0.32, 5, gold);
  for (let i = 0; i < 3; i++)
    a.box(x + 0.28 + i * 0.52, y + 1.8, z, 0.52, 0.96, 0.06, [blue, canvas, 0xc4372c][i]);
}
export function cart(a: Sculpt, level: number) {
  a.box(0, 0.79, 0, 4.5, 0.23, 2.05, bar);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) a.box(0, 1 + i * 0.236, side, 4.46, 0.22, 0.16, shade(oak, 1.1 + i * 0.07));
    for (let i = -1; i <= 1; i++) a.box(i * 1.97, 1.26, side, 0.14, 1.22, 0.26, bar);
    for (const x of [-1.51, 1.51]) {
      for (let i = 0; i < 12; i++) {
        const t = (i * Math.PI) / 6;
        a.box(x + 0.72 * Math.sin(t), 0.79 + 0.72 * Math.cos(t), side * 1.27, 0.397, 0.16, 0.18, iron, -t);
        if (i % 2 === 0)
          a.beam(
            x,
            0.79,
            side * 1.27,
            x + 0.7 * Math.sin(t),
            0.79 + 0.7 * Math.cos(t),
            side * 1.27,
            0.085,
            timber,
          );
      }
      a.box(x, 0.79, side * 1.27, 0.35, 0.35, 0.32, bar);
      a.box(x, 0.79, side * 1.44, 0.19, 0.19, 0.06, gold);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const t = i * 0.451;
    a.box(
      0,
      1.75 + 1.11 * Math.cos(t),
      1.1 * Math.sin(t),
      4.37,
      0.15,
      0.53,
      shade(canvas, 1 - Math.abs(i) * 0.05),
      0,
      t,
    );
    for (const x of [-1.85, 1.85])
      a.box(x, 1.75 + 1.18 * Math.cos(t), 1.17 * Math.sin(t), 0.095, 0.092, 0.55, bar, 0, t);
  }
  a.box(0, 1.39, -1.12, 2.12, 0.68, 0.11, blue);
  for (let i = 0; i < level; i++)
    a.box((i - (level - 1) / 2) * 0.36, 1.38, -1.195, 0.24, 0.24, 0.052, gold, Math.PI / 4);
}
export function forge(a: Sculpt) {
  a.box(0, 0.19, 0, 5.34, 0.56, 3.95, 0x685b51);
  a.box(0, 1.32, 0.72, 4.64, 2.34, 2.19, 0xb07a58);
  for (const s of [-1, 1]) {
    a.box(0, 2.87, s * 0.92, 5.63, 0.23, 2.37, 0x413f50, 0, s * 0.41);
    a.box(s * 2.38, 1.32, -1.45, 0.21, 2.7, 0.21, bar);
    a.box(s * 1.49, 1.26, -0.44, 1.29, 1.54, 0.09, 0x4c3027);
    a.box(s * 1.49, 1.37, -0.5, 0.85, 0.58, 0.08, 0xffad48);
  }
  a.box(-1.37, 3.57, 0.62, 0.8, 2.8, 0.8, 0x8c4436);
  a.box(-1.37, 5, 0.62, 1, 0.19, 1, iron);
  a.box(0, 1.2, -0.44, 1.21, 1.94, 0.11, iron);
  a.box(0, 1.32, -0.5, 1.02, 0.75, 0.09, 0xe74d1d);
  a.box(0, 1.15, -0.56, 0.81, 0.27, 0.09, 0xffe566);
  a.box(0.84, 0.75, -1.12, 0.55, 0.65, 0.6, bar);
  a.box(0.84, 1.12, -1.12, 1.01, 0.18, 0.64, iron);
}
export function platform(a: Sculpt, floors = 1, sentries = 4) {
  for (let i = 0; i < floors; i++)
    a.local(0, i * deckSpacing, 0, 0, () => {
      gallery(a);
      if (sentries > floors * 6) a.box(0, 3.08, 0.64, 4.32, 0.38, 1.32, oak);
    });
  guidon(a, -2, 4.23 + (floors - 1) * deckSpacing, 1.33);
}
function gallery(a: Sculpt) {
  for (const x of [-2, 2])
    for (const z of [-1.34, 1.34]) {
      a.box(x, 2, z, 0.26, 5.04, 0.26, bar);
      a.beam(x, 0.1, z, -x, 2.61, z, 0.15, timber);
    }
  a.box(0, 2.72, 0, 4.81, 0.34, 3.42, oak);
  a.box(0, 3.29, -1.52, 4.73, 0.9, 0.32, bar);
  for (let j = -6; j <= 6; j++) a.box(j * 0.35, 3.34, -1.71, 0.31, 1.03, 0.09, timber);
  for (const s of [-1, 1]) a.box(s * 2.28, 3.36, 0, 0.28, 0.84, 3, oak);
  a.box(0, 3.8, -1.63, 4.95, 0.15, 0.48, 0xc49765);
  a.box(0, 3.29, -1.81, 1.1, 1.04, 0.05, blue);
  a.box(0, 3.3, -1.85, 0.64, 0.64, 0.05, gold, 0.785);
}
function rubble(a: Sculpt, s: Pick<CampSite, 'x' | 'z' | 'w' | 'depth'>, map: number) {
  const n = Math.min(32, Math.ceil(4 * s.w));
  for (let i = 0; i < n; i++) {
    const x = s.x + s.w * Math.cos(i * 4),
      z = s.z + s.depth * Math.sin(i * 3.28);
    a.box(
      x,
      ground(x, z, map) + 0.23,
      z,
      0.38 + (i % 5) * 0.42,
      0.32,
      0.51,
      i % 3 ? 0x443737 : 0x604941,
      0.18 * Math.sin(i),
      0.12,
      Math.sin(i) * 3,
    );
  }
}
function breastwork(a: Sculpt, s: CampSite, map: number, damage: number) {
  for (const panel of s.walls ?? []) {
    const across = panel.w > panel.depth,
      span = 2 * Math.max(panel.w, panel.depth),
      n = Math.ceil(span / 0.65);
    for (let i = 0; i < n; i++) {
      const d = span * ((i + 0.5) / n - 0.5),
        x = panel.x + (across ? d : 0),
        z = panel.z + (across ? 0 : d),
        y = ground(x, z, map);
      const height = 1.35 + Math.min(10, s.rank) * 0.145 - 0.24 * damage * (1 + Math.sin(i * 81));
      const stone = s.rank >= 10;
      a.local(x, y, z, across ? 0 : Math.PI / 2, () => {
        a.box(
          0,
          height * 0.5,
          0,
          span / n + 0.02,
          height,
          0.65,
          stone ? (i % 3 ? 0x887d68 : 0x776a59) : i % 3 ? oak : bar,
        );
        a.box(0, height, 0, 0.57, 0.16, 0.69, stone ? 0xb8aa92 : 0xcd955a);
        if (i % 4 === 0) {
          a.box(0, 0.67, 0.29, 0.18, 2.1, 0.22, bar, 0, 0.23);
          if (s.rank >= 5) a.box(0, 1.2, -0.34, Math.min(span, 2.6), 0.16, 0.16, iron);
          if (stone) a.box(0, height + 0.25, 0, 1.04, 0.5, 0.74, 0xb4a48c);
        }
      });
    }
  }
  const x = Math.sign(s.x) * 8,
    z = s.z,
    y = ground(x, z, map);
  for (const u of [-1.45, 1.45]) {
    a.box(x + u, y + 1.24, z, 0.28, 3.57, 0.46, bar);
    a.box(x + u, y + 3.1, z, 0.36, 0.22, 0.48, gold);
  }
  a.box(x, y + 2.83, z, 3.35, 0.42, 0.52, blue);
  a.box(x, y + 2.86, z - 0.27, 0.7, 0.7, 0.09, canvas);
  a.box(x, y + 2.86, z - 0.33, 0.15, 0.49, 0.06, 0xb6292c);
  a.box(x, y + 2.86, z - 0.34, 0.47, 0.15, 0.06, 0xb6292c);
}
export function campKey(b: Battle) {
  const train = b.c.baggage;
  return train
    ? Object.values(train.rank).join(',') +
        '/' +
        b.base.map(damageStage).join('') +
        '/' +
        b.support +
        '/' +
        b.rivalCamp?.overrun + '/' + (b.rivalCamp?.buildings.map(damageStage).join('') ?? '')
    : '';
}
export function drawBase(a: Sculpt, b: Battle, spans?: Map<Structure, [number, number]>) {
  const t = b.c.baggage;
  if (!t) return;
  const map = b.map,
    r = campRanks(b.c, true);
  if (b.rivalCamp) drawRivalCamp(a, b, spans);
  for (const s of b.base) {
    const y = ground(s.x, s.z, map),
      d = damageStage(s);
    if (!s.life) {
      if (!b.pyres.buildings.ashes.has(s)) rubble(a, s, map);
      continue;
    }
    const first = a.vertexCount;
    switch (s.id) {
      case 'east':
      case 'west':
        breastwork(a, s, map, d);
        break;
      case 'ward':
        for (let i = 0; i < tentCount(b.c); i++) {
          const p = medicalTent(map, i);
          a.local(p.x, ground(p.x, p.z, map), p.z, p.angle, () => infirmary(a, d, map), i === 0 ? 1.3 : 1.04);
        }
        if (r.beds)
          a.local(s.x + Math.sign(s.x) * 2.45, y, s.z, 0, () => {
            for (let i = 0; i < Math.min(3, r.beds); i++) {
              a.box(0, 0.38, i - 1, 0.7, 0.26, 0.91, oak);
              a.box(0, 0.55, i - 1, 0.71, 0.12, 0.94, canvas);
              a.box(0, 0.63, i - 1, 0.72, 0.1, 0.47, 0xad3934);
            }
          });
        break;
      case 'billets':
        a.local(s.x, y, s.z, Math.PI, () => barracks(a, d));
        break;
      case 'wagons':
        a.local(s.x, y, s.z, 0, () => cart(a, r.wagons));
        a.local(s.x + Math.sign(s.x) * 2.8, y, s.z, Math.PI / 2, () => crates(a, 2 + r.wagons));
        if (r.kitchen)
          a.local(s.x, y, s.z + 2.83, 0.1, () => {
            a.box(0, 0.38, 0, 3, 0.42, 1.53, bar);
            a.cone(0, 0.57, 0, 0.55, 0.76, 0.74, 9, iron);
            a.cone(0, 1.33, 0, 0.65, 0.65, 0.03, 9, 0xcc8b47);
          });
        break;
      case 'forge':
        a.local(s.x, y, s.z, 0, () => forge(a));
        break;
      case 'guard':
        a.local(s.x, y, s.z, 0, () => platform(a, s.floors, s.sentries));
        break;
    }
    if (d && s.id !== 'west' && s.id !== 'east')
      for (let i = 0; i <= d; i++) {
        a.box(
          s.x + Math.sin(i * 4) * 1.6,
          y + 0.59,
          s.z - s.depth - 0.14,
          0.44,
          2.42,
          0.27,
          0x442d28,
          0.37 + i * 0.75,
        );
      }
    spans?.set(s, [first, a.vertexCount]);
  }
}

function drawRivalCamp(a: Sculpt, b: Battle, spans?: Map<Structure, [number, number]>) {
  const camp = b.rivalCamp!,
    map = b.map;
  const { gate, flag } = camp.site;
  const colors = uniforms[camp.rival];
  const build = (dx: number, dz: number, angle: number, draw: () => void, scale = 1) => {
    const x = gate.x + dx,
      z = gate.z + dz;
    a.local(x, ground(x, z, map), z, angle, draw, scale);
  };
  for (const t of camp.buildings) {
    if (!t.life) {
      rubble(a, t, map);
      continue;
    }
    const start = a.vertexCount;
    const stage = damageStage(t);
    build(t.x - gate.x, t.z - gate.z, t.angle, () => {
      if (t.section === 'ward') infirmary(a, stage, map);
      else if (t.section === 'billets') barracks(a, stage, [colors.coat, colors.flag, colors.facing]);
      else cart(a, 2 - stage);
    }, t.scale);
    spans?.set(t, [start, a.vertexCount]);
    if (t.section === 'wagons') {
      const side = Math.sign(t.x - gate.x);
      build(side * 5.5, 0, side * 0.16, () => crates(a, 6 - 2 * stage));
      build(side * 13, -6, side * 0.6, () => crates(a, 5 - 2 * stage));
    }
  }
  if (camp.ruined) {
    a.box(flag.x, ground(flag.x, flag.z, map) + .15, flag.z, 4.4, .18, .18, timber, 0, 0, .37);
    return;
  }
  // The forward post changes colours when the evacuation route is cut.
  a.local(flag.x, ground(flag.x, flag.z, map), flag.z, 0, () => {
    a.box(0, 2.75, 0, 0.16, 5.75, 0.16, timber);
    a.cone(0, 5.68, 0, 0.21, 0.05, 0.55, 6, gold);
    const stripes = camp.overrun ? [blue, canvas, 0xb83526] : [colors.coat, colors.flag, colors.facing];
    for (let j = 0; j < 3; j++) a.box(0.43 + 0.86 * j, 4.31, 0, 0.87, 1.75, 0.093, stripes[j]);
    a.local(-1.59, 0, 0, -0.35, () => crates(a, 4), 0.78);
  });
}
