import { campScenes, laundry } from './camp-scenes';
import { infirmaryStage, rollCall } from './camp-rounds';
import { campRanks } from './baggage';
// One camp plan serves the terrain painter, construction, the animated parties
// and the picking surface. The army pitches on a level terrace above the valley.
import * as T from 'three';
import { country } from './geography';
import type { Battle } from './battle';
import { Sculpt, shade } from './mesh';
import { cart, crates, forge, platform } from './rear-art';
import { infirmary, barracks } from './forts';
import { colours, enlisted, type Campaign } from './regiment';
import { arena, ground, randomStream, clamp } from './world';
import { visualRank, standing, type Project, type Station, improvements } from './baggage';

const wood = 0x8e5135,
  oak = 0x583226,
  dark = 0x2b2430,
  brass = 0xf8bd54,
  linen = 0xffe7b3;
export const paradeGround = { x: 32.4, z: 1 } as const;
export const campPosts = {
  billets: [-15, -8.9, 4, 6.7, 6.9, 'Barracks', 'barracks'],
  headquarters: [0, -8.6, 5.9, 5, 5.3, 'Headquarters', 'flag'],
  ward: [14.2, -7.8, 4.9, 6.2, 5.5, 'Hospital', 'medic'],
  forge: [-14.9, 5.9, 4.8, 5.6, 3, 'Workshop', 'hammer'],
  wagons: [-14.9, 12.6, 3.2, 6.4, 2.8, 'Wagons', 'wagon'],
  fire: [0, 6.6, 2.4, 3.2, 3.1, 'Veterans', 'award'],
  kitchen: [-4, 10.6, 2.5, 1.9, 2.5, 'Kitchens', 'kitchen'],
  horses: [14.8, 6.8, 3.5, 6, 4.8, 'Remounts', 'horse'],
  guard: [4, 16.1, 3.9, 3.4, 1.9, 'Defences', 'fort'],
} as const;
export type CampPost = keyof typeof campPosts;
export const posts = Object.keys(campPosts) as CampPost[];
export const postFor = (k: Project): CampPost =>
  k === 'kitchen'
    ? 'kitchen'
    : k === 'remounts'
      ? 'horses'
      : k === 'walls' || k === 'shelter'
        ? 'guard'
        : improvements[k].site;
export const stationFor = (p: CampPost): Station | undefined =>
  p === 'headquarters' || p === 'horses' || p === 'fire' ? undefined : p === 'kitchen' ? 'wagons' : p;
export const campExtent = 192;
export const campHeight = (x: number, z: number) => {
  const d = Math.max(0, Math.abs(x) - 34, Math.abs(z) - 17);
  return (
    clamp((d - 28) / 29, 0, 1) *
    (Math.sin(0.107 * x + 1.8) * 2.6 +
      Math.sin(0.15 * z - 0.04 * x) * 1.7 +
      Math.cos(0.19 * x + 0.12 * z) * 1.2 +
      1.5)
  );
};
function road(x: number, z: number) {
  // The wheel ruts follow the same rounded loop as the moving wagons.
  const ax = Math.abs(x) - 4.6,
    az = Math.abs(z) - 11.5;
  const loop = Math.abs(Math.hypot(Math.max(0, ax), Math.max(0, az)) + Math.min(Math.max(ax, az), 0) - 2.7);
  return Math.min(
    loop,
    Math.abs(z + 19.1) + Math.max(0, Math.abs(x) - 35),
    Math.abs(z - 31.95) + Math.max(0, Math.abs(x) - 34),
    Math.abs(z - 24.42) + Math.max(0, Math.abs(x) - 36),
    Math.abs(x - 38.91) + Math.max(0, Math.abs(z) - 33),
    Math.abs(x + 27.47) + Math.max(0, Math.abs(z) - 34),
    Math.abs(Math.abs(x) - 52.6) + Math.max(0, Math.abs(z) - 39),
    Math.abs(z - 2.15),
    Math.abs(x) + Math.max(0, 13 - z),
    Math.abs(x - 7.3) + Math.max(0, z + 13),
    Math.abs(x + 15) + Math.max(0, 8 - z),
  );
}
const paint = {
  summer: [0x89934a, 0xb69f66, 0x4a693f, 0x6d8942],
  autumn: [0xa89051, 0xc3a16d, 0xc85226, 0xf49b37],
  harvest: [0xa6a04f, 0xbf9a60, 0x657230, 0xe1a042],
  desert: [0xddb773, 0xc39c5f, 0x558449, 0x8a9749],
  ash: [0x786e60, 0xa8977c, 0x493b37, 0x5b4f46],
  winter: [0xe6edf6, 0xb5afb2, 0x395551, 0x566664],
};
type Palette = keyof typeof paint;
export function campTerrain(map: number) {
  const rnd = randomStream(518 + map),
    season = country(map)?.season ?? 'summer';
  const [turf, path] = paint[season],
    n = 768,
    size = campExtent,
    data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    const z = (j / n - 0.5) * size,
      groove = Math.sin(z * 0.5) * 0.081;
    for (let i = 0; i < n; i++) {
      const x = (i / n - 0.5) * size,
        d = road(x, z) + groove;
      const track = d < 1.2 + rnd() * 0.53;
      const yard =
        !track &&
        ((x < -8 && x > -21 && z > -7 && z < 1) ||
          Math.hypot(x, z - 6.6) < 3.3 ||
          (x > 9 && x < 21 && z > 2.8 && z < 11));
      const patch =
        Math.sin(Math.floor(x * 0.65) + Math.floor(z * 0.4)) * 0.022 +
        Math.cos((x + z) * 0.47) * 0.055 +
        Math.sin(x * 0.36) * 0.042;
      let tint = track ? path : yard && rnd() < 0.41 ? path : turf;
      if (Math.abs(z) > 30 && z < 0 && !track && season === 'harvest' && Math.cos(x * 0.2) > 0.06)
        tint = Math.sin(z * 3) > 0 ? 0xe7b846 : 0xaf8129;
      const rut = track && Math.abs(d - 0.77) < 0.13;
      const lum =
        (rut ? 0.82 : track ? 0.98 : yard ? 0.91 : 1) +
        patch +
        (rnd() - 0.5) * (season === 'winter' ? 0.08 : 0.143);
      const off = (j * n + i) * 4;
      data[off] = Math.min(255, (tint >> 16) * lum);
      data[off + 1] = Math.min(255, ((tint >> 8) & 255) * lum);
      data[off + 2] = Math.min(255, (tint & 255) * lum);
      data[off + 3] = 255;
    }
  }
  const tex = new T.DataTexture(data, n, n);
  tex.magFilter = T.NearestFilter;
  tex.minFilter = T.LinearMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  const geo = new T.PlaneGeometry(size, size, 128, 128).rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setY(i, campHeight(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  return { tex, geo, grove: grove(map, season) };
}
function grove(map: number, season: Palette) {
  const rnd = randomStream(54534 + map),
    a = new Sculpt(),
    [, , leaf, top] = paint[season],
    snow = season === 'winter',
    palms = season === 'desert';
  // Small standing groups with clear avenues out to the road.
  for (let i = 0; i < (palms ? 355 : 870); i++) {
    const theta = rnd() * Math.PI * 2,
      r = 23 + 54 * rnd() ** 1.14;
    const x = r * Math.sin(theta),
      z = r * Math.cos(theta);
    if (
      (Math.abs(x) > 45 && Math.abs(x) < 60 && Math.abs(z) < 43) ||
      (Math.abs(x) < 29 && z > -24 && z < 25) ||
      (Math.abs(x) < 38 && z >= 28 && z < 47) ||
      (x > 21 && x < 46 && Math.abs(z) < 16) ||
      (Math.abs(x) < 47 && z > -40 && z < 30 && ((x < 0 && z < 17) || z < -12 || z > 17)) ||
      road(x, z) < 3 ||
      Math.cos(0.25 * x + 0.31 * z) < -0.37
    )
      continue;
    const base = campHeight(x, z) - 0.36,
      h = (3.2 + rnd() * 5.4) * (r < 28 ? 0.75 : 1);
    const tint = shade(rnd() < 0.56 ? leaf : top, 0.72 + rnd() * 0.34);
    a.box(x, base + h * 0.39, z, 0.33, h * 0.78, 0.34, palms ? 0x805333 : oak);
    if (palms) {
      for (let j = 0; j < 7; j++) {
        const q = j * 0.898,
          dx = Math.sin(q),
          dz = Math.cos(q),
          y = base + h * 0.77;
        a.beam(x, y, z, x + 1.46 * dx, y + 0.63, z + 1.46 * dz, 0.26, tint, 0.54);
        a.beam(
          x + 1.46 * dx,
          y + 0.63,
          z + 1.46 * dz,
          x + 2.37 * dx,
          y - 0.42,
          z + 2.37 * dz,
          0.28,
          tint,
          0.38,
        );
      }
    } else if (snow || i % 3 === 0) {
      for (let j = 0; j < 3; j++) {
        const w = h * (0.23 - j * 0.044);
        a.cone(
          x,
          base + h * (0.21 + 0.22 * j),
          z,
          w,
          0.04,
          h * 0.4,
          5,
          shade(snow ? leaf : 0x2d5742, 0.8 + 0.12 * j),
          j,
        );
        if (snow) a.cone(x, base + h * (0.29 + 0.22 * j), z, w * 0.9, 0.02, h * 0.32, 5, 0xe6ebfc, j);
      }
    } else if (season !== 'ash') {
      for (let j = 0; j < 4; j++)
        a.box(
          x + 0.12 * h * Math.sin(j * 2),
          base + h * (0.58 + 0.077 * j),
          z + 0.14 * h * Math.cos(j * 2),
          0.39 * h,
          0.36 * h,
          0.33 * h,
          shade(tint, 0.88 + 0.089 * j),
          0.05,
          0.12,
          j,
        );
    } else a.beam(x, base + 0.33 * h, z, x + Math.sin(i), base + 0.76 * h, z + Math.cos(i), 0.18, tint);
  }
  for (let i = 0; i < 1300; i++) {
    const x = 68 * (rnd() - 0.5),
      z = 64 * (rnd() - 0.5);
    if (road(x, z) < 1.38 || Math.hypot(x, z - 6) < 3.9) continue;
    const y = campHeight(x, z),
      h = 0.065 + rnd() * 0.22;
    const rock = i % 5 === 0 || snow;
    a.box(
      x,
      y + h * 0.22,
      z,
      rock ? 0.31 : 0.097,
      h,
      0.19,
      rock ? shade(snow ? 0xdfebfc : 0x92775e, 0.72 + rnd() * 0.39) : shade(leaf, 1.05 + rnd() * 0.34),
      0.26,
      0,
      x,
    );
  }
  return a.geometry();
}

function tent(a: Sculpt, stripe: number, main = false, winter = false) {
  const edge = main ? brass : 0xc59d66;
  for (const s of [-1, 1]) {
    a.box(s * 1.6, 0.61, 0, 0.09, 1.29, 3.28, 0xceab79);
    a.box(s * 0.86, 1.96, 0, 2.31, 0.13, 3.81, linen, -s * 0.76);
    for (const end of [-1, 1]) {
      a.box(s * 0.88, 2, end * 1.59, 2.38, 0.12, 0.22, stripe, -s * 0.76);
      a.box(s * 1.61, 0.83, end * 1.69, 0.12, 1.66, 0.12, oak);
      a.beam(s * 1.62, 1.27, end * 1.71, s * 2.16, 0, end * 1.99, 0.032, edge);
      a.box(s * 2.15, 0.1, end * 1.96, 0.067, 0.29, 0.056, wood, -s * 0.28);
    }
    a.box(s * 1.67, 1.16, 0, 0.11, 0.23, 3.81, stripe);
    a.box(s * 1.22, 0.8, 1.63, 0.85, 1.6, 0.097, linen);
    a.box(s * 0.79, 0.86, 1.71, 0.078, 1.77, 0.11, edge);
    if (winter) a.box(s * 0.73, 2.22, 0, 1.99, 0.13, 2.7, 0xe6edf8, -s * 0.76);
    a.box(s * 0.87, 1.41, 1.78, 1.41, 0.18, 0.11, stripe);
  }
  a.box(0, 1.24, -1.64, 3.12, 2.41, 0.08, 0xb79570);
  for (let j = 0; j < 7; j++) a.box(0, 1.54 + j * 0.164, 1.62, 2.74 - 0.39 * j, 0.169, 0.11, linen);
  a.box(0, 2.76, 0, 0.21, 0.15, 3.96, wood);
  a.box(0, 0.06, 0, 3.22, 0.12, 3.36, oak);
  a.box(0, 1.96, 1.7, 0.72, 0.72, 0.11, stripe, Math.PI / 4);
  a.box(0, 1.96, 1.77, 0.365, 0.365, 0.1, brass, Math.PI / 4);
  if (main)
    for (let j = -5; j <= 5; j++)
      a.box(0.286 * j, 1.33, 1.87, 0.2, 0.2, 0.04, j % 2 ? edge : linen, Math.PI / 4);
}
function barrel(a: Sculpt, x: number, z: number, hay = false) {
  const c = hay ? 0xe8ae48 : 0xb37439;
  a.cone(x, 0, z, 0.4, 0.445, 0.49, 8, c);
  a.cone(x, 0.49, z, 0.445, 0.4, 0.49, 8, c);
  for (const h of [0.21, 0.74]) a.cone(x, h, z, 0.45, 0.45, 0.074, 8, hay ? wood : dark);
}
function rack(a: Sculpt, x: number, z: number, n: number) {
  a.box(x, 0.69, z, n * 1.2, 0.16, 0.66, wood);
  for (const side of [-1, 1]) a.box(x + (n * 0.6 - 0.19) * side, 0.36, z, 0.14, 0.66, 0.6, oak);
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) * 0.5) * 1.09;
    a.box(u, 1, z, 0.9, 0.42, 0.59, 0xb56c38);
    a.box(u, 1.2, z, 0.94, 0.12, 0.63, linen);
    a.box(u, 1.05, z + 0.305, 0.16, 0.16, 0.05, brass);
  }
}
function lamp(a: Sculpt, x: number, y: number, z: number) {
  a.box(x, y + 0.79, z, 0.11, 1.64, 0.11, oak);
  a.box(x, y + 1.74, z, 0.31, 0.49, 0.31, dark);
  a.tag = 1;
  a.box(x, y + 1.76, z, 0.34, 0.35, 0.34, 0xffcb52);
  a.tag = 0;
  a.cone(x, y + 2, z, 0.3, 0, 0.22, 4, dark, 0.785);
}
function firepit(a: Sculpt, x: number, z: number, kitchen = false) {
  for (let j = 0; j < 11; j++) {
    const q = (j * Math.PI * 2) / 11;
    a.box(
      x + 0.75 * Math.sin(q),
      0.147,
      z + 0.75 * Math.cos(q),
      0.38,
      0.294,
      0.31,
      shade(0x76645d, 0.84 + (j % 3) * 0.14),
      0,
      0,
      q,
    );
  }
  for (let j = 0; j < 4; j++) a.box(x, 0.11 + 0.049 * j, z, 1.26, 0.178, 0.21, oak, 0, 0, j * 0.78);
  if (kitchen) {
    for (const s of [-1, 1]) a.box(x + s, 1, z, 0.12, 2, 0.12, wood);
    a.box(x, 1.91, z, 2.45, 0.11, 0.11, oak);
    a.box(x, 1.6, z, 0.05, 0.67, 0.05, dark);
    a.cone(x, 0.831, z, 0.38, 0.537, 0.426, 8, dark);
    a.cone(x, 1.26, z, 0.54, 0.54, 0.06, 8, 0x807172);
    a.box(x, 1.34, z, 0.14, 0.08, 0.14, dark);
  }
}
export const hearths = [
  [0, 6.6],
  [-4, 10.6],
  [-14.84, 6.56],
  [17.94, 15.44],
  [-16.4, -18.6],
  [15.74, -18.7],
] as const;
export const forges = [
  [-14.8, 8.26],
  [-18.8, 8.31],
  [-11.2, 8.28],
] as const;
export function smiths(b: Battle) {
  return !standing(b.c, 'forge') ? 0 : Math.min(forges.length, 1 + Math.floor(visualRank(b.c, 'forge') / 2));
}
export const cots = Array.from(
  { length: 6 },
  (_, i) => [10.6 + (i % 3) * 3.85, i < 3 ? -4.63 : -0.76] as const,
);
export const campsKey = (b: Battle) => {
  const losses = rollCall(b.c);
  return JSON.stringify([
    b.map,
    b.c.night,
    campScale(b.c).tentCount,
    // Purchases continue to improve logistics after a facility has
    // reached its largest model. Keep the GPU geometry for those ranks.
    campRanks(b.c, true),
    Math.min(15,b.c.baggage?.rank.walls ?? 0),
    b.towers.map(t=>[t.floors,t.sentries,!!t.life]),
    b.c.baggage?.condition,
    b.c.baggage?.isolation,
    infirmaryStage(b.c),
    losses.markers,
    Boolean(losses.recent),
    b.c.livery,
  ]);
};
function fallen(a: Sculpt, x: number, z: number) {
  for (let i = 0; i < 23; i++)
    a.box(
      x + Math.cos(i * 1.82) * (i % 5) * 1.06,
      0.072 + (i % 3) * 0.024,
      z + 1.9 * Math.sin(i),
      0.28,
      0.28,
      1.93,
      i % 3 ? 0x483633 : 0x866b5a,
      0,
      i * 0.026,
      i,
    );
  for (const u of [-2, 2]) a.box(x + u, 1.43, z - 0.58, 0.21, 3.14, 0.21, 0x443433, u * 0.16);
}
// The army pitches its tents in streets. Keep the original central yards and
// expand outwards so the same landmarks are usable at every stage.
export function campScale(c: Campaign) {
  const r = campRanks(c, true);
  const tentCount = Math.min(
    56,
    Math.max(
      3,
      Math.ceil(enlisted(c) / 93) + Math.floor(c.companies.length / 3) + visualRank(c, 'billets') * 2,
    ),
  );
  const size = clamp((tentCount - 10) / 61 + Object.values(r).reduce((sum, v) => sum + v, 0) / 124, 0, 1);
  return { tentCount, size };
}
export const yard = (key: Project, i: number): [number, number] => {
  // Parallel streets flank the old camp. Keep the east-west road clear.
  switch (key) {
    case 'water':
      return [-49, -38 + i * 5];
    case 'teamsters':
      return [-49, -18 + i * 5];
    case 'musicians':
      return [-56, -38 + i * 5];
    case 'wrights':
      return [-56, -18 + i * 5];
    case 'shelter':
      return [-49, 6 + i * 5];
    case 'palisade':
      return [-49, 26 + i * 5];
    case 'gabions':
      return [-56, 6 + i * 5];
    case 'bell':
      return [-56, 26 + i * 5];
    case 'remounts':
      return [49, 6 + i * 5];
    case 'wheels':
      return [56, 6 + i * 5];
    case 'mess':
      return [49, 26 + i * 5];
    case 'laundry':
      return [49, -38 + i * 5];
    case 'dispensary':
      return [49, -18 + i * 5];
    case 'academy':
      return [11 + i * 6, -38.8];
    case 'market':
      return [-12 - i * 6, 39.6];
    case 'recovery':
      return [12 + i * 6, 40];
    case 'guides':
      return [12 + i * 6, 29];
    case 'pioneers':
      return [-12 - i * 6, 34];
    case 'ambulances':
      return [12 + i * 6, 35];
    case 'billets':
      return [-23 + (i % 5) * 5.52, -26.6 - 5.45 * Math.floor(i / 5)];
    case 'wagons':
      return [-12.2 - i * 4.4, 21.3];
    case 'reserve':
      if (i >= 5) return [-36 - (i - 5) * 5, -37.3];
      return [-30.4 + i * 5.38, -37.3];
    case 'kitchen':
      return [-12 - i * 5.13, 27];
    case 'forge':
      if (i >= 4) return [-35 - (i - 4) * 5, 21.3];
      return [-30 - i * 4.1, 6.68];
    case 'school':
      if (i >= 3) return [35 + (i - 3) * 5, 29];
      return [26 + i * 5.9, -10.9];
    case 'ward':
      return [10.22 + i * 5.7, -15.93];
    case 'surgeons':
      return [11 + i * 5.8, -21.7];
    case 'beds':
      return [11 + i * 5.8, -27.7];
    case 'bearers':
      return [11 + i * 5.8, -33.15];
    case 'guard':
      if (i >= 5) return [35.7 + (i - 5) * 4.4, 22.7];
      return [11 + i * 5.17, 22.7];
    case 'walls':
      return [13.7 + i * 4.12, 18.54];
  }
};
function tentStreets() {
  const sites: [number, number, number][] = [];
  for (let i = 0; i < 6; i++) sites.push([4.8 * (i - 4), -21.5, 0.03]);

  for (let lane = 0; lane < 4; lane++) {
    for (let i = 0; i < 8; i++) {
      if (i === 4 || (lane > 0 && i === 5)) continue;
      sites.push([-25.32 - lane * 4.98, -16.38 + i * 4.55, 1.57]);
    }
  }
  for (let lane = 0; lane < 3; lane++)
    for (let i = 0; i < 4; i++) sites.push([-29.1 - i * 4.72, -21.8 - lane * 5, 0]);
  for (let i = 0; i < 14; i++) sites.push([43.55, -35 + i * 4.73, -1.57]);

  return sites;
}
const streets = tentStreets();
export const expansionSites = (c: Campaign) => {
  const tents = streets.slice(0, campScale(c).tentCount);
  const buildings = (Object.keys(improvements) as Project[]).flatMap((project) =>
    Array.from({ length: visualRank(c, project) }, (_, index) => {
      const [x, z] = yard(project, index);
      return { project, index, x, z };
    }),
  );
  const losses = rollCall(c);
  return { tents, buildings, ward: standing(c, 'ward'), memorial: !!losses.dead, burial: !!losses.recent };
};
function campProject(a: Sculpt, b: Battle, k: Project, i: number, stripe: number, snow: boolean) {
  switch (k) {
    case 'water':
      for (const x of [-1, 0, 1]) {
        barrel(a, x, 0);
        a.cone(x, 0.99, 0, 0.35, 0.35, 0.04, 10, 0x6da7ba);
      }
      a.box(0, 1.58, -0.8, 3.5, 0.12, 0.1, oak);
      for (const x of [-1.6, 1.6]) a.box(x, 0.8, -0.8, 0.13, 1.6, 0.13, wood);
      break;
    case 'teamsters':
      cart(a, 0);
      barrel(a, 1.3, 0, true);
      lamp(a, -1.5, 0, 0.5);
      break;
    case 'musicians':
      tent(a, 0xab2923, false, snow);
      for (const x of [-0.8, 0, 0.8]) {
        a.cone(x, 0.02, 1.62, 0.34, 0.34, 0.53, 10, 0x294993);
        for (const h of [0.03, 0.5]) a.cone(x, h, 1.62, 0.36, 0.36, 0.07, 10, brass);
        a.cone(x, 0.57, 1.62, 0.32, 0.32, 0.02, 10, linen);
      }
      break;
    case 'wrights':
      rack(a, -1, -0.8, i + 1);
      for (let j = 0; j < 5; j++)
        a.box(0, 0.09 + j * 0.18, 0.7, 3.6 - j * 0.22, 0.16, 0.79, j % 2 ? oak : wood);
      break;
    case 'gabions':
      for (const x of [-1.2, 0, 1.2]) {
        for (let j = 0; j < 9; j++)
          a.cone(x, j * 0.15, 0, 0.56, 0.54, 0.15, 9, j % 2 ? 0xb78d53 : wood);
        a.cone(x, 1.32, 0, 0.48, 0.3, 0.13, 9, oak);
      }
      break;
    case 'bell':
      for (const x of [-0.75, 0.75]) a.box(x, 1.66, 0, 0.24, 3.32, 0.26, oak);
      a.box(0, 3.2, 0, 2.24, 0.28, 0.38, wood);
      a.cone(0, 3.31, 0, 1.56, 0.12, 0.82, 4, 0x3f465a, 0.785);
      a.box(0, 2.63, 0, 0.13, 1.18, 0.13, oak);
      a.cone(0, 1.08, 0, 0.61, 0.31, 1.18, 10, brass);
      a.cone(0, 1, 0, 0.68, 0.62, 0.13, 10, 0xffce69);
      a.cone(0, 0.77, 0, 0.14, 0.14, 0.27, 8, dark);
      break;
    case 'shelter':
      for (const x of [-1.53, 1.53]) for (const z of [-1, 1]) a.box(x, 1, z, 0.17, 2, 0.17, wood);
      a.box(0, 2.06, 0, 3.82, 0.21, 2.85, snow ? linen : 0x623f30, 0, 0.13);
      crates(a, 3);
      barrel(a, -1, 0.76);
      break;
    case 'palisade':
      for (let j = 0; j < 8; j++)
        a.box(-1.55 + j * 0.44, 1, 0, 0.39, 2 + (j % 2) * 0.22, 0.36, j % 2 ? wood : oak);
      for (const h of [0.45, 1.5]) a.box(0, h, 0.26, 3.8, 0.19, 0.15, 0xb07b43);
      break;
    case 'remounts':
      for (const x of [-1.75, 1.75])
        for (const z of [-1.3, 1.3]) a.box(x, 0.67, z, 0.16, 1.34, 0.16, oak);
      for (const h of [0.45, 1]) {
        a.box(0, h, -1.3, 3.6, 0.15, 0.14, wood);
        for (const x of [-1.75, 1.75]) a.box(x, h, 0, 0.14, 0.15, 2.64, wood);
      }
      for (const x of [-0.8, 0.6]) barrel(a, x, 0, true);
      break;
    case 'mess':
      firepit(a, 0, -0.64, true);
      for (const z of [0.88, 1.62]) a.box(0, 0.36, z, 3.36, 0.22, 0.37, wood);
      barrel(a, 1.62, -0.48);
      break;
    case 'wheels':
      cart(a, 1);
      rack(a, 1.38, 0.68, 3);
      a.box(0, 2.48, 0, 3.93, 0.18, 3.21, 0x624036, 0, -0.09);
      for (const x of [-1.6, 1.6])
        for (const z of [-1.32, 1.32]) a.box(x, 1.23, z, 0.14, 2.46, 0.14, oak);
      break;
    case 'laundry':
      laundry(a, stripe);
      break;
    case 'dispensary':
      tent(a, 0x486957, false, snow);
      a.box(0, 0.54, 1.65, 2.68, 1.08, 0.48, oak);
      for (let j = 0; j < 7; j++)
        a.cone(-1 + j * 0.33, 1.09, 1.65, 0.12, 0.07, 0.34, 6, [0x466c42, linen, 0x98392c][j % 3]);
      break;
    case 'academy':
      tent(a, 0x264d88, true, snow);
      a.box(0, 0.46, 2.29, 2.1, 0.92, 0.78, oak);
      a.box(0, 0.94, 2.29, 1.7, 0.04, 0.7, linen);
      for (let j = 0; j < 6; j++)
        a.box(-0.69 + j * 0.24, 0.97, 2.16 + 0.18 * Math.sin(j), 0.25, 0.02, 0.07, 0x8b331d);
      lamp(a, -1.67, 0, 2.36);
      break;
    case 'market':
      for (const s of [-1, 1])
        for (const d of [-1, 1]) a.box(s * 1.51, 1.11, d * 0.87, 0.13, 2.22, 0.13, oak);
      for (let j = -3; j <= 3; j++) {
        const fabric = j % 2 ? linen : 0xa53924;
        a.box(j * 0.54, 2.32, 0, 0.55, 0.12, 2.52, fabric, 0, -0.12);
        a.box(j * 0.54, 2.02, 1.21, 0.55, 0.38, 0.09, fabric);
      }
      a.box(0, 0.53, 0.65, 3.48, 1.06, 0.73, wood);
      for (let j = -2; j <= 2; j++)
        a.box(j * 0.56, 1.18, 0.7, 0.51, 0.3, 0.49, j % 2 ? brass : 0x62833b);
      barrel(a, -1.99, 1.21);
      break;
    case 'recovery':
      for (const s of [-1, 1]) {
        a.box(s * 1.46, 0.21, 0, 0.92, 0.42, 3.22, wood);
        a.box(s * 1.46, 0.49, 0, 0.82, 0.21, 3.1, snow ? 0xdbe0dd : 0x597341);
        for (let j = -3; j <= 3; j++)
          a.box(
            s * 1.46 + 0.21 * Math.sin(j),
            0.67,
            j * 0.43,
            0.18,
            0.19,
            0.21,
            j % 2 ? brass : linen,
          );
      }
      a.box(0, 0.29, -0.81, 1.91, 0.58, 0.59, oak);
      a.box(0, 0.87, -1.04, 1.91, 0.62, 0.13, wood);
      a.box(0, 1.51, -1.58, 0.09, 3.02, 0.1, oak);
      a.box(0, 2.54, -1.54, 0.95, 0.95, 0.12, linen);
      for (const span of [0.22, 0.73]) a.box(0, 2.54, -1.46, span, 0.95 - span, 0.075, 0xbf3029);
      break;
    case 'billets':
      if (i % 3 === 0) barracks(a, 0);
      else tent(a, stripe, false, snow);
      break;
    case 'reserve':
      tent(a, 0x835433, false, snow);
      crates(a, 2);
      break;
    case 'school':
      a.box(0, 0.23, 0, 4.48, 0.46, 2.15, oak);
      for (let j = -2; j <= 2; j++) a.box(j, 0.49, 0, 0.98, 0.06, 2.16, wood);
      for (const s of [-1, 1]) {
        a.box(s * 2, 2, -0.84, 0.1, 3.84, 0.1, brass);
        for (let j = 0; j < 3; j++)
          a.box(s * (1.77 - j * 0.37), 3.37, -0.84, 0.39, 0.83, 0.09, [stripe, linen, 0xb5311d][j]);
      }
      a.box(0, 0.28, 1.32, 2, 0.25, 0.63, wood);
      break;
    case 'wagons':
      cart(a, i + 1);
      barrel(a, 1.45, 0.83, true);
      break;
    case 'kitchen':
      firepit(a, 0, 0, true);
      barrel(a, -1.7, 0.48);
      barrel(a, 1.52, -1.36, true);
      break;
    case 'forge':
      a.box(0, 0.43, 0, 2.63, 0.18, 1.8, wood);
      for (const u of [-1, 1])
        for (const v of [-1, 1]) a.box(1.1 * u, 0.79, 0.71 * v, 0.15, 1.61, 0.15, oak);
      a.box(0, 1.78, 0, 3.85, 0.23, 2.56, 0x534a45, 0, -0.12);
      rack(a, 0, -0.2, i + 1);
      break;
    case 'ward':
    case 'beds':
      infirmary(a, k === 'ward' ? 1 : 0, b.map);
      break;
    case 'guides':
      tent(a, 0x306842, false, snow);
      a.box(-1.9, 1.65, 0, 0.1, 3.3, 0.1, oak);
      a.box(-1.37, 2.94, 0, 1.08, 0.65, 0.07, 0x36805b);
      break;
    case 'pioneers':
      cart(a, i + 1);
      crates(a, 2);
      rack(a, 1.9, -0.7, i + 1);
      break;
    case 'ambulances':
    case 'bearers':
      cart(a, 0);
      a.box(0, 2.33, 0, 1.12, 0.13, 0.34, 0xbb2922);
      a.box(0, 2.33, 0, 0.34, 0.13, 1.15, 0xbb2922);
      break;
    case 'surgeons':
      tent(a, 0xa93225, false, snow);
      a.box(0, 0.62, 2.3, 2.75, 1.2, 0.64, wood);
      a.box(0, 1.27, 2.3, 2.84, 0.08, 0.72, linen);
      break;
    case 'guard':
      tent(a, 0xa93130, false, snow);
      break;
    case 'walls':
      for (let j = 0; j < 8; j++) {
        a.box(-1.8 + j * 0.52, 1.04, 0, 0.43, 2.1, 0.39, wood);
        a.cone(-1.8 + j * 0.52, 2.08, 0, 0.294, 0.04, 0.41, 4, 0xeac181, 0.78);
      }
      a.box(0, 1.13, -0.25, 4.12, 0.15, 0.13, oak);
      break;
  }
}

// Four streets behind the permanent works. Keep the middle road and
// transverse lanes open for followers and the departing baggage train.
export function fieldYard(a: Sculpt, b: Battle) {
  if (!b.base.length) return;
  const rear = arena(b.map).rear;
  const snow = country(b.map)?.season === 'winter';
  const stripe = 0x284877;
  const r = campRanks(b.c, true);
  const slots: Project[] = (Object.keys(improvements) as Project[]).filter(
    k => r[k] && !['guard', 'walls', 'ward', 'forge', 'billets', 'wagons'].includes(k),
  );
  const tents = b.base.some(s => s.id === 'billets' && s.life) ? campScale(b.c).tentCount : 0;
  const carts = b.base.some(s => s.id === 'wagons' && s.life) ? 2 + r.wagons : 0;
  const n = Math.min(40, slots.length + tents + carts);
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 10);
    const x = side * (7.8 + Math.floor(i % 10 / 2) * 5.1);
    const z = rear + 11.1 + row * 6;
    const k = slots[i];
    a.local(x, ground(x, z, b.map), z, Math.PI, () => {
      if (k) {
        campProject(a, b, k, Math.min(3, r[k] - 1), stripe, snow);
        if (r[k] > 1) barrel(a, 2.4, -1.4);
        if (r[k] > 2) lamp(a, -2.4, 0, 1.5);
      } else if (i >= n - carts) {
        cart(a, Math.min(r.wagons, 5));
        barrel(a, 2.6, 0, true);
      } else tent(a, i % 3 ? stripe : wood, i === slots.length, snow);
    }, k ? 0.77 : 0.9);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < Math.ceil(n / 10); i++) {
      const z = rear + 11.1 + i * 6;
      lamp(a, side * 4.7, ground(side * 4.7, z, b.map), z);
    }
}
function outside(a: Sculpt, b: Battle, stripe: number) {
  const c = b.c,
    snow = country(b.map)?.season === 'winter';
  for (const [i, [x, z, turn]] of streets.slice(0, campScale(c).tentCount).entries()) {
    a.local(x, 0, z, turn, () => tent(a, i % 3 ? stripe : wood, false, snow), 1);
  }
  for (const x of [-18, 0, 6]) for (let i = 0; i < 3; i++) barrel(a, x + i - 1, -16.4, i === 1);
  for (const s of [-1, 1]) {
    a.local(s * 6, 0, -18.12, -s * 0.6, () => cart(a, 0));
    a.local(s * 7, 0, 23.5, Math.PI, () => tent(a, stripe, false, snow));
  }
  // Review ground just east of the main lane.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      a.box(paradeGround.x + s * 7, 0.58, -6.9 + j * 2.3, 0.15, 1.16, 0.15, wood);
      if (j !== 2 && j !== 3 && j !== 6)
        for (const h of [0.49, 0.95])
          a.box(paradeGround.x + s * 7, h, -5.75 + j * 2.3, 0.12, 0.12, 2.42, oak);
    }
    a.local(paradeGround.x + s * 6.3, 0, 10.36, Math.PI, () => tent(a, stripe, false, snow), 0.84);
    lamp(a, paradeGround.x + s * 6.35, 0, 6.72);
  }
  const projects = Object.keys(improvements) as Project[];
  for (const k of projects)
    for (let i = 0; i < visualRank(c, k); i++) {
      const [x, z] = yard(k, i);
      a.local(
        x,
        0,
        z,
        0,
        () => {
          campProject(a, b, k, i, stripe, snow);
        },
        k === 'forge' ? 0.85 : k === 'billets' ? 0.85 : 1,
      );
    }
}
function gate(a: Sculpt, b: Battle) {
  const r = campRanks(b.c, true);
  for (const side of [-1, 1]) {
    if (!standing(b.c, side < 0 ? 'west' : 'east')) {
      fallen(a, side * 10, 16.8);
      continue;
    }
    const length = 24 + 2 * r.walls;
    for (let j = 0; j < length; j++) {
      const x = side * (2.7 + 0.52 * j),
        h = 0.9 + r.walls * 0.23 + (j % 2) * 0.18,
        z = 17.6 - (j - 24 > 0 ? (j - 24) * 0.26 : 0);
      if (r.walls || j % 5 === 0) {
        a.box(x, h / 2, z, 0.4, h, 0.38, shade(wood, 1 + (j % 3) * 0.13));
        a.cone(x, h, z, 0.294, 0.036, 0.32, 4, 0xe6be81, 0.785);
      }
      if (j % 5 === 0 || r.walls > 1) a.box(x, 0.65, z - 0.19, j % 5 === 0 ? 2.6 : 0.54, 0.18, 0.19, oak);
      if (!r.walls && j % 5 === 0) a.box(x, 0.29, z - 0.19, 2.6, 0.15, 0.14, wood);
      if (r.walls > 1 && j % 3 === 0) a.beam(x, 1.1, z, x, 0.06, z - 0.93, 0.16, wood);
      if (r.walls > 2) a.box(x, 1.32, z - 0.23, 0.54, 0.16, 0.18, oak);
    }
    lamp(a, side * 2.35, 0, 17.75);
  }
  const wallLevel = b.c.baggage?.rank.walls ?? 0;
  if (wallLevel >= 7)
    for (const flank of [-1, 1]) {
      if (!standing(b.c, flank < 0 ? 'west' : 'east')) continue;
      const length = wallLevel >= 15 ? 54 : 17;
      for (let j = 0; j < length; j++) {
        const z = 18 - j;
        a.box(62 * flank, 1, z, 0.76, 2.1, 1.03, oak);
        a.box(62 * flank, 2.1, z, 0.8, 0.25, 0.84, brass);
      }
      for (let x = 22; x <= 62; x++) {
        a.box(x * flank, 0.96, 18, 1.02, 2, 0.6, oak);
        if (wallLevel >= 15) a.box(x * flank, 0.96, -36, 1.02, 2, 0.6, oak);
      }
    }
  if (!b.towers.length) a.local(4.92, 0, 16, Math.PI, () => tent(a, 0xad3a26), 0.76);
  b.towers.forEach((tower, i) => {
    const x = [4.91, -5, 11, -16.6, 17][i];
    if (!tower.life) {
      fallen(a, x, 16);
      return;
    }
    a.local(x, 0, 16, Math.PI, () => platform(a, tower.floors, tower.sentries), 0.89);
    if (r.guard >= 5) a.box(x, 4.89 + ((tower.floors ?? 1) - 1) * 2.65 * 0.89, 16, 4.8, 0.19, 3.71, 0x455472, 0, -0.19);
  });
}

export function campPieces(b: Battle) {
  const a = new Sculpt(),
    c = b.c,
    t = c.baggage!,
    r = campRanks(c, true);
  const stripe = colours[c.livery].coat,
    winter = country(b.map)?.season === 'winter';
  outside(a, b, stripe);
  a.local(0, 0, -8.6, 0, () => tent(a, stripe, true, winter), 1.89);
  a.box(0, 0.017, -4.23, 3.12, 0.03, 4.4, 0xb53430);
  for (const side of [-1, 1]) {
    a.box(side * 1.38, 0.035, -4.11, 0.11, 0.03, 4.17, brass);
    lamp(a, side * 2.96, 0, -4.75);
    for (let i = 0; i < 2; i++) barrel(a, side * (3.6 + i * 0.9), -5.65);
  }
  // Red and blue counters over a paper map on the folding table.
  a.box(0, 0.919, -3.27, 2.85, 0.16, 1.51, wood);
  a.box(0, 1.019, -3.27, 2.23, 0.05, 1.23, linen);
  for (let i = 0; i < 11; i++)
    a.box((i - 5) * 0.179, 1.055, -3.2 + 0.21 * Math.cos(i * 0.5), 0.187, 0.018, 0.095, 0x45859c);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      a.box(
        (i - 1.5) * 0.32 + 0.17 * side,
        1.087,
        -3.29 + side * 0.41,
        0.217,
        0.088,
        0.127,
        side === 1 ? stripe : 0xbe3030,
      );
    a.box(side * 1.14, 0.46, -3.27, 0.15, 0.92, 1.14, oak);
  }
  if (standing(c, 'billets')) {
    for (let i = 0; i < 3; i++) {
      const x = -20 + 5.1 * i;
      a.local(
        x,
        0,
        -9.72,
        0,
        () => (i === 1 && r.billets > 0 ? barracks(a, 0) : tent(a, stripe, false, winter)),
        i === 1 ? 1.18 : 1.04,
      );
    }
    for (let i = 1; i < r.billets; i++) {
      const x = -21.72 + 4.44 * ((i - 1) % 3),
        z = i <= 3 ? -14.27 : -18.63;
      if (i <= 6) a.local(x, 0, z, 0, () => tent(a, stripe, false, winter), 0.89);
      else a.local(i === 7 ? -4.15 : 3.64, 0, -14.28, 0, () => tent(a, stripe, false, winter), 0.78);
    }
    if (r.reserve) a.local(-10, 0, -12.18, 0, () => crates(a, r.reserve * 2));
  } else fallen(a, -15, -9);
  if (standing(c, 'wagons')) {
    a.local(-14.89, 0, 12.64, 0, () => cart(a, r.wagons), 0.86);
    for (let i = 0; i < r.wagons; i++)
      a.local(
        i === 0 ? -19.93 : i === 1 ? -10.39 : -20.01 + 4.63 * (i - 2),
        0,
        i < 2 ? 12.28 : 15.04,
        0.025,
        () => cart(a, r.wagons),
        0.83,
      );
    a.local(r.wagons >= 2 ? -21 : -10.8, 0, r.wagons >= 2 ? 9.6 : 11.46, -0.22, () =>
      crates(a, 4 + r.wagons),
    );
    for (let j = 0; j <= Math.min(4, r.kitchen); j++) barrel(a, -4.54 + j * 0.97, 12.14, true);
    if (r.kitchen) rack(a, -3.76, 8.56, r.kitchen);
  } else fallen(a, -15, 12);
  if (standing(c, 'forge')) {
    a.local(-14.94, 0, 6, Math.PI, () => forge(a));
    for (const [x, z] of forges.slice(0, smiths(b))) {
      a.cone(x, 0, z, 0.41, 0.274, 0.68, 8, wood);
      a.box(x, 0.79, z, 0.51, 0.32, 0.49, dark);
      a.box(x, 0.969, z, 1.09, 0.14, 0.47, 0x514e55);
      a.tag = 1;
      a.box(x, 1.09, z, 0.88, 0.09, 0.106, 0xff7732);
      a.tag = 0;
    }
    a.local(-19.23, 0, 6.13, -0.22, () => crates(a, 3 + r.forge));
    if (r.forge > 0) rack(a, -10.97, 6.24, r.forge);
    if (r.forge >= 3) a.box(-14.75, 3.69, 6, 9.1, 0.19, 4.83, 0x444358, 0, 0.16);
  } else fallen(a, -14, 6);
  if (standing(c, 'ward')) {
    a.local(14.31, 0, -9.71, 0, () => infirmary(a, 0, b.map), 1.55);
    for (let i = 0; i < r.ward; i++) {
      const x = [19.28, 9.97, 21.79][i],
        z = [-9.24, -9.77, -3.84][i];
      a.local(x, 0, z, i === 2 ? -1.31 : 0, () => infirmary(a, 0, b.map), 1.06);
    }
    for (let i = 0; i < (t.isolation ?? 0); i++)
      a.local(13.8 + i * 4.5, 0, -14.9, 0, () => tent(a, 0x54285a), 0.94);
    for (const [x, z] of cots.slice(0, 1 + r.beds)) {
      const off = z;
      a.box(x, 0.6, off, 1.04, 0.19, 2.52, wood);
      for (const end of [-1, 1]) a.box(x, 0.28, off + end, 0.94, 0.63, 0.17, oak);
    }
    if (r.bearers) rack(a, 20.12, -0.55, Math.min(r.bearers, 4));
    lamp(a, 16.13, 0, -3.1);
  } else fallen(a, 14, -8);
  // Paddock and hay, the two replacement teams and the officers' fire.
  for (let i = 0; i <= 6; i++)
    for (const s of [-1, 1]) {
      const u = 15 + (i - 3) * 1.87;
      a.box(u, 0.63, 7 + s * 3.79, 0.17, 1.26, 0.17, wood);
      if (i) for (const h of [0.47, 0.98]) a.box(u - 0.933, h, 7 + s * 3.79, 1.87, 0.12, 0.12, oak);
      if (i < 5) a.box(15 + 5.61 * s, 0.63, 3.21 + i * 1.9, 0.17, 1.26, 0.17, wood);
      if (i < 4) for (const h of [0.47, 0.98]) a.box(15 + 5.61 * s, h, 4.16 + i * 1.9, 0.12, 0.12, 1.9, oak);
    }
  for (let j = 0; j < 4; j++) barrel(a, 18.11 + j * 0.95, 11.52, true);
  a.box(14, 0.36, 10.11, 3, 0.65, 0.74, wood);
  a.box(14, 0.68, 10.11, 2.76, 0.032, 0.6, 0x729ea7);
  for (const [x, z] of hearths) if (x !== -14.84) firepit(a, x, z, x === -4);
  for (let i = 0; i < 4; i++) {
    const f = i * Math.PI * 0.5 + 0.37;
    a.box(2.1 * Math.sin(f), 0.246, 6.6 + 2.1 * Math.cos(f), 2.02, 0.472, 0.53, wood, 0, 0, f);
  }
  campScenes(a, c, stripe);
  gate(a, b);
  return a.geometry();
}
