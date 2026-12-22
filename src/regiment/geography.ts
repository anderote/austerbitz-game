import { Coast } from './coast';
import { district, type District } from './district';
import { settle, type Finish } from './settlements';
import { marches, type MarchRoute } from './march-routes';
import { siteFeature, fieldSites, type Silhouette } from './field-sites';
import type { Sheet } from './ice';
import { isWinter, theatres } from './career';
import { mapOffset, marchLength, grandBook, customOffset } from './road';

// Positions and half-extents are shared by collision, occlusion, scenery
// and the tactical chart. A stand of birches is slow but passable.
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
  coast?: Coast;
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
const countries: Country[] = new Array(marchLength);

// Build this once per town. The two-metre cells let texture generation
// and marching cost agree, without a building search for every footstep.
function streetPlan(form: string, features: Feature[], blocks?: District['blocks'], squares?: [number,number,number,number][]) {
  const city = form === 'City';
  if (!city && form !== 'Town' && form !== 'Fortress' && !squares?.length) return;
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
  for(const [x,z,w,d] of squares??[]) {
    for(let i=Math.max(0,Math.ceil((x-w-left)/2));i<width && i<=(x+w-left)/2;i++)
      for(let j=Math.max(0,Math.ceil((-z-d)/2));j<depth && j<=(-z+d)/2;j++)
        if(!paving[j*width+i])paving[j*width+i]=1;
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
  const coast = local.study?.bays || local.study?.ponds ? new Coast(local.study.bays ?? [], theatres[f.id].right,local.study.ponds) : undefined;
  const sand = local.season === 'desert';
  const bounds = local.study?.masonry ? theatres[f.id] : { right: f.w / 2, front: theatres[f.id].rear - f.h };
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
  if (f.name === 'Krasny') {
    // Two overlapping pools at the defile and a thin crossing on the
    // right. Retain the original fracture targets for saved gun orders.
    lakes.splice(0, lakes.length,
      { x: -1, z: -25, w: 12.1, d: 10.35 },
      { x: -8, z: -39, w: 13, d: 9.9 },
      { x: 5, z: -36, w: 15.3, d: 12.9 },
      { x: 71, z: -25, w: 13, d: 10 },
      { x: 126, z: -63, w: 31, d: 12.5 },
      { x: 155, z: -76, w: 23, d: 11 });
  }
  if (f.name === 'Medyn') lakes.splice(0, lakes.length,
    {x:-57,z:-69,w:13,d:10},{x:61,z:-92,w:12,d:19});
  if (local.study?.ice) {
    lakes.splice(0,lakes.length,...local.study.ice.map(([x,z,w,d])=>({x,z,w,d})));
  }
  // Permanent hulls sit on the ice, where the land-plot check would
  // correctly refuse a house. The masts are clear above small-arms fire.
  for(const [x,z,ratio,dir] of local.study?.ships??[]) {
    features.push({kind:'wall', finish:'frigate',x,z,w:13.8*ratio,d:3.85*ratio,height:4.64*ratio,
      face:dir<0?2:0,variant:Math.round(ratio*100)});
  }
  const clearings = march ? [march.first, march.lookout, march.junction, ...march.alternatives] : [];
  function place(q: Feature, gap = 1.6) {
    const { x, z, w, d } = q;
    if (coast?.shores.some(s => s.touches(x,z,w,d)) || coast?.ponds.some(p=>p.touches(x,z,w,d))) return false;
    if (Math.abs(x) + w > bounds.right - 1 || z - d < bounds.front + 9 || z + d > -9) return false;
    // Surveyed inlets leave room for docks between curves. Check the
    // nearest point on the proposed lot against the shoreline ellipse.
    if (lakes.some((l) => local.study?.ice
      ? (Math.max(0, Math.abs(l.x-x) - w - .6)/l.w)**2 + (Math.max(0, Math.abs(l.z-z) - d - .6)/l.d)**2 < 1
      : Math.abs(l.x - x) < l.w + w + 0.6 && Math.abs(l.z - z) < l.d + d + 0.6))
      return false;
    if (f.name === 'Berlin' && z+d > -39 && q.kind !== 'grove') return false;
    if (f.name === 'Smolensk' && z + d > -49 && Math.abs(x + 1) < w + 21) return false;
    const course = local.study?.riverZ;
    if (stage.width && (course !== undefined ? Math.abs(z-course) < d+stage.width+4 : z + d > -31 && z - d < -14)) return false;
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
        (['Jemappes', 'Borodino', 'Waterloo', 'Somosierra', 'Eylau', 'The Pyramids','Den Helder','Nijmegen'].includes(f.name) || local.study?.places?.some(p=>p[3]==='fort') || local.study?.masonry?.some(p=>p[2]==='bastion')) &&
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
          if (!local.study?.places?.some(p=>p[3]==='pyramid')) put('pyramid', x, bank, 11, 11, 15.6);
          break;
      }
    }
  // Keep at least one defendable work and a stretch of its outer curtain
  // when a road, pond or hamlet displaced the schematic fort symbol.
  if (form === 'Fortress' && !local.study?.masonry?.some(p=>p[2]==='bastion')) {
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
    paving: streetPlan(march || f.name === 'Capua' ? 'Town' : form, features, local.blocks,local.study?.paving),
    lakes: lakes.length ? lakes : undefined,
    district: local,
    coast,
    season: local.season,
    relief,
    features,
    heights,
    surface: local.surface,
    track: local.track,
    sky: local.sky,
  });
  // Feature damage belongs to a particular battle. Only immutable geometry
  // and surface lookup tables are shared between the two itineraries.
  if (f.chapter === 'russia') countries[f.index] = countries[countries.length - 1];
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
