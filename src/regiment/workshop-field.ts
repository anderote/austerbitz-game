import { levelForPower } from './baggage';
import { Navigation } from './navigation';
import type { Campaign } from './regiment';
import { addMan, newCampaign, oldForts } from './regiment';
import { accompany } from './column';
import { newBaggage } from './baggage';
import { setCamp } from './camp';
import { country, setCountry, type Country, type Feature } from './geography';
import { anchor, deployLine, setLine } from './deployment';
import { mapOffset, allStages, customOffset, workshop, type MarchStage } from './road';
import { setField, type Difficulty } from './world';
import type { DispatchOrders, Instruction, Station } from './orders-book';
import { battery, mounted, impactRadius } from './units';
import {
  signature,
  stampRadius,
  trainingXp,
  validAlbum,
  seasons,
  tasks,
  type Album,
  type CanvasField,
  type Brush,
  type Order,
} from './workshop-data';
import { issue, kitKeys } from './quartermaster';

const marks: Station[] = ['line', 'right', 'left', 'crest', 'orchard'];
function orders(f: CanvasField): DispatchOrders {
  const path = f.orders.map((o: Order, i): Instruction => {
    const k = o.task;
    const base = { name: tasks[k], at: [marks[i]], seconds: o.seconds, wave: o.wave };
    if (k === 'escort' || k === 'rescue')
      return {
        ...base,
        action: 'escort',
        to: 'rear',
        loads: k === 'escort' ? ['train', 'train', 'train'] : ['wounded', 'wounded', 'wounded', 'guides'],
      };
    if (k === 'colours' || k === 'square') return { ...base, action: 'stand', special: k };
    return { ...base, action: k };
  });
  return { path };
}
const shapes: Record<Feature['kind'], [number, number, number]> = {
  grove: [9.4, 7.6, 0],
  house: [4.2, 3.4, 5.3],
  quarry: [7.1, 5.2, 4.8],
  fort: [8.2, 5.3, 7.8],
  ruin: [4.5, 3.5, 3.5],
  wall: [10.2, 1.3, 3.1],
  pyramid: [10, 10, 15.5],
  mill: [4, 4, 9],
};
export function footprint(m: Brush) {
  const r = stampRadius(m.size);
  const [w, d] =
    m.kind === 'village'
      ? [16, 10]
      : m.kind === 'hill'
        ? [18, 12]
        : m.kind === 'lake'
          ? [15, 10]
          : shapes[m.kind];
  return { w: w * r, d: d * r };
}
function landscape(f: CanvasField): Country {
  const base = country(
    mapOffset + { summer: 0, harvest: 1, autumn: 2, winter: 9, ash: 5, desert: 1 }[f.season],
  );
  const land: Country = {
    name: f.name,
    surface: f.season === 'desert' ? [219, 183, 114] : f.season === 'harvest' ? [187, 165, 92] : base.surface,
    track: f.season === 'desert' ? [187, 138, 78] : base.track,
    sky: f.season === 'desert' ? [0.97, 0.84, 0.66] : base.sky,
    features: [],
    heights: [],
    season: f.season,
    relief: [0.14, 0.52, 0.89, 1.32, 1.77][f.terrain],
  };
  const lakes = [];
  for (const m of f.marks) {
    const { x, z } = m,
      r = stampRadius(m.size),
      { w, d } = footprint(m);
    if (m.kind === 'hill') {
      land.heights!.push({ x, z, name: 'Hill ' + (land.heights!.length + 1), rise: r });
    } else if (m.kind === 'lake') lakes.push({ x, z, w, d });
    else if (m.kind === 'village') {
      for (const [a, b] of [
        [-11, -5],
        [0, -7],
        [11, -5],
        [-9, 5],
        [6, 6],
      ])
        land.features.push({
          kind: 'house',
          x: x + a * r,
          z: z + b * r,
          w: 4.1 * r,
          d: 3.3 * r,
          height: 5.4 * r,
        });
    } else land.features.push({ x, z, w, d, height: shapes[m.kind][2] * r, kind: m.kind });
  }
  if (lakes.length) land.lakes = lakes;
  return land;
}
export function compileField(a: Album, index: number) {
  const f = a.fields[index],
    map = customOffset + index,
    land = landscape(f),
    script = orders(f);
  workshop.album = a;
  const stage: MarchStage = {
    name: f.name,
    title: seasons[f.season] + ' · ' + f.name,
    chapter: a.name,
    region: a.name,
    xy: [0, 0],
    text: f.note || script.path.map((p) => p.name).join(' → '),
    rival: f.enemy,
    weather: f.weather,
    design: f,
    orders: script,
    columns: f.waves.map((w) => [w.men + w.dead, w.side, w.men]),
    landscape: f.season === 'winter' ? 1 : f.river ? 2 : 0,
    width: [0, 1.72, 2.31, 3.12][f.river],
    bridges: f.bridges,
    forts: [0, 1].filter((i) => !!(f.forts & (1 << i))),
    hills: [
      [-26, -7, 'West post'],
      [26, -7, 'East post'],
    ],
    dispatch: [
      f.outpost.x,
      f.outpost.z,
      'The forward post',
      'Detach a company to secure the marked position.',
    ],
  };
  // These two fallback sites are only references for fixed mission scripts.
  // Do not add unused landmarks to a blank map.
  allStages[map - mapOffset] = stage;
  workshop.stages[index] = stage;
  setCountry(map, land);
  setLine(map, !!f.river);
  setField(map, [...stage.hills.map(([x, z, name]) => ({ x, z, name })), ...land.heights!]);
  setCamp(map, f.encampment, f.name);
  return map;
}
export function compileAlbum(a: Album) {
  if (!validAlbum(a)) throw Error('Invalid workshop file');
  workshop.edition = signature(a);
  workshop.album = a;
  workshop.stages = [];
  for (let i = 0; i < a.fields.length; i++) compileField(a, i);
}
export function customArmy(difficulty: Difficulty = 'regular', index = 0): Campaign {
  const a = workshop.album!;
  if (!Number.isSafeInteger(index) || !a.fields[index]) throw Error('Unknown battlefield.');
  const map = customOffset + index;
  const c = newCampaign(a.seed, difficulty);
  c.night = index + 1;
  c.route = { custom: workshop.edition || 'draft', grand: true, mobilised: true, scores: {} };
  c.baggage = newBaggage();
  c.baggage.supplies = a.supplies;
  c.baggage.rank.wagons = levelForPower('wagons', Math.max(0, Math.ceil((a.supplies - 120) / 45)));
  c.stores = a.crowns;
  c.name = a.army;
  c.livery = a.livery;
  c.works = oldForts(map);
  c.companies = [];
  c.roster = [];
  c.nextId = 1;
  for (const [i, u] of a.units.entries()) {
    const gear = issue();
    for (const k of kitKeys) gear[k] = u.kit[k] ?? 0;
    const arm = u.arm;
    c.companies.push({
      name: u.name,
      arm,
      order: anchor(map, i, arm),
      career: impactRadius(arm) ? 'battery' : true,
      ribbons: 0,
      honours: [],
      gear,
      standard: u.standard,
      banners: u.standard === 'eagle' ? [] : [u.standard],
    });
    for (let j = 0; j < u.count; j++) {
      const m = addMan(
        c,
        i,
        j === 0
          ? 'officer'
          : j === 1
            ? 'bearer'
            : j === 6
              ? 'sergeant'
              : j === 7 && !mounted(arm) && !battery(arm)
                ? arm === 'light'
                  ? 'fifer'
                  : 'drummer'
                : 'private',
        true,
      );
      m.xp = trainingXp[u.veteran];
    }
  }
  c.baggage.rank.billets = levelForPower('billets', Math.max(0, Math.ceil((c.roster.length - 960) / 216)));
  if (!deployLine(c))
    throw Error('The deployment is too crowded. Spread the companies out or widen the front.');
  return accompany(c);
}

// Check the compiled landscape with the same navigation grid used for
// parties on the field. A deliberately blocked bridge is fine while there
// is a way through. Attribute a broken route to the right page and marker.
export function roadCheck(a: Album, index: number) {
  const f = a.fields[index],
    map = customOffset + index,
    nav = new Navigation(oldForts(map), map);
  const rear = { x: 0, z: 22 };
  for (const [i, o] of [...f.orders, f.outpost].entries()) {
    const spot = nav.space(o);
    const name = i === f.orders.length ? 'The gold flag' : 'Order ' + (i + 1);
    if (Math.hypot(spot.x - o.x, spot.z - o.z) > 1 || !nav.clear(spot, spot) || !nav.via(spot, rear))
      return name + ' is blocked. Move it or clear a path to the rear road.';
  }
  if (!nav.flee(rear, true)) return 'The field is sealed. Open a path from the north to the camp.';
}
export function checkBook(a: Album, trial?: number) {
  compileAlbum(a);
  for (const [i, f] of a.fields.entries()) {
    if (trial !== undefined && i !== trial) continue;
    let error = roadCheck(a, i);
    if (!error) {
      try {
        customArmy('regular', i);
      } catch {
        error = 'Make room for the starting companies or widen the front.';
      }
    }
    if (error) return { index: i, message: f.name + ' · ' + error };
  }
}
export function lineUp(a: Album, index: number) {
  compileField(a, index);
  const field = a.fields[index];
  try {
    const next = customArmy('regular', index).companies;
    let moved = 0;
    for (const [i, p] of field.positions.entries()) {
      const { x, z } = next[i].order;
      if (x !== p.x || z !== p.z) {
        moved++;
        p.x = x;
        p.z = z;
      }
    }
    return moved;
  } catch {
    return -1;
  }
}
