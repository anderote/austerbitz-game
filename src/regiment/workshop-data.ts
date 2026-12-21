// Workshop files contain only bounded game data. Maps, missions and scene
// objects are compiled in memory when a player opens an authored campaign.
import type { Weather, Sector, Point } from './world';
import type { Livery } from './regiment';
import type { Country } from './geography';
import { uniforms, allChapters as chapters, type Rival } from './career';
import { contracts, type Contract, mounted, battery } from './units';
import { kitList, issue, standards, type Standard } from './quartermaster';

export const stampNames = {
  grove: 'Woods',
  hill: 'Hill',
  lake: 'Ice',
  house: 'Farm',
  village: 'Village',
  mill: 'Mill',
  fort: 'Castle',
  wall: 'Wall',
  ruin: 'Ruin',
  quarry: 'Rocks',
  pyramid: 'Pyramid',
};
export type Stamp = keyof typeof stampNames;
export const tasks = {
  stand: 'Hold position',
  take: 'Seize ground',
  colours: 'Raise the colours',
  square: 'Form square',
  supply: 'Secure supplies',
  escort: 'Escort the wagons',
  rescue: 'Evacuate the wounded',
  relieve: 'Relieve the flank',
};
export type Task = keyof typeof tasks;
export type Brush = { kind: Stamp; size: number } & Point;
export type Wave = { men: number; dead: number; guns: number; side: Sector; delay: number };
export type Order = Point & { task: Task; seconds: number; wave: number };
export type Season = Country['season'];
export const seasons: Record<Season, string> = {
  summer: 'Summer',
  harvest: 'Harvest',
  autumn: 'Autumn',
  winter: 'Winter',
  desert: 'Desert',
  ash: 'Cinders',
};
export const skies: Weather[] = [
  'Clear skies',
  'Morning mist',
  'Rain',
  'Snowfall',
  'Freezing fog',
  'Whiteout',
  'Falling ash',
];
export const terrors = ['Daylight', 'The rising', 'The dead', 'The Hollow Guard', 'The Marshal'] as const;
export type CompanyPlan = {
  name: string;
  arm: Contract;
  count: number;
  veteran: number;
  kit: ReturnType<typeof issue>;
  standard: Standard;
  files: number;
};
export type CanvasField = {
  name: string;
  note: string;
  w: number;
  h: number;
  season: Season;
  weather: Weather;
  law: string;
  enemy: Rival;
  terrain: number;
  river: number;
  bridges: [number, number, number];
  terror: number;
  allies: number;
  encampment: number;
  outpost: Point;
  forts: number;
  marks: Brush[];
  waves: Wave[];
  orders: Order[];
  positions: Point[];
};
export type Album = {
  format: 'regiment-1';
  name: string;
  army: string;
  livery: Livery;
  supplies: number;
  crowns: number;
  seed: number;
  units: CompanyPlan[];
  fields: CanvasField[];
};
export const MAX_FIELDS = 24,
  MAX_BRUSH = 128,
  MAX_WAVES = 8,
  MAX_STEPS = 5;
export const suppliesKey = 'austerblitz.regiment.1.atelier.';
export const designKey = suppliesKey + 'design',
  manualKey = suppliesKey + 'active',
  proofKey = suppliesKey + 'trial';
export const trialFieldKey = proofKey + '.index',
  editorExitKey = suppliesKey + 'from',
  maxDesignBytes = 1_048_576;
export function trialField(a: Album) {
  try {
    const index = Number(sessionStorage.getItem(trialFieldKey));
    if (Number.isSafeInteger(index) && index >= 0 && index < a.fields.length) return index;
  } catch {
    /* Open the first sheet if the trial wasn't saved. */
  }
  return 0;
}
export function leaveEditor() {
  try {
    const origin = sessionStorage.getItem(editorExitKey);
    if (origin && ['#grand', '#russia', '#classic', '#custom'].includes(origin)) return origin;
  } catch {
    /* Local storage isn't required to edit. */
  }
  return readSheet(manualKey) ? '#custom' : '#grand';
}
export const training = ['Recruit', 'Regular', 'Veteran', 'Old guard'];
export const trainingXp = [0, 20, 80, 240];
export const sizes = [
  [290, 186],
  [350, 212],
  [426, 258],
  [560, 318],
] as const;
export const coatKeys: Livery[] = ['empire', 'chasseurs', 'royal'];
export const allowedCount = (arm: Contract) => (battery(arm) ? [1, 8] : mounted(arm) ? [6, 48] : [12, 144]);
export const stampRadius = (size: number) => [0.78, 1, 1.42][size];
const has = (a: object, s: unknown) => typeof s === 'string' && Object.hasOwn(a, s);
const range = (n: number, lo: number, hi: number) => Number.isSafeInteger(n) && n >= lo && n <= hi;
const title = (s: string, limit: number, empty = false) =>
  typeof s === 'string' && (empty || !!s.trim()) && s.length <= limit && !/[<>&"\u0000-\u001f\u007f]/.test(s);
export const cleanTitle = (s: string, limit = 32) =>
  s
    .replace(/[<>&"\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, limit);
const list = <T>(a: T[], lo: number, hi: number, f: (o: T, i: number) => boolean) =>
  Array.isArray(a) && range(a.length, lo, hi) && a.every((x, i) => !!x && f(x, i));
export function validUnit(u: CompanyPlan) {
  if (
    !u ||
    !has(contracts, u.arm) ||
    !title(u.name, 23) ||
    !range(u.veteran, 0, 3) ||
    !has(standards, u.standard) ||
    !range(u.files, 1, 40)
  )
    return false;
  const [lo, hi] = allowedCount(u.arm);
  return (
    range(u.count, lo, hi) &&
    !!u.kit &&
    Object.keys(issue()).every((k) => {
      const t = k as keyof CompanyPlan['kit'];
      if (t === 'torches' && u.kit[t] === undefined) return true;
      return range(u.kit[t], 0, kitList[t].tiers.length - 1);
    })
  );
}
export const totalStrength = (a: Album) => a.units.reduce((s, u) => s + u.count, 0);
export const waveSize = (f: CanvasField) => f.waves.reduce((s, w) => s + w.men + w.dead, 0);
export function validField(f: CanvasField, count: number) {
  if (
    !f ||
    !title(f.name, 28) ||
    !title(f.note, 200, true) ||
    !sizes.some(([w, h]) => w === f.w && h === f.h) ||
    !has(seasons, f.season) ||
    !skies.includes(f.weather) ||
    !chapters.some((k) => k.key === f.law) ||
    !has(uniforms, f.enemy) ||
    !range(f.terrain, 0, 4) ||
    !range(f.river, 0, 3) ||
    !range(f.terror, 0, 4) ||
    !range(f.allies, 0, maxWing(f)) ||
    !range(f.encampment, 0, 11) ||
    !range(f.forts, 0, 3) ||
    !Array.isArray(f.bridges) ||
    f.bridges.length !== 3 ||
    !range(f.bridges[0], -51, -20) ||
    !range(f.bridges[1], -9, 9) ||
    !range(f.bridges[2], 20, 51)
  )
    return false;
  const within = (p: Point) => !!p && range(p.x, -f.w / 2 + 6, f.w / 2 - 6) && range(p.z, 52 - f.h + 7, -5);
  const flag = (p: Point) => within(p) && Math.abs(p.x) <= 94 && p.z >= -85;
  return (
    flag(f.outpost) &&
    list(f.positions, count, count, (p) => range(p.x, -f.w / 2 + 4, f.w / 2 - 4) && range(p.z, -11, 48)) &&
    list(f.marks, 0, MAX_BRUSH, (m) => within(m) && has(stampNames, m.kind) && range(m.size, 0, 2)) &&
    list(
      f.waves,
      1,
      MAX_WAVES,
      (w) =>
        range(w.men, 0, 4000) &&
        range(w.dead, 0, 4000) &&
        range(w.men + w.dead, 24, 4000) &&
        range(w.guns, 0, Math.min(16, Math.floor(w.men / 12))) &&
        range(w.delay, 2, 45) &&
        range(w.side, 0, 2),
    ) &&
    list(
      f.orders,
      1,
      MAX_STEPS,
      (o) => flag(o) && has(tasks, o.task) && range(o.wave, 1, f.waves.length) && range(o.seconds, 3, 35),
    )
  );
}
export const maxWing = (f: CanvasField) => (f.w >= 436 ? 3 : f.w >= 336 ? 2 : 1);
export function validAlbum(v: unknown): v is Album {
  const a = v as Album;
  return (
    !!a &&
    a.format === 'regiment-1' &&
    title(a.name, 32) &&
    title(a.army, 32) &&
    coatKeys.includes(a.livery) &&
    range(a.seed, 1, 0x7fffffff) &&
    range(a.crowns, 0, 9999) &&
    range(a.supplies, 0, 345) &&
    list(a.units, 6, 24, validUnit) &&
    totalStrength(a) <= 2688 &&
    list(a.fields, 1, MAX_FIELDS, (f) => validField(f, a.units.length))
  );
}
// Keep the format strict so an exported file always has a bounded shape.
// The shape checks are also applied to maps read from browser storage.
function only(item: object, fields: string) {
  const names = fields.split(' ');
  return (
    !Array.isArray(item) &&
    Object.keys(item).length === names.length &&
    names.every((k) => Object.hasOwn(item, k))
  );
}
function shape(a: Album) {
  return (
    only(a, 'format name army livery supplies crowns seed units fields') &&
    a.units.every(
      (u) =>
        only(u, 'name arm count files veteran kit standard') && only(u.kit, Object.keys(issue()).join(' ')),
    ) &&
    a.fields.every(
      (f) =>
        only(
          f,
          'name note w h season weather law enemy terrain river bridges terror allies encampment outpost forts marks waves orders positions',
        ) &&
        only(f.outpost, 'x z') &&
        f.positions.every((p) => only(p, 'x z')) &&
        f.marks.every((m) => only(m, 'x z kind size')) &&
        f.waves.every((w) => only(w, 'men dead guns side delay')) &&
        f.orders.every((o) => only(o, 'task x z seconds wave')),
    )
  );
}
export function readAlbum(content: string | null) {
  if (!content || content.length > maxDesignBytes) return;
  try {
    const data: unknown = JSON.parse(content);
    if (validAlbum(data) && shape(data)) return data;
  } catch {
    /* An invalid file leaves the working sheet intact. */
  }
}
export function signature(a: Album) {
  const text = JSON.stringify(a);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return text.length + '-' + (h >>> 0).toString(36);
}
export function readSheet(k: string) {
  try {
    return readAlbum((k === proofKey ? sessionStorage : localStorage).getItem(k));
  } catch {
    return;
  }
}
export function writeSheet(k: string, a: Album) {
  if (!validAlbum(a)) return false;
  try {
    (k === proofKey ? sessionStorage : localStorage).setItem(k, JSON.stringify(a));
    return true;
  } catch {
    return false;
  }
}
export function makeCompany(arm: Contract, n: number): CompanyPlan {
  const names = [
    'Les Aigles',
    'La Garde',
    'Les Bleus',
    'Le Rhône',
    'Les Éclairs',
    'Les Braves',
    'Les Cavaliers',
    'Les Cuirassiers',
    'La Foudre',
    'Les Lions',
    'Les Roches',
    'La Sambre',
  ];
  return {
    arm,
    name: names[n] ?? 'Compagnie ' + (n + 1),
    count: battery(arm) ? 4 : mounted(arm) ? 30 : 120,
    files: battery(arm) ? 8 : mounted(arm) ? 10 : 20,
    veteran: 0,
    standard: 'eagle',
    kit: issue(),
  };
}
export function deploymentSlot(i: number): Point {
  const points = [
    [-42, 3],
    [-14, 3],
    [14, 3],
    [42, 3],
    [-17, 17],
    [17, 17],
    [-69, 9],
    [69, 9],
    [0, 10],
    [-44, 17],
    [44, 17],
    [0, 28],
    [-72, 24],
    [72, 24],
    [-28, 30],
    [28, 30],
    [-54, 30],
    [54, 30],
    [-93, 33],
    [93, 33],
    [-40, 43],
    [40, 43],
    [-12, 43],
    [12, 43],
  ];
  const [x, z] = points[i];
  return { x, z };
}
export function standardWave(i: number, after = false): Wave {
  const size = 320 + i * 140;
  return {
    men: after ? 0 : size,
    dead: after ? size + 180 : 0,
    guns: 0,
    side: ([1, 0, 2, 1] as Sector[])[i % 4],
    delay: 6,
  };
}
export function sceneSheet(count: number, id = 0): CanvasField {
  return {
    name: 'Field ' + (id + 1),
    note: 'Keep the road open and bring the train through.',
    w: 350,
    h: 212,
    terrain: 2,
    season: 'summer',
    weather: 'Clear skies',
    law: 'north',
    enemy: 'Prussian',
    river: 0,
    bridges: [-31, 1, 31],
    terror: 0,
    allies: 0,
    encampment: id % 12,
    forts: 0,
    outpost: { x: 22, z: -14 },
    marks: [],
    waves: [standardWave(0), standardWave(1)],
    orders: [{ task: 'stand', x: 0, z: -5, seconds: 8, wave: 1 }],
    positions: Array.from({ length: count }, (_, i) => deploymentSlot(i)),
  };
}
export function workshopExample(mode: 'frost' | 'desert' | 'blank' = 'frost'): Album {
  const units = (
    ['light', 'line', 'line', 'grenadier', 'line', 'light', 'hussar', 'cuirassier', 'twelve'] as Contract[]
  ).map(makeCompany);
  const a: Album = {
    format: 'regiment-1',
    name: 'The winter road',
    army: '8e de ligne',
    livery: 'empire',
    supplies: 86,
    crowns: 164,
    seed: 1812,
    units,
    fields: [],
  };
  const field = (name: string, note: string) => {
    const f = sceneSheet(units.length, a.fields.length);
    f.name = name;
    f.note = note;
    a.fields.push(f);
    return f;
  };
  if (mode === 'blank') {
    a.name = 'A new campaign';
    field('The crossroads', 'Defend the convoy.');
    return a;
  }
  const mark = (f: CanvasField, kind: Stamp, points: number[][], size = 1) => {
    for (const [x, z] of points) f.marks.push({ kind, x, z, size });
  };
  if (mode === 'desert') {
    a.name = 'Beyond the Nile';
    a.seed = 1799;
    const f = field('The palm gardens', 'Form up by the village and open the route to the city.');
    const city = field('The citadel', 'Cover the last hospital wagons as the dead come down the avenues.');
    for (const v of [f, city]) {
      v.season = 'desert';
      v.law = 'egypt';
      v.enemy = 'Ottoman';
      v.terrain = 1;
      mark(v, 'grove', [
        [-45, -67],
        [76, -31],
        [58, -35],
        [90, -25],
      ]);
      mark(v, 'village', [
        [34, -60],
        [-95, -45],
      ]);
    }
    mark(
      f,
      'pyramid',
      [
        [-95, -93],
        [85, -85],
      ],
      2,
    );
    mark(f, 'quarry', [
      [-58, -118],
      [66, -110],
    ]);
    f.orders[0] = { x: 17, z: -10, task: 'colours', wave: 1, seconds: 7 };
    mark(city, 'fort', [
      [0, -68],
      [-76, -64],
    ]);
    mark(city, 'ruin', [
      [24, -34],
      [-23, -36],
      [60, -72],
    ]);
    mark(city, 'wall', [
      [-22, -69],
      [22, -69],
      [51, -64],
    ]);
    city.weather = 'Falling ash';
    city.allies = 1;
    city.terror = 1;
    city.waves.push(standardWave(2, true));
    city.orders.push({ task: 'rescue', wave: 2, seconds: 6, x: -24, z: -15 });
    return a;
  }
  const start = field(
    'Trois-Ponts',
    'The river is rising. Hold the middle crossing until the rear guard arrives.',
  );
  start.river = 2;
  start.season = 'harvest';
  start.weather = 'Morning mist';
  start.law = 'rhine';
  start.encampment = 2;
  mark(start, 'village', [
    [42, -60],
    [-96, -64],
  ]);
  mark(start, 'mill', [[-28, -42]]);
  mark(
    start,
    'grove',
    [
      [-55, -65],
      [-33, -73],
      [-21, -70],
      [68, -42],
      [89, -46],
      [-87, -95],
      [80, -108],
      [109, -104],
      [89, -91],
    ],
    2,
  );
  mark(start, 'hill', [
    [-68, -104],
    [35, -110],
    [114, -52],
    [-123, -85],
  ]);
  start.orders = [
    { task: 'stand', wave: 1, seconds: 8, x: 1, z: -14 },
    { task: 'escort', wave: 2, seconds: 6, x: -16, z: -8 },
  ];
  const village = field(
    'Saint-Martin',
    'Recover the supply carts from the old market. A second army is approaching through the woods.',
  );
  village.season = 'autumn';
  village.weather = 'Rain';
  village.terror = 1;
  village.law = 'poland';
  village.enemy = 'Russian';
  village.allies = 1;
  mark(village, 'fort', [
    [-54, -83],
    [55, -88],
  ]);
  mark(village, 'village', [
    [-75, -34],
    [40, -61],
    [1, -110],
  ]);
  mark(village, 'house', [
    [-18, -40],
    [18, -40],
    [-29, -71],
  ]);
  mark(village, 'wall', [
    [-42, -38],
    [49, -35],
  ]);
  mark(
    village,
    'grove',
    [
      [106, -84],
      [80, -76],
      [67, -90],
      [-115, -43],
      [-42, -101],
    ],
    2,
  );
  village.waves = [
    { ...standardWave(0), men: 508, guns: 2 },
    standardWave(1, true),
    { ...standardWave(2, true), dead: 811 },
  ];
  village.orders = [
    { task: 'supply', wave: 1, seconds: 5, x: -16, z: -10 },
    { task: 'take', wave: 2, seconds: 6, x: 23, z: -12 },
  ];
  const ice = field(
    'The last ferry',
    'Ice covers the flood plain. Bring the wounded to the ferry before the last column arrives.',
  );
  ice.season = 'winter';
  ice.weather = 'Snowfall';
  ice.terrain = 3;
  ice.law = 'russia';
  ice.terror = 2;
  ice.allies = 1;
  ice.enemy = 'Russian';
  ice.forts = 3;
  ice.encampment = 11;
  ice.outpost = { x: 41, z: -12 };
  ice.positions.forEach((p, i) => {
    if (i < 4) p.z = 8;
    else if (i === 8) p.z = 2;
  });
  mark(
    ice,
    'lake',
    [
      [-54, -55],
      [43, -68],
      [68, -72],
      [-86, -42],
    ],
    2,
  );
  mark(ice, 'ruin', [
    [35, -34],
    [-69, -88],
  ]);
  mark(
    ice,
    'grove',
    [
      [25, -106],
      [-63, -35],
      [65, -22],
      [-101, -62],
      [82, -111],
      [-33, -120],
    ],
    2,
  );
  ice.waves = [0, 1, 2].map((i) => ({ ...standardWave(i, true), dead: 452 + 176 * i }));
  ice.orders = [
    { task: 'rescue', wave: 1, seconds: 6, x: 16, z: -9 },
    { task: 'colours', wave: 3, seconds: 6, x: -12, z: -7 },
  ];
  return a;
}
