import { district, type District } from './district';
import { settle, type Finish } from './settlements';
import { marches, type MarchRoute } from './march-routes';
import { siteFeature, fieldSites, type Silhouette } from './field-sites';
import type { Sheet } from './ice';
import { isWinter, theatres } from './career';
import { mapOffset, grandBook, customOffset } from './road';

// Positions and half-extents are shared by collision, occlusion, scenery
// and the tactical chart. A stand of birches is slow but passable.
type Location = [number, number];
export type Feature = {
  design?: Silhouette;
  finish?: Finish;
  face?: number;
  variant?: number;
  x: number;
  z: number;
  w: number;
  d: number;
  kind: 'house' | 'quarry' | 'ruin' | 'grove' | 'fort' | 'wall' | 'pyramid' | 'mill';
  height: number;
};
export type Country = {
  march?: MarchRoute;
  district?: District;
  lakes?: Sheet[];
  paving?: (x: number, z: number) => number;
  name: string;
  surface: number[];
  track: number[];
  sky: number[];
  season: 'summer' | 'harvest' | 'ash' | 'autumn' | 'winter' | 'desert';
  heights?: { x: number; z: number; name: string; rise?: number }[];
  relief: number;
  features: Feature[];
};
// The approaches freeze over. The channel itself stays open under the bridges.
const berezinaIce: Sheet[] = [
  { x: -35, z: -35, w: 8.1, d: 5.25 },
  { x: 33, z: -34, w: 8.7, d: 5.7 },
];
function places(kind: Feature['kind'], ...centres: Location[]): Feature[] {
  const [w, d, height] =
    kind === 'grove'
      ? [7.2, 5.7, 0]
      : kind === 'quarry'
        ? [6.1, 3.8, 3.5]
        : kind === 'ruin'
          ? [4.1, 3.4, 3.1]
          : [4.25, 3.5, 5.3];
  return centres.map(([x, z]) => ({ kind, x, z, w, d, height }));
}
const farm = (...p: Location[]) => places('house', ...p);
const stone = (...p: Location[]) => places('quarry', ...p);
const wood = (...p: Location[]) => places('grove', ...p);
const shell = (...p: Location[]) => places('ruin', ...p);
const countries: Country[] = [
  {
    name: 'Dnieper meadows',
    surface: [149, 167, 91],
    track: [171, 139, 91],
    sky: [0.79, 0.84, 0.85],
    season: 'summer',
    relief: 0.74,
    features: [
      ...wood([-45, -10], [41, -48], [-87, -38], [98, -50]),
      ...farm([-16, -47], [-7, -51], [47, -32], [-113, -57], [70, -49]),
    ],
  },
  {
    name: 'Mill country',
    surface: [187, 175, 97],
    track: [153, 110, 68],
    sky: [0.88, 0.82, 0.68],
    season: 'harvest',
    relief: 0.58,
    features: [
      ...farm([-9, -32], [0, -35], [-39, -49], [46, -22], [89, -41]),
      ...wood([16, -46], [-47, -26], [68, -26], [-89, -50]),
    ],
  },
  {
    name: 'Orchard road',
    surface: [136, 155, 78],
    track: [163, 127, 91],
    sky: [0.78, 0.86, 0.89],
    season: 'summer',
    relief: 1.05,
    features: [
      ...wood([-4, -27], [10, -27], [24, -27], [-49, -32], [-79, -34], [-62, -33], [81, -19], [95, -19]),
      ...farm([-22, -37], [42, -27], [51, -28], [-96, -53]),
    ],
  },
  {
    name: 'Redoubt heights',
    surface: [183, 162, 84],
    track: [146, 111, 67],
    sky: [0.88, 0.8, 0.65],
    season: 'harvest',
    relief: 1.3,
    features: [
      ...wood([-43, -32], [38, -19], [87, -52], [-90, -43]),
      ...shell([-14, -48], [-5, -50], [51, -56], [-119, -36]),
      ...farm([101, -38], [110, -40]),
    ],
  },
  {
    name: 'Pine valley',
    surface: [133, 141, 90],
    track: [145, 116, 79],
    sky: [0.72, 0.77, 0.71],
    season: 'autumn',
    relief: 1.19,
    features: [
      ...wood([-45, -33], [-31, -38], [-18, -37], [28, -52], [41, -52], [-65, -49], [92, -36], [115, -35]),
      ...stone([-57, -39], [9, -48], [75, -44]),
    ],
  },
  {
    name: 'Burning suburbs',
    surface: [146, 126, 102],
    track: [157, 137, 119],
    sky: [0.89, 0.58, 0.39],
    season: 'ash',
    relief: 0.25,
    features: [
      ...farm([-38, -44], [-28, -45], [25, -48], [35, -47], [44, -49], [-79, -37], [96, -24], [110, -47]),
      ...shell(
        [-43, -23],
        [-33, -23],
        [-13, -28],
        [11, -26],
        [22, -26],
        [42, -29],
        [-10, -49],
        [11, -48],
        [-98, -23],
        [60, -33],
        [73, -34],
      ),
    ],
  },
  {
    name: 'Slate quarries',
    surface: [154, 141, 119],
    track: [139, 111, 89],
    sky: [0.8, 0.76, 0.72],
    season: 'autumn',
    relief: 1.27,
    features: [
      ...stone([-41, -26], [-27, -29], [7, -36], [36, -19], [46, -38], [-76, -35], [87, -44], [100, -41]),
      ...shell([28, -47], [-49, -51]),
      ...wood([-99, -20], [69, -27]),
    ],
  },
  {
    name: 'Frosted stubble',
    lakes: [
      { x: -7, z: -30, w: 9.8, d: 11.2 },
      { x: 0, z: -33, w: 7.4, d: 8.4 },
    ],
    surface: [223, 214, 188],
    track: [144, 117, 89],
    sky: [0.86, 0.83, 0.76],
    season: 'winter',
    relief: 0.72,
    features: [
      ...farm([-32, -34], [-23, -35], [24, -46], [34, -45], [-79, -26], [81, -19]),
      ...wood([54, -36], [-52, -16], [99, -48]),
    ],
  },
  {
    name: 'Birch glades',
    lakes: [
      { x: -66, z: -28, w: 10.2, d: 12.4 },
      { x: 103, z: -55, w: 15, d: 8 },
    ],
    surface: [189, 202, 195],
    track: [130, 118, 96],
    sky: [0.78, 0.83, 0.87],
    season: 'winter',
    relief: 0.98,
    features: [
      ...wood(
        [-46, -10],
        [-45, -23],
        [-32, -30],
        [-18, -31],
        [7, -40],
        [21, -40],
        [48, -32],
        [48, -45],
        [66, -31],
        [79, -31],
        [110, -19],
        [-84, -40],
        [-99, -38],
      ),
      ...shell([6, -55], [-112, -23]),
    ],
  },
  {
    name: 'Frozen ridgeline',
    lakes: [
      { x: -1, z: -25, w: 12.1, d: 10.35 },
      { x: -8, z: -39, w: 13, d: 9.9 },
      { x: 5, z: -36, w: 15.3, d: 12.9 },
      { x: 71, z: -25, w: 13, d: 10 },
    ],
    surface: [214, 219, 225],
    track: [147, 128, 108],
    sky: [0.82, 0.83, 0.88],
    season: 'winter',
    relief: 1.44,
    features: [
      ...stone([-42, -49], [-30, -53], [28, -49], [-93, -35], [68, -44]),
      ...wood([-30, -28], [34, -17], [48, -20], [102, -32]),
      ...shell([36, -31]),
    ],
  },
  {
    name: 'Stone crossings',
    surface: [192, 207, 220],
    track: [137, 122, 105],
    sky: [0.74, 0.8, 0.88],
    season: 'winter',
    relief: 0.89,
    features: [
      ...farm([-43, -45], [11, -47], [20, -49], [93, -45]),
      ...wood([-70, -39], [113, -39], [-109, -34]),
      ...stone([44, -36], [-17, -38]),
    ],
  },
  {
    name: 'The ice road',
    lakes: berezinaIce,
    surface: [179, 204, 228],
    track: [132, 133, 146],
    sky: [0.74, 0.78, 0.89],
    season: 'winter',
    relief: 0.66,
    features: [
      ...wood([45, -7], [-48, -10], [-35, -50], [24, -42], [94, -39], [-106, -51]),
      ...shell([-20, -43], [50, -38], [-79, -43], [111, -53]),
    ],
  },
];

// Build this once per town. The two-metre cells let texture generation
// and marching cost agree, without a building search for every footstep.
function streetPlan(form: string, features: Feature[], blocks?: District['blocks']) {
  const city = form === 'City';
  if (!city && form !== 'Town' && form !== 'Fortress') return;
  const buildings = features.filter((f) => f.kind === 'house' || f.kind === 'ruin' || f.kind === 'fort');
  if (!buildings.some((f) => f.kind === 'house')) return;
  const curb = city ? 12 : 5;
  const left = Math.floor(Math.min(...buildings.map((f) => f.x - f.w)) - curb - 4);
  const width = Math.ceil((Math.max(...buildings.map((f) => f.x + f.w)) + curb + 4 - left) / 2);
  const depth = Math.ceil((Math.max(...buildings.map((f) => -f.z + f.d)) + curb + 4) / 2);
  const paving = new Uint8Array(width * depth);
  for (const f of buildings) {
    const rangeX = f.w + curb,
      rangeZ = f.d + curb;
    for (let i = Math.floor((f.x - left - rangeX) / 2); i <= (f.x - left + rangeX) / 2; i++) {
      for (let j = Math.max(0, Math.floor((-f.z - rangeZ) / 2)); j <= (-f.z + rangeZ) / 2; j++) {
        const dx = Math.abs(left + i * 2 + 1 - f.x) - f.w;
        const dz = Math.abs(j * 2 + 1 + f.z) - f.d;
        const at = j * width + i;
        if (dx <= 2.5 && dz <= 2.5) paving[at] = 2;
        else if (dx + dz < curb * 1.6 && !paving[at]) paving[at] = 1;
      }
    }
  }
  const townEdge = blocks?.streets[blocks.streets.length - 1] ?? 0;
  return (x: number, z: number) => {
    if (blocks && z < blocks.near && z > blocks.far && x >= blocks.streets[0] - 7 && x <= townEdge + 7) {
      const tile = paving[Math.floor(-z / 2) * width + Math.floor((x - left) / 2)];
      if (tile || city || Math.abs(z - blocks.square) < 14) return tile === 2 ? 2 : 1;
    }
    const i = Math.floor((x - left) / 2),
      j = Math.floor(-z / 2);
    return i >= 0 && j >= 0 && i < width && j < depth ? paving[j * width + i] : 0;
  };
}

// Expand the atlas plan into real sight blockers and passable woodland.
// Keep the near bank, home line and arrival line free of scenery traps.
for (const stage of grandBook) {
  const f = stage.field!,
    form = f.type;
  const march = marches[f.name];
  const local = district(stage, theatres[f.id], isWinter(f), march);
  const sand = local.season === 'desert';
  const bounds = { right: f.w / 2, front: theatres[f.id].rear - f.h };
  const features: Feature[] = [];
  const heights: NonNullable<Country['heights']> = [];
  const relief =
    form === 'Plain'
      ? 0.22
      : form === 'Pass'
        ? 1.66
        : form === 'Ridge'
          ? 1.4
          : form === 'Plateau'
            ? 1.16
            : form === 'Marsh'
              ? 0.18
              : sand
                ? 0.44
                : 0.62 + (f.id % 5) * 0.1;
  const lakes: Sheet[] = [];
  // Match the ice marks on the campaign chart. The foreground occupies
  // more room here to keep a crossing within reach of the French line.
  for (let r = 0; r < 5; r++)
    for (let j = 0; j < 7; j++) {
      if (f.layout[r][j] !== 'i') continue;
      if (f.name === 'Berezina') {
        lakes.push(berezinaIce[lakes.length]);
        continue;
      }
      const w = f.w / 7,
        d = (-bounds.front - 42) / 4;
      const across = f.layout[r][j + 1] === 'i' || f.layout[r][j - 1] === 'i';
      const along = f.layout[r - 1]?.[j] === 'i' || f.layout[r + 1]?.[j] === 'i';
      const x = (j - 3) * w * 0.934,
        z = -28 - Math.pow((4 - r) / 4, 1.6) * (-bounds.front - 51);
      lakes.push({
        x,
        z,
        w: w * (across ? 0.568 : 0.362),
        d: Math.min(-z - 18.5, d * (along ? 0.792 : 0.428)),
      });
    }
  if (f.name === 'Austerlitz') {
    // Keep Telnitz and its approach on dry ground. The ponds lie south
    // and east of the Goldbach villages, across the line of retreat.
    lakes.splice(
      0,
      lakes.length,
      { x: 139, z: -32, w: 38, d: 12 },
      { x: 207, z: -46, w: 36, d: 22 },
      { x: 248, z: -65, w: 17, d: 13 },
    );
  }
  const clearings = march ? [march.first, march.lookout, march.junction, ...march.alternatives] : [];
  function place(q: Feature, gap = 1.6) {
    const { x, z, w, d } = q;
    if (Math.abs(x) + w > bounds.right - 1 || z - d < bounds.front + 9 || z + d > -9) return false;
    if (lakes.some((l) => Math.abs(l.x - x) < l.w + w + 0.6 && Math.abs(l.z - z) < l.d + d + 0.6))
      return false;
    if (stage.width && z + d > -31 && z - d < -14) return false;
    if (Math.abs(x - stage.dispatch[0]) < w + 6 && Math.abs(z - stage.dispatch[1]) < d + 6) return false;
    if (z + d > -18 && Math.abs(x) < 68 && q.kind !== 'grove') return false;
    if (features.some((o) => Math.abs(o.x - x) < o.w + w + gap && Math.abs(o.z - z) < o.d + d + gap))
      return false;
    if (clearings.some((p) => Math.abs(p.x - x) < w + 11 && Math.abs(p.z - z) < d + 11)) return false;
    features.push(q);
    return true;
  }
  if (march) {
    for (const [x, z, w] of march.walls) place({ kind: 'wall', x, z, w, d: 1.25, height: 2.95 });
    for (const [x, z, w, d] of march.woods) place({ kind: 'grove', x, z, w, d, height: 0 });
  }
  const plots = settle(stage, local, place);
  function put(kind: Feature['kind'], x: number, z: number, w: number, d: number, height: number) {
    const q: Feature = { kind, x, z, w, d, height };
    if (kind !== 'grove' && kind !== 'mill' && !march && plots.street(q)) return;
    place(q);
  }
  const sites = fieldSites(stage);
  if (march) {
    const { first, alternatives, lookout } = march;
    sites.push(siteFeature('chapel', lookout.x + 14, lookout.z - 5));
    for (const [i, p] of [first, ...alternatives].entries()) {
      const side = Math.sign(p.x);
      const site = (design: Silhouette, offset: number, dz: number) =>
        sites.push(siteFeature(design, p.x + side * offset, p.z + dz));
      if (i === 0) {
        site('manor', 18, -10);
        site('house', 18, 3);
        site('barn', 18, 15);
        site('house', 30, 6);
        site('brick', 11, 14);
      } else if (i === 1) {
        site('chapel', 18, -11);
        site('house', 19, 1);
        site('barn', 25, 12);
        site('brick', 11, 13);
      } else {
        site('house', 19, 2);
        site('barn', 31, 2);
        site('brick', 16, -10);
      }
    }
  }
  for (const site of sites) {
    if (local.urban && !local.study && !site.design) continue;
    if (plots.street(site)) {
      plots.nearby(site.x, site.z, (x, z) => {
        const other = { ...site, x, z };
        return !plots.street(other) && place(other, 0.5);
      });
    } else place(site, 0.5);
  }
  if (!f.id) put('mill', -16, -38, 3.4, 3.2, 10);
  for (let r = 0; r < 5; r++)
    for (let j = 0; j < 7; j++) {
      const mark = f.layout[r][j],
        n = (f.w * 13 + f.h * 7 + r * 21 + j * 113 + f.id * 253) % 79;
      const x = ((j - 3) * f.w) / 7 + ((n % 9) - 4),
        z = bounds.front + 25 + (r / 4) * (-bounds.front - 42) + (n % 5) - 2;
      const bank = stage.width ? Math.min(-39, z) : Math.min(-25, z);
      // On surveyed fields the named relief and occupied places replace
      // the schematic grid. Keep the atlas ice, ramparts and major rocks.
      if (local.study && !['A', 'X', '-', 'p', 'u'].includes(mark)) continue;
      if (
        ['Jemappes', 'Borodino', 'Waterloo', 'Somosierra', 'Eylau', 'The Pyramids'].includes(f.name) &&
        mark === 'A'
      )
        continue;
      switch (mark) {
        case '^':
          if (z < -57)
            heights.push({
              x,
              z,
              name:
                (j < 3 ? 'West' : j > 3 ? 'East' : 'Upper') +
                ' slope ' +
                String.fromCharCode(65 + j) +
                (r + 1),
            });
          break;
        case 'T':
        case 'g': {
          const count = mark === 'g' ? 1 : form === 'Forest' || f.w > 440 ? 3 : 2;
          for (let k = 0; k < count; k++)
            put(
              'grove',
              x + (k - (count - 1) / 2) * 16,
              bank + (k % 2 ? 5 : -2),
              mark === 'T' ? 7.7 : 6,
              6,
              0,
            );
          break;
        }
        case 'H':
        case '#':
          if (local.urban) break;
          if (mark === '#' || form === 'Village') plots.hamlet(x, bank);
          else if (form === 'Farms' || form === 'Plain') plots.farm(x, bank, n % 2 ? 1 : -1);
          else {
            plots.building(x - 5, bank, 'cottage', 4.35, 3.6, 5.6);
            plots.building(x + 6, bank - 3, 'shed', 4.3, 3, 5.25, n % 2);
          }
          break;
        case 'u':
          put('ruin', x, bank, 4.8, 3.8, 3.6);
          break;
        case 'X':
          put('quarry', x, bank, Math.min(15, f.w / 17), 9, 5.4);
          break;
        case '-':
          put('wall', x, bank, Math.min(12, f.w / 18), 1.25, 2.95);
          break;
        case 'A':
          put('fort', x, bank, 7.6, 5.3, 7.7);
          break;
        case 'p':
          put('pyramid', x, bank, 11, 11, 15.6);
          break;
      }
    }
  // Keep at least one defendable work and a stretch of its outer curtain
  // when a road, pond or hamlet displaced the schematic fort symbol.
  if (form === 'Fortress') {
    for (const kind of ['fort', 'wall'] as const) {
      for (let z = -50; z > bounds.front + 19 && !features.some((q) => q.kind === kind); z -= 18) {
        for (const x of [-39, 39, -66, 66, 0]) {
          if (features.some((q) => q.kind === kind)) break;
          if (kind === 'fort') put(kind, x, z, 7.6, 5.3, 7.7);
          else put(kind, x, z, 8, 1.25, 2.95);
        }
      }
    }
  }
  countries.push({
    name: f.name + ' · ' + form,
    march,
    paving: streetPlan(march || f.name === 'Capua' ? 'Town' : form, features, local.blocks),
    lakes: lakes.length ? lakes : undefined,
    district: local,
    season: local.season,
    relief,
    features,
    heights,
    surface: local.surface,
    track: local.track,
    sky: local.sky,
  });
}
// Short lists per depth band keep collision checks local on big city maps.
function bands(features: Feature[]) {
  const grid: Feature[][] = [];
  for (const f of features)
    for (let i = Math.max(0, Math.floor((-f.z - f.d - 3) / 12)); i <= Math.floor((-f.z + f.d + 3) / 12); i++)
      (grid[i] ??= []).push(f);
  return grid;
}
export const country = (map: number) => countries[map - mapOffset];
const solid = countries.map((c) => c.features.filter((f) => f.kind !== 'grove'));
const trees = countries.map((c) => c.features.filter((f) => f.kind === 'grove'));
const empty: Feature[] = [];
const woodsByBand = trees.map(bands),
  stoneByBand = solid.map(bands);
export function setCountry(map: number, data: Country) {
  const i = map - mapOffset;
  countries[i] = data;
  data.paving = streetPlan('Town', data.features);
  solid[i] = data.features.filter((f) => f.kind !== 'grove');
  trees[i] = data.features.filter((f) => f.kind === 'grove');
  woodsByBand[i] = bands(trees[i]);
  stoneByBand[i] = bands(solid[i]);
}
export const landmarks = (map: number) => solid[map - mapOffset] ?? empty;
export function wooded(x: number, z: number, map: number) {
  if (map < mapOffset || (z > 0 && (map < customOffset || z > 20))) return false;
  for (const f of woodsByBand[map - mapOffset][Math.max(0, Math.floor(-z / 12))] ?? empty)
    if (Math.abs(x - f.x) < f.w && Math.abs(z - f.z) < f.d) return true;
  return false;
}
export function obstruction(x: number, z: number, map: number, margin = 0.25, ruins?: ReadonlySet<Feature>) {
  if (map < mapOffset || (z > 0 && (map < customOffset || z > 20))) return;
  for (const f of stoneByBand[map - mapOffset][Math.max(0, Math.floor(-z / 12))] ?? empty)
    if (Math.abs(x - f.x) < f.w + margin && Math.abs(z - f.z) < f.d + margin && !ruins?.has(f)) return f;
}
