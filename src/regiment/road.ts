import { itinerary, isCountry } from './itinerary';
import type { Album, CanvasField } from './workshop-data';
import type { DispatchOrders } from './orders-book';
import { assembleStages, outbreak, russianStart, type Dispatch, type Rival } from './career';
import type { Difficulty, Sector, Weather } from './world';
import type { Campaign } from './regiment';

// The road is a fictional expedition. Each column is a wave's headcount,
// its approach, and the number of men still marching under a Russian flag.
export type Column = [number, Sector, number];
export type MarchStage = {
  design?: CanvasField;
  orders?: DispatchOrders;
  name: string;
  title: string;
  chapter: string;
  field?: Dispatch;
  rival?: Rival;
  xy: [number, number];
  region: string;
  text: string;
  columns: Column[];
  weather: Weather;
  landscape: 0 | 1 | 2;
  bridges: [number, number, number];
  width: number;
  forts: number[];
  hills: [number, number, string][];
  dispatch: [number, number, string, string];
};
const russianStages: MarchStage[] = [
  {
    name: 'Smolensk',
    title: 'The green coats',
    chapter: 'Advance',
    region: 'Upper Dnieper',
    xy: [275, 207],
    text: 'The baggage train has stopped below the cathedral. Russian infantry are forming on the far bank. Keep the road open until the wagons move.',
    columns: [
      [96, 1, 96],
      [112, 0, 112],
      [128, 2, 128],
    ],
    weather: 'Clear skies',
    landscape: 0,
    bridges: [-27, -1, 28],
    width: 2.25,
    forts: [1],
    hills: [
      [-19, -8, 'Chapel Hill'],
      [23, -6.5, 'Old Citadel'],
      [-44, -42, 'West Bank'],
      [12, -41, 'The Gardens'],
      [45, -6, 'Watch Hill'],
    ],
    dispatch: [
      -12,
      -13,
      'The lost orders',
      'The courier is trapped beside the orchard. Bring him and his orders back.',
    ],
  },
  {
    name: 'Dorogobuzh',
    title: 'Flour and powder',
    chapter: 'Advance',
    region: 'The mill road',
    xy: [386, 292],
    text: 'The flour carts have sunk to their axles. The green standards on the ridge belong to a fresh division. Their horsemen are already moving.',
    columns: [
      [120, 2, 120],
      [144, 0, 144],
      [156, 1, 156],
    ],
    weather: 'Morning mist',
    landscape: 1,
    bridges: [-33, 4, 23],
    width: 0,
    forts: [0],
    hills: [
      [-24, -10, 'Mill Fort'],
      [14, -7, 'The Granary'],
      [-43, -6, 'Orchard Hill'],
      [-17, -42, 'The Ricks'],
      [38, -41, 'Millers’ Ridge'],
    ],
    dispatch: [24, -13, 'The satchel', 'Fetch the surgeon’s instruments from the overturned carriage.'],
  },
  {
    name: 'Vyazma',
    title: 'The long front',
    chapter: 'Advance',
    region: 'The east road',
    xy: [511, 194],
    text: 'The Russian guard has joined the pursuit. In the abandoned village the bell is ringing, although the tower is empty.',
    columns: [
      [144, 0, 144],
      [168, 2, 168],
      [192, 1, 192],
    ],
    weather: 'Clear skies',
    landscape: 0,
    bridges: [-37, 0, 35],
    width: 0,
    forts: [0, 1],
    hills: [
      [-28, -8, 'West Horn'],
      [26, -8, 'East Horn'],
      [-49, -40, 'The Shoulder'],
      [1, -43, 'High Road'],
      [48, -43, 'Lime Ridge'],
    ],
    dispatch: [
      -6,
      -14,
      'The bell keeper',
      'Find the keeper’s book on the slope. Someone has been crossing names off the burial list.',
    ],
  },
  {
    name: 'Borodino',
    title: 'The second drum',
    chapter: 'The rising',
    region: 'The Great Redoubt',
    xy: [620, 263],
    text: 'Two armies meet in the stubble. After the first volleys a second drum answers from under the earth. Watch the places where men fall.',
    columns: [
      [204, 1, 204],
      [228, 2, 160],
      [276, 0, 72],
      [284, 1, 0],
    ],
    weather: 'Clear skies',
    landscape: 1,
    bridges: [-32, 2, 29],
    width: 0,
    forts: [0, 1],
    hills: [
      [-22, -8, 'The Flèches'],
      [14, -9, 'Great Redoubt'],
      [-46, -40, 'The Orchard'],
      [9, -43, 'Battery Ridge'],
      [46, -5, 'Utitsa Wood'],
    ],
    dispatch: [
      -5,
      -13,
      'The broken drum',
      'Find the missing drummer near the road and get his warning to the convoy.',
    ],
  },
  {
    name: 'Mozhaisk',
    title: 'The last truce',
    chapter: 'The rising',
    region: 'The old post road',
    xy: [739, 185],
    text: 'A Russian column comes out of the mist. The soldiers are firing into their own ranks. Something in the fog is following both armies.',
    columns: [
      [170, 0, 96],
      [200, 1, 64],
      [228, 2, 0],
      [268, 0, 0],
    ],
    weather: 'Morning mist',
    landscape: 0,
    bridges: [-24, -4, 31],
    width: 2.31,
    forts: [0],
    hills: [
      [-19, -7, 'Post House'],
      [21, -7, 'Horse Hill'],
      [-48, -7, 'West Field'],
      [-24, -41, 'The Barrow'],
      [29, -45, 'The Bell'],
    ],
    dispatch: [
      15,
      -14,
      'The interpreter',
      'A wounded interpreter has a list of safe houses. Bring him back alive.',
    ],
  },
  {
    name: 'Moscow',
    title: 'City of embers',
    chapter: 'The rising',
    region: 'Western gate',
    xy: [863, 105],
    text: 'The sky has turned copper. The streets are empty and the dead are pouring out of the suburbs. Take the last civilian wagons west.',
    columns: [
      [180, 1, 0],
      [226, 0, 0],
      [248, 2, 0],
      [300, 1, 0],
    ],
    weather: 'Falling ash',
    landscape: 0,
    bridges: [-24, 1, 24],
    width: 0,
    forts: [0, 1],
    hills: [
      [-17, -7, 'West Gate'],
      [18, -8, 'East Gate'],
      [-45, -42, 'Twin Spires'],
      [8, -42, 'The Embers'],
      [47, -7, 'Dove Hill'],
    ],
    dispatch: [
      0,
      -13,
      'The orphan train',
      'A coachman is waiting by the milestone. Help him get the last cart on the road.',
    ],
  },
  {
    name: 'Maloyaroslavets',
    title: 'The blocked road',
    chapter: 'Retreat',
    region: 'The southern road',
    xy: [810, 327],
    text: 'The southern route has disappeared under a sea of coats. The enemy standard still flies above them. Its bearer no longer breathes.',
    columns: [
      [204, 2, 0],
      [228, 0, 0],
      [268, 1, 0],
      [304, 2, 0],
    ],
    weather: 'Clear skies',
    landscape: 0,
    bridges: [-34, 3, 21],
    width: 0,
    forts: [1],
    hills: [
      [-20, -10, 'Orchard Rise'],
      [21, -7, 'East Battery'],
      [-45, -3, 'South Knoll'],
      [-23, -39, 'Slate Hill'],
      [38, -37, 'The Quarries'],
    ],
    dispatch: [
      -8,
      -15,
      'The warning flag',
      'Raise a signal so the other wagons can turn back before they see the crowd.',
    ],
  },
  {
    name: 'Medyn',
    title: 'Harvest of frost',
    chapter: 'Retreat',
    region: 'The back country',
    xy: [696, 444],
    text: 'The grain is frozen to the stalks. More men have fallen behind the wagons. If the lantern goes out, they will never find the road.',
    columns: [
      [210, 0, 0],
      [244, 0, 0],
      [282, 2, 0],
      [324, 1, 0],
    ],
    weather: 'Whiteout',
    landscape: 1,
    bridges: [-28, -3, 38],
    width: 0,
    forts: [0],
    hills: [
      [-23, -9, 'The Storehouse'],
      [15, -6, 'Long Meadow'],
      [-44, -39, 'Granary Hill'],
      [14, -43, 'North Slope'],
      [47, -8, 'The Lantern'],
    ],
    dispatch: [
      21,
      -13,
      'The lamplighter',
      'Relight the extinguished lantern to mark the route for the following column.',
    ],
  },
  {
    name: 'Yelnya',
    title: 'The hollow square',
    chapter: 'Retreat',
    region: 'Birch country',
    xy: [559, 381],
    text: 'Green and blue coats march together through the birches, silent except for a rake of nails on the frozen earth. A tall figure follows.',
    columns: [
      [220, 1, 0],
      [254, 2, 0],
      [286, 0, 0],
      [312, 2, 0],
      [348, 1, 0],
    ],
    weather: 'Clear skies',
    landscape: 0,
    bridges: [-31, 0, 32],
    width: 0,
    forts: [1],
    hills: [
      [-15, -7, 'The Orchard'],
      [28, -10, 'Birch Fort'],
      [-46, -9, 'West Rise'],
      [-8, -42, 'The Hollow'],
      [41, -42, 'Raven Rock'],
    ],
    dispatch: [-28, -12, 'The burial rolls', 'Recover the names of the men who fell here in summer.'],
  },
  {
    name: 'Krasny',
    title: 'A road of ice',
    chapter: 'Retreat',
    region: 'The frozen highway',
    xy: [393, 444],
    text: 'There are no more horses to spare for the supply carts. Every wagon left on the road is a night of warmth lost to the column.',
    columns: [
      [248, 0, 0],
      [268, 1, 0],
      [316, 2, 0],
      [350, 0, 0],
      [384, 2, 0],
    ],
    weather: 'Freezing fog',
    landscape: 1,
    bridges: [-38, -2, 25],
    width: 0,
    forts: [0],
    hills: [
      [-24, -7, 'The Last Mill'],
      [17, -9, 'The Sickle'],
      [-48, -41, 'Black Farm'],
      [9, -39, 'Oak Ridge'],
      [44, -6, 'Ice Hill'],
    ],
    dispatch: [
      8,
      -13,
      'The wheelwright',
      'An old wheelwright is trying to save a stranded wagon. Give him time.',
    ],
  },
  {
    name: 'Orsha',
    title: 'No bells left',
    chapter: 'Retreat',
    region: 'Dnieper crossing',
    xy: [247, 365],
    text: 'The last stone bridges stand between the regiment and the river road. A company sent ahead at dawn has returned without its colours.',
    columns: [
      [256, 2, 0],
      [292, 1, 0],
      [348, 0, 0],
      [390, 2, 0],
      [425, 1, 0],
    ],
    weather: 'Whiteout',
    landscape: 2,
    bridges: [-28, 4, 34],
    width: 2.57,
    forts: [0, 1],
    hills: [
      [-21, -8, 'West Battery'],
      [19, -8, 'Stone Battery'],
      [-46, -6, 'Chapel Rise'],
      [-26, -38, 'The Teeth'],
      [30, -41, 'Bell Hill'],
    ],
    dispatch: [
      -6,
      -14,
      'The missing colours',
      'Recover the regimental eagle before the hollow officers reach it.',
    ],
  },
  {
    name: 'Berezina',
    title: 'The last bridge',
    chapter: 'Retreat',
    region: 'The far bank',
    xy: [102, 270],
    text: 'A single bridge remains open to wagon traffic. The crossing must remain secure until the last lamp reaches the far bank.',
    columns: [
      [276, 1, 0],
      [324, 0, 0],
      [392, 2, 0],
      [432, 0, 0],
      [504, 1, 0],
    ],
    weather: 'Snowfall',
    landscape: 2,
    bridges: [-35, -1, 33],
    width: 2.72,
    forts: [0, 1],
    hills: [
      [-21, -8, 'West Bastion'],
      [22, -8, 'East Bastion'],
      [-45, -41, 'Star Hill'],
      [6, -42, 'The Crown'],
      [47, -8, 'The Last Rise'],
    ],
    dispatch: [
      4,
      -13,
      'The ferryman',
      'Bring the ferryman and his family to the convoy. They are the last villagers on this bank.',
    ],
  },
];
export const marchLength = russianStages.length;
export const mapOffset = 3;
export const grandOffset = mapOffset + marchLength;
export const grandBook = assembleStages(russianStages);
// Preserve the original twelve save slots, camp titles and campaign economics.
// Both ways into 1812 use the same dispatch, pressure, roads and landmarks.
export const roadBook = russianStages.map((stage, i): MarchStage => {
  const { field, weather, bridges, width, columns, rival } = grandBook[russianStart + i];
  return { ...stage, field, weather, bridges, width, columns, rival };
});
export const allStages = [...roadBook, ...grandBook];
// Authored fields are appended after the immutable built-in atlas.
export const customOffset = grandOffset + grandBook.length;
export const workshop: { edition: string; album?: Album; stages: MarchStage[] } = { edition: '', stages: [] };
export const scene = (map: number) => allStages[map - mapOffset];
export const campaignLength = (c: Campaign) =>
  c.route?.custom
    ? workshop.stages.length
    : c.route?.grand
      ? itinerary(c).grandLength
      : c.route
        ? marchLength
        : 7;
export const rosterBook = (c: Campaign) =>
  c.route?.custom
    ? workshop.stages
    : c.route?.grand
      ? itinerary(c).fields.map((f) => grandBook[f.mapId])
      : roadBook;
export const campaignTitle = (c: Campaign) =>
  c.route?.custom
    ? workshop.album!.name
    : c.route?.grand
      ? itinerary(c).solo
        ? itinerary(c).chapters[0].name
        : 'Grand Campaign'
      : c.route
        ? 'The Russian campaign'
        : 'Seven nights';
export const beforeRussia = outbreak - 4;
export type Trial = 'standard' | 'isolated' | 'blackout';
export const trials = {
  standard: { name: 'Campaign', desc: 'Defend the convoy and earn four honours.' },
  isolated: {
    name: 'Cut off',
    desc: 'Guard difficulty. No purchases, new troops or field works after battle begins.',
  },
  blackout: { name: 'Long night', desc: 'Guard difficulty. Freezing fog, no Surge and no Rally.' },
};
export type Route = {
  custom?: string;
  posting?: number;
  alternate?: number;
  relief?: number[];
  grand?: true;
  itinerary?: string;
  mobilised?: boolean;
  scores: Record<string, number>;
  replay?: { day: number; trial: Trial };
};
export type Seals = { difficulty: Difficulty; honours: number; bonus: number; trial: Trial };
export const stageDay = (c: Campaign) => c.route?.replay?.day ?? c.night;
export const stageAt = (day: number, c?: Campaign) =>
  c?.route?.custom
    ? workshop.stages[(day - 1) % workshop.stages.length]
    : c?.route?.grand
      ? grandBook[itinerary(c).dispatchAt(day).mapId]
      : roadBook[(day - 1) % marchLength];
// Legacy tactical timings use days 1–3 for living armies and 4 for the rising.
// Never use the full calendar as an unbounded difficulty multiplier.
export const phase = (c: Campaign, day = stageDay(c)) =>
  c.route?.custom
    ? [3, 4, 5, 9, 12][stageAt(day, c).design!.terror]
    : !c.route?.grand
      ? day
      : itinerary(c).late
        ? Math.min(14, 8 + day)
        : day < itinerary(c).outbreak
          ? Math.min(3, day)
          : Math.min(14, day - itinerary(c).outbreak + 4);
export const stageOf = (c: Campaign) => (c.route ? stageAt(stageDay(c), c) : undefined);
export const inTrial = (c: Campaign, trial: Trial) => c.route?.replay?.trial === trial;
export const routeKey = (day: number, difficulty: Difficulty, trial: Trial = 'standard') =>
  day + '-' + (trial === 'standard' ? difficulty : trial);
export const seals = (c: Campaign, day: number, difficulty: Difficulty, trial: Trial = 'standard') =>
  c.route?.scores[routeKey(day, difficulty, trial)] ?? 0;
export const bits = (n: number) =>
  Number(!!(n & 1)) + Number(!!(n & 2)) + Number(!!(n & 4)) + Number(!!(n & 8));
export const honours = [
  'Win the battle',
  'No convoy breaches',
  'Complete the optional mission',
  'Under 10% casualties',
];
export const tiers: Difficulty[] = ['story', 'regular', 'guard', 'imperial'];
export function best(c: Campaign, day: number) {
  return Math.max(...tiers.map((t) => bits(seals(c, day, t))));
}
export function honoursCount(c: Campaign) {
  return Object.values(c.route?.scores ?? {}).reduce((sum, n) => sum + bits(n), 0);
}
export const maxHonours = marchLength * (4 * tiers.length + 2);
export function canEnter(c: Campaign, day: number, difficulty: Difficulty, trial: Trial) {
  if (
    !c.route ||
    c.route.replay ||
    c.status !== 'camp' ||
    day < 1 ||
    day > Math.min(c.night, campaignLength(c)) ||
    !Number.isInteger(day) ||
    !tiers.includes(difficulty) ||
    !Object.hasOwn(trials, trial)
  )
    return false;
  if (day < c.night && c.history[day - 1]?.won === false) return false;
  if (trial !== 'standard') return day < c.night && best(c, day) >= (trial === 'isolated' ? 2 : 3);
  return difficulty !== 'imperial' || best(c, day) >= 3;
}
export function recordHonours(
  c: Campaign,
  won: boolean,
  breach: number,
  secured: boolean,
  casualties: number,
  strength: number,
): Seals | undefined {
  if (!c.route || stageDay(c) > campaignLength(c)) return;
  const trial = c.route.replay?.trial ?? 'standard',
    key = routeKey(stageDay(c), c.difficulty, trial);
  const prior = c.route.scores[key] ?? 0;
  const marks = won
    ? trial !== 'standard'
      ? 1
      : 1 + (!breach ? 2 : 0) + (secured ? 4 : 0) + (casualties * 10 < strength ? 8 : 0)
    : 0;
  const bonus = bits(marks & ~prior) * (trial === 'standard' ? 6 : 30);
  if (marks) c.route.scores[key] = prior | marks;
  return { difficulty: c.difficulty, honours: marks, bonus, trial };
}
export function validRoute(c: Campaign) {
  if (c.route === undefined) return true;
  if (
    c.route.itinerary !== undefined &&
    (!c.route.grand ||
      c.route.custom !== undefined ||
      (c.route.itinerary !== 'europe' && (!isCountry(c.route.itinerary) || c.night > campaignLength(c))))
  )
    return false;
  if (
    c.route.custom !== undefined &&
    (!c.route.grand ||
      !workshop.edition ||
      c.route.custom !== workshop.edition ||
      c.night > workshop.stages.length)
  )
    return false;
  if (
    c.route.posting !== undefined &&
    (!Number.isInteger(c.route.posting) || c.route.posting < 0 || c.route.posting > 2)
  )
    return false;
  if (
    c.route.alternate !== undefined &&
    (c.route.custom || c.route.alternate !== c.night || !Number.isSafeInteger(c.route.alternate))
  )
    return false;
  const relief = c.route.relief;
  if (
    relief !== undefined &&
    (!Array.isArray(relief) ||
      relief.length > 2 ||
      new Set(relief).size !== relief.length ||
      relief.some((i) => !Number.isInteger(i) || i < 0 || i >= c.companies.length))
  )
    return false;
  if (c.route?.grand !== undefined && c.route.grand !== true) return false;
  if (c.route?.mobilised !== undefined && typeof c.route.mobilised !== 'boolean') return false;
  const scores = c.route?.scores;
  if (!scores || typeof scores !== 'object' || Array.isArray(scores) || c.route.replay !== undefined)
    return false;
  return Object.entries(scores).every(([key, n]) => {
    const [day, k] = key.split('-');
    return (
      Number(day) >= 1 &&
      Number(day) <= Math.min(c.history.length, campaignLength(c)) &&
      Number.isInteger(+day) &&
      c.history[+day - 1]?.won &&
      key === Number(day) + '-' + k &&
      Number.isInteger(n) &&
      (n & 1) === 1 &&
      n > 0 &&
      (tiers.includes(k as Difficulty) ? n <= 15 : (k === 'isolated' || k === 'blackout') && n === 1)
    );
  });
}
