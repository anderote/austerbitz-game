import { bodyFor, pitched, type MainBody } from './army-strength';
import { fieldParty } from './field-party';
import { endlessPlan } from './endless-waves';
import { expeditionForce } from './russian-columns';
import { along, Surface } from './district';
import { pressure, studyOf } from './battlefields';
import { fieldSupport } from './field-support';
import { orderBook, docket } from './orders-book';
import { marches } from './march-routes';
import { landscapeSampler, farmland, freezeLakes } from './landforms';
import { itinerary } from './itinerary';
import { lakeDepth, lakeLevel } from './ice';
import { opposition, guardSection, hollowGuardShare } from './opposition';
import { theatres } from './career';
import { country, wooded } from './geography';
import {
  mapOffset,
  allStages,
  roadBook,
  grandOffset,
  customOffset,
  campaignLength,
  phase,
  stageDay,
  stageOf,
  inTrial,
  type Column,
} from './road';
import type { Campaign } from './regiment';
export type Point = { x: number; z: number };
export type Formation = Point & {
  angle: number;
  files: number;
  station?: boolean;
  spread?: number;
  run?: boolean;
};
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const sq = (n: number) => n * n;
export const dist2 = (a: Point, b: Point) => sq(a.x - b.x) + sq(a.z - b.z);
export function randomStream(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const maps = [
  {
    name: 'Saint Valère',
    region: 'The eastern road',
    landmark: 'chapel',
    text: 'The church bells brought the living here. Now they are bringing the dead.',
  },
  {
    name: 'The White Mill',
    region: 'The frozen meadows',
    landmark: 'mill',
    text: 'A line of hungry families trails the regiment. Hold the last granary until the carts are loaded.',
  },
  {
    name: 'Pont des Cendres',
    region: 'The western crossing',
    landmark: 'bridge',
    text: 'There is only one crossing left. Buy the wagons time to get across the river.',
  },
  ...allStages.map(({ name, region, text, landscape }) => ({
    name,
    region,
    text,
    landmark: ['chapel', 'mill', 'bridge'][landscape],
  })),
];
export const landscape = (map: number) => (map < mapOffset ? map : allStages[map - mapOffset].landscape);
export const fieldIndex = (c: Campaign, day = stageDay(c)) =>
  c.route
    ? c.route.grand && !c.route.custom
      ? grandOffset + itinerary(c).dispatchAt(day).mapId
      : (c.route.custom ? customOffset : mapOffset) + ((day - 1) % campaignLength(c))
    : mapIndex(day);
export const mapIndex = (night: number) => (night > 7 ? (night - 8) % 3 : night > 4 ? 2 : night > 2 ? 1 : 0);
export function road(z: number, map: number) {
  const plots = parcels[map - mapOffset];
  if (plots) {
    const plan = country(map)?.district;
    const track = plan ? along(plan.main,z) : plots.track(z);
    if (!river(map) || (plan && !country(map)?.march)) return track;
    const mid = crossings[map][1];
    const u = clamp((Math.abs(z - brook(mid, map)) - 5) / 25, 0, 1);
    return mid + (track - mid) * u * u * (3 - 2 * u);
  }
  const base =
    (map === 2 ? clamp((19 - z) / 9, 0, 1) : 1) *
    (Math.sin(z * 0.115 + map * 1.7) * 3 + Math.sin(z * 0.22) * 0.9);
  const mid = crossings[map][1];
  const blend = clamp((13 - Math.abs(z - brook(mid, map))) / 8, 0, 1);
  return base + (mid - base) * blend * blend * (3 - 2 * blend);
}
// Simulation, picking, ground textures and the tactical map use the same river,
// roads and high ground. Distances are game-world units.
export const bounds = { left: -64, right: 64, front: -54, rear: 13.5 };
// Older saves use a 42 m home strip. Keep the camp and retreat exits in place
// while opening the full flanks and depth of the surveyed field.
const russianGround = roadBook.map((stage) => {
  const bounds = theatres[stage.field!.id];
  const half = Math.max(153, bounds.right);
  return { ...bounds, left: -half, right: half, rear: 42 };
});
export const arena = (map: number) =>
  map >= grandOffset ? theatres[map - grandOffset] : map >= mapOffset ? russianGround[map - mapOffset] : bounds;
const fieldChart = ({ right, front, rear }: (typeof theatres)[number]) => {
  const scale = Math.min(399 / (right * 2 + 8), 395 / (rear - front + 48));
  return { cx: 210, cz: 210 - ((rear + front - 10) / 2) * scale, scale };
};
const charts = theatres.map(fieldChart);
export function setField(map: number, hills: (typeof signalHills)[number]) {
  const stage = allStages[map - mapOffset],
    f = stage.design!;
  theatres[map - grandOffset] = { left: -f.w / 2, right: f.w / 2, front: 52 - f.h, rear: 52 };
  charts[map - grandOffset] = fieldChart(arena(map));
  maps[map] = {
    name: f.name,
    region: stage.region,
    text: stage.text,
    landmark: stage.width ? 'bridge' : 'mill',
  };
  signalHills[map] = hills;
  existingForts[map] = stage.forts;
  crossings[map] = stage.bridges;
  bankWidth[map] = stage.width;
  decks[map] = stage.width
    ? [-260, -204, -154, -110, -66, ...stage.bridges, 66, 110, 154, 204, 260].filter(
        (x) => Math.abs(x) < f.w / 2 - 7,
      )
    : [];
}
export const extent = (map: number) =>
  map >= mapOffset ? Math.ceil(Math.max(arena(map).right + 62, 78 - arena(map).front)) : 126;
const russianCharts = russianGround.map(fieldChart);
export const chartFor = (map: number) =>
  map >= grandOffset ? charts[map - grandOffset] : map >= mapOffset ? russianCharts[map - mapOffset] : atlas;
export const atlas = { cx: 210, cz: 271, scale: 2.94 };
export const signalHills = [
  [
    { x: -18, z: -8, name: 'Bell Hill' },
    { x: 23, z: -10, name: 'Orchard Rise' },
    { x: -39, z: -42, name: 'La Bergerie' },
    { x: 8, z: -40, name: 'The Long Ridge' },
    { x: 49, z: -5, name: 'East Bluff' },
  ],
  [
    { x: -27, z: -11, name: 'The Granary' },
    { x: 13, z: -7, name: 'Windmill Hill' },
    { x: -46, z: -4, name: 'The Heights' },
    { x: -12, z: -42, name: 'The Plough' },
    { x: 36, z: -37, name: 'Linden Hill' },
  ],
  [
    { x: -16, z: -9, name: 'West Battery' },
    { x: 21, z: -6, name: 'East Battery' },
    { x: -43, z: -38, name: 'Chapel Ridge' },
    { x: 15, z: -44, name: 'The Crown' },
    { x: 47, z: -6, name: 'Grand Meadow' },
  ],
  ...allStages.map(({ hills }, i) =>
    [
      ...hills.map(([x, z, name]) => ({ x, z, name })),
      ...(i + mapOffset < grandOffset
        ? [
            { x: -Math.min(arena(mapOffset + i).right - 9, 79 + (i % 4) * 5), z: -7, name: 'West rise' },
            { x: Math.min(arena(mapOffset + i).right - 9, 83 + (i % 3) * 7), z: -8, name: 'East rise' },
            { x: -34 + (i % 4) * 16, z: -72, name: 'Upper ridge' },
          ]
        : []),
      ...(country(i + mapOffset)?.heights ?? []),
    ].filter((hill, index) => {
      // The first two are deployment landmarks used by old fort saves.
      const local = country(i + mapOffset);
      if(index >= 2 && local?.coast && local.coast.distance(hill.x,hill.z)<7) return false;
      const ice = local?.lakes;
      return (
        index < 2 ||
        !ice ||
        !ice.some((l) => ((l.x - hill.x) / (l.w + 7)) ** 2 + ((l.z - hill.z) / (l.d + 7)) ** 2 < 1)
      );
    }),
  ),
];
export const existingForts = [[1], [0], [0, 1], ...allStages.map((s) => s.forts)];
export const heightsRadius = 6.4;
export function heights(p: Point, map: number) {
  return signalHills[map].find((h) => dist2(p, h) <= sq(heightsRadius));
}
export function brook(x: number, map: number) {
  const plan = country(map)?.district;
  if (plan && allStages[map - mapOffset]?.name !== 'Smolensk') {
    if (plan.study?.wings) return (plan.study.riverZ ?? -22.6) + Math.sin(x*.051 + map)*1.2 + Math.sin(x*.024)*1.28;
    return -22.6 + 2.57*Math.sin(x*(.039+(map%4)*.012)+map) + .96*Math.sin(x*.104-map*.73);
  }
  return -22.6 + 2.65 * Math.sin(0.118 * x + 2.3 * map) + 1.28 * Math.sin(0.212 * x - 0.35 * map);
}
export const crossings = [[-29, -1, 24], [-23, 3, 31], [-30, -3, 20], ...allStages.map((s) => s.bridges)];
export const bankWidth = [2.1, 1.85, 2.48, ...allStages.map((s) => s.width)];
// Give the longer crossings a continuous obstacle right up to the far
// bank. The old deployment, skirmish and workshop channels stay in place.
export const channelFront = bankWidth.map((w,map) => {
  const z=studyOf(allStages[map-mapOffset]?.field)?.riverZ;
  return z == null ? -32 : Math.floor(z-w-5);
});
// Narrow the expensive river checks to the actual cross section.
// This matters when the channel lies behind an entire defending army.
export const channelRear = bankWidth.map((w,map) => {
  const z=studyOf(allStages[map-mapOffset]?.field)?.riverZ;
  return z == null ? -14 : Math.min(-14,Math.ceil(z+w+5));
});
export const river = (map: number) => bankWidth[map] > 0;
export const decks = crossings.map((spans, map) => {
  if (!river(map)) return [];
  if (map < mapOffset) return spans;
  const field = allStages[map-mapOffset].field;
  // A handful of important crossings should not be bypassed by a row
  // of identical bridges. The auxiliary entries are ferries or fords.
  const layout=studyOf(field);
  if (layout?.wings) return [...new Set([...spans, ...(layout.boats ?? [])])].sort((a, b) => a - b);
  if (field && field.name !== 'Berezina') {
    const reach = Math.floor(arena(map).right*.7);
    const flanks = field.type === 'Marsh' || reach < 68 ? [] :
      field.type === 'Crossing' ? [reach,-reach] : [reach*(map%2?-1:1)];
    return [...spans,...flanks].sort((a,b)=>a-b);
  }
  return [-260,-204,-154,-110,-66,...spans,66,110,154,204,260].filter(x=>Math.abs(x)<arena(map).right-7);
});
export function crossing(x: number, map: number) {
  const stops = decks[map]?.length ? decks[map] : crossings[map];
  for (let i=1;i<stops.length;i++) if (2*x < stops[i-1]+stops[i]) return stops[i-1];
  return stops[stops.length-1];
}
export function bridgeKind(map:number,x:number) {
  const name = allStages[map-mapOffset]?.field?.name;
  if (name && studyOf({name})?.ford?.includes(x)) return 'ford';
  if (name && studyOf({name})?.boats?.includes(x)) return 'pontoon';
  if (name==='Capua' && x===0) return 'roman';
  if (name==='Lodi' && x!==0) return 'ford';
  if (name==='Vyazma' && x!==0 || name==='Maloyaroslavets' && x===66 ||
      name==='Orsha' && x===4 || name==='Berezina' && x===-1) return 'ford';
  if (name==='Berezina' || name==='Lodi' || name==='Arcole') return 'timber';
  return landscape(map)===2 && Math.abs(x)<5 ? 'stone' : 'timber';
}
export const bridgeWidth = (mid: number) => (Math.abs(mid) < 5 ? 6 : Math.abs(mid) > 50 ? 7.6 : 4.5);
export function onBridge(x: number, map: number) {
  if (!river(map)) return false;
  const mid = crossing(x, map);
  return Math.abs(x - mid) < bridgeWidth(mid) * 0.5;
}
// The bridge decks are the only breaks in the channel. Leave room
// for a body's centre to pass between the kerbs, including on the bends.
export const coasts = allStages.map((_, i) => country(i + mapOffset)?.coast);
export function water(x: number, z: number, map: number, margin = 0) {
  const coast = coasts[map - mapOffset];
  if (coast && coast.distance(x,z) <= margin) return true;
  if (z < channelFront[map] || z > channelRear[map] || !river(map)) return false;
  const mid = crossing(x, map);
  if (Math.abs(x - mid) < bridgeWidth(mid) * 0.5 - 0.18 - margin) return false;
  return Math.abs(z - brook(x, map)) < bankWidth[map] + 0.1 + margin;
}
export function fordDepth(x: number, z: number, map: number) {
  if (z > channelRear[map] || z < channelFront[map] || !river(map)) return 0;
  const v = Math.abs(z - brook(x, map));
  if (v > bankWidth[map] + 1.2 || onBridge(x, map)) return 0;
  return clamp((bankWidth[map] + 1.2 - v) / 1.35, 0, 1);
}
export function fork(z: number, map: number, side: number) {
  const x = crossings[map][side === -1 ? 0 : 2];
  const route = country(map)?.march;
  if (route) {
    const path = route.tracks[side === -1 ? 0 : 1];
    if (z <= path[0][1]) {
      for (let i = 1; i < path.length; i++) {
        const [bx, bz] = path[i],
          [ax, az] = path[i - 1];
        if (z >= bz) return ax + ((bx - ax) * (z - az)) / (bz - az);
      }
      return path[path.length - 1][0];
    }
    if (!river(map)) {
      const t = clamp((9 - z) / (9 - path[0][1]), 0, 1);
      return (1 - t) * (road(z, map) + 2 * side) + t * path[0][0];
    }
  }
  const plan = country(map)?.district;
  if (plan) {
    const path = plan.forks[side===-1 ? 0 : 1];
    if (river(map) && !(plan.study?.branches && plan.study.riverZ !== undefined && path[0][1]>0)) {
      const bank = brook(x,map);
      const run = Math.max(5,bankWidth[map]+1);
      if (z < bank-run) return along(path,z);
      const mix = clamp((z-bank-run)/27,0,1);
      return x+(road(z,map)+2*side-x)*mix;
    }
    const mix = clamp((z+9)/18,0,1);
    return (1-mix)*along(path,z) + mix*(road(z,map)+side*2);
  }
  if (map >= mapOffset && map < customOffset && !river(map)) {
    const away = clamp((7 - z) / 65, 0, 1);
    return (
      road(z, map) + side * (2 + away * (18 + (map % 8) * 5)) + Math.sin(z * 0.057 + side * map) * 7 * away
    );
  }
  const d = clamp((9 - z) / (9 - brook(x, map)), 0, 1);
  return (1 - d) * (road(z, map) + 2 * side) + d * x + Math.sin(d * 6.28) * 2.1 * side;
}
// Field edges follow the contours instead of the camera grid. The same
// numbered plots feed the land texture, stubble and the movement cost.
export function fieldPlot(
  x: number,
  z: number,
  map: number,
  channel = brook(x, map),
  lane = road(z, map),
  side = fork(z, map, x < 0 ? -1 : 1),
  paving?: number,
  surface?: Surface,
) {
  // City plans can provide street surfaces. Keep the optional method call
  // in the body so the offline bundler retains its receiver.
  const land = country(map);
  if (
    (paving ?? land?.paving?.(x, z)) ||
    (surface ?? land?.district?.surfaceAt(x, z)) ||
    z > (map >= mapOffset ? 37 : 10) ||
    z < arena(map).front - 11 ||
    Math.abs(x) > arena(map).right + 3 ||
    (z > -28 && Math.abs(x) < 32) ||
    (river(map) && Math.abs(z - channel) < bankWidth[map] + 2.15) ||
    onLake(x, z, map) ||
    (land?.coast && land.coast.distance(x,z)<8) ||
    land?.season === 'ash' ||
    (land?.season === 'desert' && !land.district?.study?.watered) ||
    Math.abs(x - lane) < 3.65 ||
    Math.abs(x - side) < 2.5
  )
    return 0;
  if (parcels[map - mapOffset]) return parcels[map - mapOffset].plot(x, z);
  const a = x + z * 0.224 + 134 + map * 8 + (map >= mapOffset ? 95 : 0),
    b = z - x * 0.178 + 97 + map * 3 + (map >= mapOffset ? 70 : 0);
  if (a % 19 < 1.1 || b % 14 < 1.05) return 0;
  return (Math.floor(a / 19) * 13 + Math.floor(b / 14) * 7 + map * 3) % 5;
}
export function onLake(x: number, z: number, map: number) {
  const sheets = country(map)?.lakes;
  return !!sheets && lakeDepth(sheets, x, z) > 0;
}
export function pace(x: number, z: number, map: number) {
  if (onLake(x, z, map)) return 0.76;
  if (water(x, z, map)) return 0;
  const plan = country(map)?.district;
  if ((!plan || country(map)?.march) && wooded(x, z, map)) return 0.63;
  const ice = fordDepth(x, z, map);
  if (ice > 0) return 1 - ice * (landscape(map) === 1 ? 0.49 : 0.43);
  const lane = road(z, map),
    side = fork(z, map, x < 0 ? -1 : 1);
  const surface = plan?.surfaceAt(x,z);
  if (Math.abs(x - lane) < 2.2 || Math.abs(x - side) < 1.67 || (surface && surface >= Surface.Lane)) return 1.22;
  if (plan && wooded(x,z,map)) return .63;
  if (surface===Surface.Stream) return .51;
  if (surface===Surface.Bank) return .73;
  if (plan?.marsh && z < -14) return .69;
  return (z < -28 || Math.abs(x) > 32) && fieldPlot(x, z, map, brook(x, map), lane, side) > 0 ? 0.84 : 1;
}
export const parcels = allStages.map((stage, i) => farmland(stage, i));
const frozen = allStages.map((_, i) => freezeLakes(country(mapOffset + i)));
const campaigns = allStages.map((stage, i) =>
  landscapeSampler(stage, country(i + mapOffset), i, signalHills[i + mapOffset]),
);
export function ground(x: number, z: number, map: number) {
  const border = arena(map),
    relief = country(map)?.relief ?? 1;
  const ridge =
    Math.max(0, Math.abs(x) - border.right - 4) * 0.16 +
    Math.max(0, border.front - z - (map >= mapOffset ? 36 : 15)) * 0.18;
  if (map >= mapOffset && map < customOffset) {
    const natural = campaigns[map - mapOffset](x, z),
      ice = frozen[map - mapOffset];
    // Ease out to channel level on the floodplain, well before the water.
    if (river(map) && z >= channelFront[map]-26 && z < channelRear[map]+26) {
      const shore = Math.abs(z - brook(x, map)) - bankWidth[map];
      if (shore < 24) {
        const ramp = clamp(shore / 24, 0, 1);
        let y = natural * ramp * ramp * (3 - 2 * ramp);
        if (shore < 1.45) {
          const mid = crossing(x, map);
          const bank = clamp((1.45 - shore) / 2.4, 0, 1);
          const side = clamp((Math.abs(x - mid) - bridgeWidth(mid) * 0.5 + 0.24) / 1.9, 0, 1);
          y -= bank * bank * (3 - 2 * bank) * (0.04 + 0.48 * side * side * (3 - 2 * side));
        }
        if (Math.abs(x)<3.5 && allStages[map-mapOffset].field?.name==='Capua') {
          const t = clamp((11.4-Math.abs(z-brook(0,map)))/5.5,0,1);
          const edge = clamp((3.5-Math.abs(x))/.64,0,1);
          y += (1.47-y)*t*edge;
        }
        return ice ? ice(x, z, y) : y;
      }
    }
    const y = natural + ridge * (1 + 0.32 * Math.cos(x * 0.069 + z * 0.054));
    const coast = coasts[map - mapOffset];
    // Districts can have both shallow, frozen sheets and a deeper
    // expanse of open water. Give each its own bed and shore profile.
    const bed = ice ? ice(x, z, y) : y;
    return coast ? coast.height(x, z, bed) : bed;
  }
  const hill =
    Math.sin(x * 0.13 + map) * 0.48 +
    Math.sin(z * 0.19 + map) * 0.39 +
    Math.cos((x - z) * 0.25) * 0.17 +
    Math.sin(x * 0.93 + z * 0.81) * 0.032;
  const bank = map === 2 ? clamp((z - 22) * 0.62, 0, 1) * clamp((38 - z) * 0.62, 0, 1) : 0;
  const land = (hill + ridge * (1 + 0.54 * Math.cos(x * 0.15 + z * 0.14))) * (1 - bank) - bank * 1.55;
  // Long folded slopes rise on the far bank and out on either flank.
  // The lower ground around the village keeps the original tactical sightlines.
  const high = clamp(Math.max((-z - 25) / 13, (Math.abs(x) - 33) / 14), 0, 1);
  let elevation = land;
  if (high > 0) {
    const wave =
      Math.sin(x * 0.096 + z * 0.057 + map * 1.6) + 0.78 * Math.cos(z * 0.19 - x * 0.038 + map * 0.88);
    elevation += relief * high * high * (3 - 2 * high) * (1.52 + wave * 1.34);
  }
  if (z < 10 && z > (map >= grandOffset ? border.front : -90)) {
    const hills = signalHills[map];
    for (let index = 0; index < hills.length; index++) {
      const h = hills[index];
      if (index >= 2) {
        const r = map >= customOffset ? ((h as { rise?: number }).rise ?? 1) : 1;
        if (Math.abs(h.x - x) > 22 * r || Math.abs(h.z - z) > 15 * r) continue;
        const u = clamp(1 - Math.hypot((x - h.x) / (22 * r), (z - h.z + (x - h.x) * 0.23) / (13 * r)), 0, 1);
        elevation +=
          ((map >= grandOffset ? Math.min(8, 1.55 + relief * 4.25) * r : 5.8) - elevation) *
          u *
          u *
          (3 - 2 * u);
        continue;
      }
      const t = clamp((11.6 - Math.hypot(x - h.x, z - h.z)) / 7.8, 0, 1);
      if (t > 0)
        elevation +=
          (map >= grandOffset ? 1.0 + relief * 1.55 : 2.06) * t * t * (3 - 2 * t) -
          land * 0.77 * t * t * (3 - 2 * t);
    }
  }
  if (z >= -31 && z <= -15 && river(map)) {
    const depth = clamp((bankWidth[map] + 1.5 - Math.abs(z - brook(x, map))) / 1.7, 0, 1);
    const bridge = clamp(
      Math.abs(x - crossing(x, map)) - (Math.abs(x) < 8 ? 2.58 : Math.abs(x) > 50 ? 3.44 : 1.92),
      0,
      1,
    );
    if (depth > 0) return elevation * (1 - depth) + (-0.04 - 0.92 * bridge) * depth;
  }
  const sheets = country(map)?.lakes;
  if (sheets) {
    const shore = clamp(1 + lakeDepth(sheets, x, z) * 1.88, 0, 1);
    elevation += (lakeLevel - elevation) * shore * shore * (3 - 2 * shore);
  }
  return elevation;
}

export const MAX_FILES = 60;
export const SPACING = 1.24;
export const LINE_GAP = 1.32;
export const initialOrders: Formation[] = [
  { x: -20, z: 2, angle: -0.2, files: 10 },
  { x: -6.8, z: 4, angle: -0.065, files: 10 },
  { x: 6.8, z: 4, angle: 0.065, files: 10 },
  { x: 20, z: 2, angle: 0.2, files: 10 },
  { x: -10, z: 11, angle: 0.02, files: 10 },
  { x: 10, z: 11, angle: -0.02, files: 10 },
  { x: -32, z: 7, angle: -0.22, files: 6 },
  { x: 32, z: 7, angle: 0.22, files: 6 },
  ...[
    [-43, 6],
    [43, 6],
    [-54, 4],
    [54, 4],
    [-33, -8],
    [33, -8],
    [-46, -11],
    [46, -11],
  ].map(([x, z]) => ({ x, z, angle: Math.sign(x) * 0.18, files: 6 })),
];
export const ranks = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
  'XVII',
  'XVIII',
  'XIX',
  'XX',
  'XXI',
  'XXII',
  'XXIII',
  'XXIV',
  'XXV',
  'XXVI',
  'XXVII',
  'XXVIII',
  'XXIX',
  'XXX',
  'XXXI',
  'XXXII',
  'XXXIII',
  'XXXIV',
  'XXXV',
  'XXXVI',
  'XXXVII',
  'XXXVIII',
  'XXXIX',
  'XL',
  'XLI',
  'XLII',
  'XLIII',
  'XLIV',
  'XLV',
  'XLVI',
  'XLVII',
  'XLVIII',
  'XLIX',
  'L',
  'LI',
  'LII',
];
export const formationPitch = (f: Pick<Formation, 'spread' | 'station' | 'files'>) =>
  f.station
    ? f.spread === 1.66
      ? 1.29
      : f.spread === 2.3 && f.files === 5
        ? 1.18
        : (f.spread ?? 0.765)
    : (f.spread ?? 1);
export function slot(f: Formation, index: number, count: number): Point {
  const row = Math.floor(index / f.files);
  const w =
    ((index % f.files) - (Math.min(f.files, count - row * f.files) - 1) * 0.5) * SPACING * formationPitch(f);
  const d = (row - (Math.ceil(count / f.files) - 1) / 2) * LINE_GAP * formationPitch(f);
  return {
    x: f.x + Math.cos(f.angle) * w - Math.sin(f.angle) * d,
    z: f.z + Math.sin(f.angle) * w + Math.cos(f.angle) * d,
  };
}
export function room(
  f: Pick<Formation, 'angle' | 'files' | 'spread' | 'station'>,
  count = 20,
  map = 0,
) {
  const bounds = arena(map);
  // Keep the outer ranks in the clearing, ahead of the hospital tents.
  const cols = Math.min(count, f.files);
  const width = Math.max(0, cols - 1) * SPACING * formationPitch(f) * 0.5;
  const depth = Math.max(0, Math.ceil(count / f.files) - 1) * LINE_GAP * formationPitch(f) * 0.5;
  const cos = Math.abs(Math.cos(f.angle)),
    sin = Math.abs(Math.sin(f.angle));
  const w = width * cos + depth * sin + 0.5,
    d = width * sin + depth * cos + 0.5;
  return { left: bounds.left + w, right: bounds.right - w, front: bounds.front + d, rear: bounds.rear - d };
}
// Orders store a centre so click moves and facing changes keep their pivot.
// Dragging uses the physical first file as its pivot, including short lines.
export function fromFrontLeft(
  at: Point,
  angle: number,
  files: number,
  count: number,
  spread?: number,
): Formation {
  const f = { x: 0, z: 0, angle, files, ...(spread ? { spread } : {}) };
  const offset = slot(f, 0, Math.max(1, count));
  f.x = at.x - offset.x;
  f.z = at.z - offset.z;
  return f;
}
export function order(at: Point, prev: Formation, end?: Point, count = 20, map = 0): Formation {
  let { angle, files } = prev;
  let { x, z } = at;
  if (end && dist2(at, end) > 0.0001) {
    const span = Math.sqrt(dist2(at, end)) / (SPACING * (prev.spread ?? 1));
    files = span < 0.85 ? 1 : Math.min(MAX_FILES, Math.round(span) + 1);
    angle = Math.atan2(end.z - at.z, end.x - at.x);
    ({ x, z } = fromFrontLeft(at, angle, files, count, prev.spread));
  }
  const spread = prev.spread;
  let r = room({ angle, files, spread }, count, map);
  // Only change a requested frontage if the footprint won't fit at all.
  // Very long columns need widening, while wide lines need narrowing.
  if (r.left > r.right || r.front > r.rear) {
    let nearest = Infinity;
    const requested = files;
    for (let n = 1; n <= Math.min(MAX_FILES, count); n++) {
      const distance = Math.abs(n - requested);
      if (distance >= nearest) continue;
      const fit = room({ angle, files: n, spread }, count, map);
      if (fit.left > fit.right || fit.front > fit.rear) continue;
      r = fit;
      nearest = distance;
      files = n;
    }
    if (end) ({ x, z } = fromFrontLeft(at, angle, files, count, spread));
  }
  return {
    x: clamp(x, r.left, r.right),
    z: clamp(z, r.front, r.rear),
    files,
    angle,
    ...(spread ? { spread } : {}),
  };
}
export type Sector = 0 | 1 | 2;
export const fronts = ['West', 'Centre', 'East'];
export type Weather =
  | 'Morning mist'
  | 'Rain'
  | 'Falling ash'
  | 'Snowfall'
  | 'Whiteout'
  | 'Clear skies'
  | 'Freezing fog';
export const nights: {
  title: string;
  waveCounts: number[];
  fronts: Sector[];
  weather: Weather;
  report: string;
}[] = [
  {
    title: 'The bells at dusk',
    waveCounts: [48, 74, 108],
    fronts: [1, 0, 2],
    weather: 'Snowfall',
    report: 'A column of missing soldiers has appeared on the road. They march without a drum.',
  },
  {
    title: 'A field of blue',
    waveCounts: [84, 108, 135],
    fronts: [2, 2, 0],
    weather: 'Freezing fog',
    report: 'Patrols reported runners in French uniforms among the birches.',
  },
  {
    title: 'Bread for the living',
    waveCounts: [94, 122, 158, 110],
    fronts: [0, 2, 1, 1],
    weather: 'Clear skies',
    report: 'Something twice the height of a man is crossing the meadow.',
  },
  {
    title: 'The white silence',
    waveCounts: [118, 147, 172, 148],
    fronts: [2, 0, 2, 1],
    weather: 'Whiteout',
    report: 'The sentries can barely see one another. Listen for the approach of the dead.',
  },
  {
    title: 'Across the ice',
    waveCounts: [138, 167, 196, 184],
    fronts: [1, 1, 2, 0],
    weather: 'Snowfall',
    report: 'A dead officer leads them. His presence drives the others into a frenzy.',
  },
  {
    title: 'No quarter',
    waveCounts: [162, 192, 229, 206],
    fronts: [0, 0, 2, 2],
    weather: 'Freezing fog',
    report: 'The wagons are nearly across. Tonight the enemy are coming round both flanks.',
  },
  {
    title: 'The last crossing',
    waveCounts: [172, 210, 240, 260, 305],
    fronts: [2, 0, 1, 0, 1],
    weather: 'Clear skies',
    report: 'The last wagon carries the wounded. Keep the road clear until the sun comes up.',
  },
];
export const levels = {
  story: {
    name: 'Cadet',
    density: 0.72,
    damage: 0.75,
    desc: 'A forgiving march. Smaller crowds and gentler losses.',
  },
  regular: {
    name: 'Line',
    density: 1,
    damage: 1,
    desc: 'The full campaign. Retreat and regroup when needed.',
  },
  guard: {
    name: 'Guard',
    density: 1.22,
    damage: 1.15,
    desc: 'A desperate defence against larger, stronger hordes.',
  },
  imperial: {
    name: 'Imperial',
    density: 1.48,
    damage: 1.32,
    desc: 'Four honours await. The strongest and largest enemy columns.',
  },
};
export type Difficulty = keyof typeof levels;
export function forecast(night: number, difficulty: Difficulty, scale = 1) {
  const n = nights[(night - 1) % 7];
  const counts = (night > 7 ? [215, 245, 268, 292, 320] : n.waveCounts).map((c) =>
    Math.round(
      c * scale * levels[difficulty].density * (night > 7 ? Math.min(1.85, 1 + (night - 8) * 0.05) : 1),
    ),
  );
  return {
    ...n,
    title: night > 7 ? 'The long winter' : n.title,
    report: night > 7 ? 'Another town calls for aid. Lead your veterans through the winter.' : n.report,
    fronts: counts.map((_, i) => n.fronts[i % n.fronts.length]),
    waveCounts: counts,
    total: counts.reduce((a, b) => a + b, 0),
  };
}

export const columnScale = (day: number, difficulty: Difficulty) =>
  levels[difficulty].density * (day < 4 ? 5.8 : day < 6 ? 4.8 : 4.45);
// Reserve the centre for the player's brigade. Broad fields can extend
// that line with one to three regiments of the neighbouring army per side.
// The same posts and enemy totals are used by the chart and the simulation.
export function postedWing(map: number, id: number) {
  return studyOf(allStages[map - mapOffset]?.field)?.detachments?.[id];
}

export function wingPosts(map: number) {
  // Keep the established complement of allies when adding flanking room.
  const x = Math.min(arena(map).right, (allStages[map - mapOffset]?.field?.w ?? Infinity) / 2);
  if (map < grandOffset && ![3, 8, 11].includes(map - mapOffset)) return [];
  if (x < 131) return [];
  const setup = allStages[map - mapOffset]?.design;
  if (setup) return Array.from({ length: setup.allies }, (_, i) => 101 + 43 * i).flatMap((x) => [-x, x]);
  const field = allStages[map - mapOffset]?.field;
  const study = studyOf(field);
  if(study?.detachments)return study.detachments.map(d=>d.x);
  const assigned = study?.allies;
  if (assigned) return [...assigned];
  // A built-up district is a detached assignment. In broken or coastal
  // country a single neighbouring brigade covers just one of your flanks.
  if (field && ['Town', 'City', 'Marsh'].includes(field.type)) return [];
  if (field && ['Forest', 'Village', 'Coast', 'Fortress'].includes(field.type)) {
    const sign = field.id % 2 ? 1 : -1;
    return x >= 168 ? [101 * sign, 144 * sign] : [101 * sign];
  }
  const pairs = x >= 218 ? 3 : x >= 168 ? 2 : 1;
  const result: number[] = [];
  for (let j = 0; j < pairs; j++) {
    const pos = Math.round(101 + j * 43);
    result.push(-pos, pos);
  }
  return result;
}
export function battlePlan(c: Campaign, deployed?: MainBody) {
  const plan: ReturnType<typeof basePlan> & { army?: MainBody } = basePlan(c);
  if (
    c.route?.armies &&
    !c.route.survival &&
    !c.route.custom &&
    !c.route.replay &&
    !c.coop &&
    !c.wing &&
    c.route.alternate !== c.night &&
    c.night <= campaignLength(c)
  ) {
    const id = docket(c),
      script = orderBook(c);
    if (script && pitched(id, script)) {
      const party = fieldParty(c);
      const opening = party
        ? party.ids.reduce((n, i) => n + party.fit[i], 0)
        : c.roster.reduce((n, p) => n + Number(!p.fallen && p.returnDay <= c.night && !p.aide), 0);
      const map = fieldIndex(c);
      plan.army = bodyFor(
        plan,
        id,
        arena(map).right,
        opening,
        c.difficulty === 'story',
        coasts[map - mapOffset],
        deployed,
      );
    }
  }
  if (c.wing) {
    const extra=plan.waveCounts.map(n=>Math.ceil(n*0.35));
    plan.waveCounts=plan.waveCounts.map((n,i)=>n+extra[i]);
    plan.regiments=plan.regiments.map(n=>Math.ceil(n*1.35));
    plan.total+=extra.reduce((n,v)=>n+v,0);
  }
  return plan;
}
function basePlan(c: Campaign) {
  if (c.route?.survival) return endlessPlan();
  const stage = stageOf(c);
  const day = stageDay(c);
  const endless = day > campaignLength(c);
  if (!stage || (endless && (!c.route?.grand || c.difficulty === 'story')))
    return {
      ...forecast(day, c.difficulty, c.expanded ? 1.6 : 1),
      support: 'camp' as const,
      frontage: 43,
      regiments: [] as number[],
      guns: [] as number[],
      hollow: [] as number[],
      wings: [] as number[],
      flanks: [] as number[],
    };
  if (stage.design) {
    // Counts in the editor are literal, including flank deployments and crews.
    const f = stage.design,
      troops = f.waves.map((w) => w.men),
      counts = f.waves.map((w) => w.men + w.dead);
    const wings = wingPosts(fieldIndex(c));
    const flanks = f.waves.map((w) =>
      wings.length ? Math.min(130, Math.floor((w.men ? w.men - w.guns : w.dead) / (wings.length + 4))) : 0,
    );
    return {
      title: stage.title,
      report: stage.text,
      support: 'camp' as const,
      weather: stage.weather,
      fronts: f.waves.map((w) => w.side),
      waveCounts: counts,
      total: counts.reduce((a, b) => a + b, 0),
      regiments: troops,
      guns: f.waves.map((w) => w.guns),
      hollow: f.waves.map((w, i) =>
        f.terror >= 3
          ? Math.floor(
              (Math.max(0, w.dead - (w.men ? 0 : flanks[i] * wings.length) - 1) * 0.27) / guardSection,
            ) * guardSection
          : 0,
      ),
      wings,
      flanks,
      frontage: Math.min(84, 46 + c.companies.length * 2.1),
    };
  }
  // Returning to Valmy after the finale keeps the veteran army and the
  // terrain of each field. Five waves of the dead march on the convoy. Use
  // the same force scaling, weather, allies and population caps as before.
  const baseColumns = endless
    ? [276, 302, 324, 343, 374].map(
        (size, i): Column => [
          size * Math.min(1.24, 1 + (day - campaignLength(c) - 1) * 0.002),
          stage.columns[i % stage.columns.length][1],
          0,
        ],
      )
    : stage.columns;
  // In Napoleon's last campaign the allied armies are still in the field.
  // The dead close on both armies during the retreat. Preserve the older
  // campaign's order of battle and its repeatable endless mode.
  const hundred = !endless && stage.field?.chapter === 'belgium' && !!c.route?.itinerary;
  const survey = studyOf(stage.field);
  const force1812 = !endless && stage.field?.chapter === 'russia' ? expeditionForce(stage.name) : undefined;
  const original = force1812?.living
    ? baseColumns.map(([size, sector], i): Column =>
        [size, sector, Math.round(size * (force1812.living![i] ?? 0))])
    : hundred
    ? baseColumns.map(([size, sector], i): Column => {
        const living =
          stage.name === 'Waterloo'
            ? [0.96, 0.82, 0.54, 0.8]
            : stage.field?.type === 'Epilogue'
              ? [0.3, 0.14, 0, 0]
              : [0.91, 0.72, 0.62, 0.31];
        return [size, sector, Math.round(size * living[i])];
      })
    : baseColumns;
  const forces = opposition(c);
  // Sustain the middle of the battle. Preserve the opening, rising of the
  // dead and final assault. Alternate the approach between successive waves.
  const deployment = endless ? undefined : survey;
  const columns = original.slice(0, deployment?.waves);
  const field = fieldSupport(
    orderBook(c),
    original.some(([, , men]) => men > 0),
    stage.name,
  );
  const depth =
    !forces.pressure || endless || original.length < 3
      ? 0
      : (field === 'detached' ? 1 : 2) +
        Number(forces.pressure >= 0.95) +
        Number(c.difficulty === 'imperial');
  const grand = c.route?.grand && field === 'both' && !itinerary(c).solo;
  // The ridge has one garrison and just the two scripted counterattacks.
  // Keep this on the historical field, including practice and chapter play.
  const ridge = !endless && stage.field?.name === 'Jemappes';
  const extraWaves = endless || ridge || deployment?.waves ? 0 : Math.min((grand ? 18 : 12) - original.length,
    depth + forces.extraWaves + (grand ? 6 : 0));
  if (extraWaves > 0) {
    const middle = original[Math.floor((original.length - 1) / 2)];
    for (let i = 0; i < extraWaves; i++) {
      const size = Math.round(middle[0] * (0.7 + (i % 3) * 0.09));
      columns.splice(2 + i, 0, [
        size,
        ((middle[1] + i + 1) % 3) as Sector,
        Math.round((size * middle[2]) / middle[0]),
      ]);
    }
  }
  // Let the outer columns meet a growing French line. A small detachment
  // still faces a concentrated attack it can cover with its starting men.
  const frontage = Math.min(
    arena(fieldIndex(c)).right - 16,
    43 + 60 * clamp((forces.strength - 0.2) / 1.35, 0, 1),
  );
  const introductory = c.route?.grand
    ? ([0.72, 0.82, 0.88, 0.92, 0.96, 0.78, 0.95, 0.96, 0.97, 0.94][day - 1] ?? 1)
    : 1;
  const book = itinerary(c);
  // An independent posting lacks the Grand Campaign's accumulated training
  // and equipment. Budget across the entire field. A fourth, larger wave
  // used to double the size of some opening battles for the same nine units.
  // Keep each wave's share and the extra allied fronts on the original map.
  const force = original.reduce((sum, [size]) => sum + size, 0);
  const budget = 343 + (day - 1) * 38 + Math.max(0, day - 4) ** 2 * 7 + (columns.length > 3 ? 38 : 0);
  const detached = book.solo
    ? book.late
      ? hundred
        ? ([0.305, 0.306, 0.308, 0.299, 0.219, 0.288, stage.field?.type === 'Epilogue' ? 0.174 : 0.209][
            day - 1
          ] ?? 0.315)
        : Math.min(0.43, 0.16 + (day - 1) * 0.009)
      : Math.min(1, budget / force)
    : 1;
  // Expand campaign columns without changing individual stats, fixed
  // editor rosters or the size of the supporting armies on either wing.
  const reinforcement = c.difficulty === 'story' ? 1.05 : 1.1 + (endless ? 0 : 0.23 * forces.pressure);
  const factor = columnScale(phase(c), c.difficulty) * forces.scale * introductory * detached * reinforcement;
  const march = !endless && stage.field && marches[stage.field.name];
  const breakout = !endless && orderBook(c)?.engagement === 'breakout';
  if (march || breakout) {
    const pressure = levels[c.difficulty].density * forces.scale * reinforcement;
    // Breakouts have a divided screen and a pursuing reserve. Size both for
    // the actual posting, not for a full day defending the camp.
    const a = Math.round(breakout ? clamp(405 * pressure, 185, 960) : clamp(212 * pressure, 120, 408)),
      b = Math.round(breakout ? clamp(285 * pressure, 130, 720) : clamp(308 * pressure, 168, 576));
    const west = march ? march.first.x < 0 : true;
    return {
      title: stage.title,
      report: stage.text,
      weather: inTrial(c, 'blackout') ? ('Freezing fog' as const) : stage.weather,
      fronts: [west ? 0 : 2, west ? 2 : 0] as Sector[],
      support: 'detached' as const,
      waveCounts: [a, b],
      regiments: [a, b],
      total: a + b,
      frontage,
      wings: [] as number[],
      flanks: [0, 0],
      guns: [0, 0],
      hollow: [0, 0],
    };
  }
  // A night raid belongs to the player's own column. Autonomous wings
  // would fire at the sentries before the player could issue a quiet order.
  const wings = inTrial(c, 'isolated') || ['raid','parley'].includes(orderBook(c)?.engagement ?? '') ? [] : wingPosts(fieldIndex(c));
  const reserveShare = (i: number) => ridge && i > 0 ? 0.5 : 1;
  // Distribute the extra flank columns over alternating waves. The enemy
  // strength in the player's sector remains independent of these supports.
  const flanks = columns.map(([, , men], i) => {
    if (!wings.length || (i % 2 === 1 && i !== columns.length - 1)) return 0;
    const pressure = 1 + Math.min(0.32, forces.strength * 0.17 + forces.experience * 0.16);
    return Math.min(
      men ? 144 : 224,
      Math.round(
        (men ? (c.route?.grand && day <= 6 && wings.length >= 4 ? (day === 6 ? 87 : 109) : 119) : 139) *
          pressure * reserveShare(i) *
          (c.difficulty === 'story' ? 0.9 : c.difficulty === 'imperial' ? 1.21 : 1),
      ),
    );
  });
  const mode = field;
  const expanded = !endless && mode === 'both' && c.route?.grand;
  const waveLimit = endless ? 4600 : 6000;
  const counts = columns.map(([size, , men], i) => {
    // Expand the historical grand battles while retaining the endless-mode
    // wave limit and leaving the supporting wings on their own budget.
    const extra = mode === 'both' && c.difficulty !== 'story' ? Math.max(0, men * factor - 650) * 0.12 : 0;
    const scale = force1812?.strength ?? deployment?.strength;
    const front = scale ? scale[Math.min(scale.length - 1, i)] : 1;
    return Math.min(waveLimit, Math.round((size * factor + extra) * (expanded ? 1.25 : 1) * reserveShare(i) * front)) +
      wings.length * flanks[i];
  });
  const regiments = columns.map(([size, , men], i) => {
    const flank = flanks[i] * wings.length;
    return Math.round(((counts[i] - flank) * men) / size) + (men ? flank : 0);
  });
  // The campaign escalates from foot regiments to combined arms. Every
  // gun crew takes one place in the advertised headcount, never a bonus wave.
  const support = c.route?.grand ? clamp((day - 10) / 22, 0, 1) * Math.min(1, forces.strength) : 0;
  const guns = regiments.map((men, i) => {
    const line = men - flanks[i] * wings.length;
    const n = Math.min(16, Math.floor((line * support) / (c.difficulty === 'story' ? 360 : 192)));
    // Even an inexperienced French regiment should encounter batteries
    // on a pitched field. Count crews inside the wave and the spy report.
    const sections =
      mode === 'both' && (day > 1 || c.route?.grand)
        ? Math.min(8, 2 * Math.floor(line / (c.difficulty === 'story' ? 650 : 450)))
        : 0;
    const opening = !i && line >= 88 ? deployment?.battery ?? 0 : 0;
    const battery = day > 1 && line >= 88 && c.difficulty !== 'story' ? force1812?.guns?.[i] ?? 0 : 0;
    return Math.max(c.difficulty === 'story' ? Math.ceil(opening / 2) : opening, battery, sections, n >= 2 ? n : 0);
  });
  const share = hollowGuardShare(c, forces.strength, stage.field?.type ?? '');
  const hollow = counts.map((count, i) => {
    const flank = regiments[i] ? 0 : wings.length * flanks[i];
    const core = Math.max(0, count - regiments[i] - flank - 1);
    return Math.floor((core * share) / guardSection) * guardSection;
  });
  return {
    limitedReserves: ridge,
    hollow,
    support: mode,
    title: endless ? 'Endless march · ' + (day - campaignLength(c)) : stage.title,
    report: endless
      ? 'The dead have reached ' + stage.name + '. Hold the road for five waves while the wagons pass.'
      : stage.text,
    weather: inTrial(c, 'blackout') ? ('Freezing fog' as const) : stage.weather,
    fronts: columns.map(([, sector], i) => survey && !endless ? pressure(survey.pressure[i % survey.pressure.length]) : sector),
    waveCounts: counts,
    total: counts.reduce((a, b) => a + b, 0),
    frontage,
    wings,
    flanks,
    guns,
    regiments,
  };
}
