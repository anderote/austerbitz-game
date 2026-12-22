import { purchase } from './baggage';
import { paceOf, battery, mounted } from './units';
import type { Campaign, Company } from './regiment';

export const kitList = {
  armour: {
    name: 'Armour',
    icon: 'shield',
    tiers: [
      { name: 'Wool greatcoats', cost: 0, desc: 'Regulation kit.' },
      { name: 'Light armour', cost: 18, desc: 'Take 16% less damage in a crowd.' },
      { name: 'Guard cuirasses', cost: 29, desc: 'Take 32% less damage. March 9% slower.' },
    ],
  },
  muskets: {
    name: 'Arms',
    icon: 'star',
    tiers: [
      { name: 'Service muskets', cost: 0, desc: 'Government issue.' },
      { name: 'Refined muskets', cost: 20, desc: '+13% volley power.' },
      { name: 'Guard muskets', cost: 32, desc: '+26% damage and 1.5m extra reach.' },
      { name: 'Rifle muskets', cost: 44, desc: '+33% damage, +3m sight and +5 accuracy.' },
      { name: 'Breechloaders', cost: 64, desc: '+38% damage, +3m sight, 20% shorter firing cycle.' },
      {
        name: 'Cartridge rifles',
        cost: 86,
        desc: '+44% damage, +4m sight, 36% shorter cycle and +8 accuracy.',
      },
    ],
  },
  bayonets: {
    name: 'Bayonets',
    icon: 'lance',
    tiers: [
      { name: 'None', cost: 0, desc: 'Standard close combat.' },
      { name: 'Company bayonets', cost: 12, desc: '+25% close combat damage.' },
      { name: 'Guard bayonets', cost: 24, desc: '+50% close combat damage and a faster recovery.' },
    ],
  },
  boots: {
    name: 'Footwear',
    icon: 'light',
    tiers: [
      { name: 'Marching shoes', cost: 0, desc: 'Government issue.' },
      { name: 'Winter boots', cost: 12, desc: '+15% movement speed.' },
      { name: 'Scout boots', cost: 19, desc: '+30% movement speed. Faster recovery from panic.' },
    ],
  },
  torches: {
    name: 'Torches',
    icon: 'fire',
    tiers: [
      { name: 'No torches', cost: 0, desc: 'Not issued.' },
      { name: 'Company torches', cost: 8, desc: '12 m base range. Research Torches to throw farther and burn hotter.' },
    ],
  },
  coats: {
    name: 'Winter kit',
    icon: 'snow',
    tiers: [
      { name: 'Linen blankets', cost: 0, desc: 'Camp issue.' },
      {
        name: 'Lined cloaks',
        cost: 14,
        desc: '+6 starting morale, half the visibility penalty in bad weather.',
      },
      { name: 'Winter capes', cost: 20, desc: '+12 starting morale and no weather penalty.' },
    ],
  },
};
export type KitKey = keyof typeof kitList;
export const kitKeys = Object.keys(kitList) as KitKey[];
export const issue = (): Record<KitKey, number> => ({
  armour: 0,
  muskets: 0,
  boots: 0,
  coats: 0,
  torches: 0,
  bayonets: 0,
});
export function fits(co: Pick<Company, 'arm'>, k: KitKey) {
  if (k === 'torches') return !battery(co.arm) && !mounted(co.arm);
  if (k === 'bayonets') return !battery(co.arm);
  if (k === 'muskets') return !mounted(co.arm);
  return true;
}
export function equipmentName(co: Company, k: KitKey, tier: number) {
  if (k === 'bayonets' && mounted(co.arm)) return ['Service steel', 'Regimental steel', 'Guard steel'][tier];
  if (k === 'muskets' && battery(co.arm))
    return [
      'Garrison issue',
      'Trained battery',
      'Field battery',
      'Veteran battery',
      'Imperial battery',
      'Grand battery',
    ][tier];
  return kitList[k].tiers[tier].name;
}
// Old saves and the model wardrobe store named issue patterns. Fine levels sit
// between those patterns so a veteran keeps every improvement already bought.
export const stepsPerIssue = { armour: 6, muskets: 4, bayonets: 5, boots: 5, coats: 4, torches: 1 } satisfies Record<
  KitKey,
  number
>;
export const gearCap = (k: KitKey) => (kitList[k].tiers.length - 1) * stepsPerIssue[k];
export const gearLevel = (co: Company, k: KitKey) =>
  (co.gear[k] ?? 0) * stepsPerIssue[k] + (co.fittings?.[k] ?? 0);
export const quality = (co: Company, k: KitKey) => gearLevel(co, k) / stepsPerIssue[k];
export function validFittings(co: Company) {
  const f = co.fittings;
  return (
    f === undefined ||
    (!!f &&
      typeof f === 'object' &&
      !Array.isArray(f) &&
      Object.entries(f).every(([name, v]) => {
        const k = name as KitKey;
        return (
          kitKeys.includes(k) &&
          fits(co, k) &&
          Number.isInteger(v) &&
          v >= 0 &&
          v < stepsPerIssue[k] &&
          gearLevel(co, k) <= gearCap(k)
        );
      }))
  );
}
function setLevel(co: Company, k: KitKey, level: number) {
  const step = stepsPerIssue[k],
    rest = level % step;
  co.gear[k] = Math.floor(level / step);
  if (rest) (co.fittings ??= {})[k] = rest;
  else if (co.fittings) delete co.fittings[k];
}
export function issuePrice(c: Campaign, k: KitKey, level: number) {
  const step = stepsPerIssue[k];
  const cost = kitList[k].tiers[Math.ceil(level / step)].cost;
  if (step === 1) return cost;
  const index = (level - 1) % step;
  // Short campaigns retain their original budgets. Full campaigns spread the
  // investment over many fields and increase costs toward a new pattern.
  if (c.route?.grand && !c.route.custom && (!c.route.itinerary || c.route.itinerary === 'europe'))
    return Math.ceil(cost * (0.49 + 0.085 * index));
  return Math.round(((index + 1) * cost) / step) - Math.round((index * cost) / step);
}
export function priceTo(c: Campaign, co: Company, k: KitKey, target: number) {
  let sum = 0;
  for (let n = gearLevel(co, k) + 1; n <= target; n++) sum += issuePrice(c, k, n);
  return sum;
}
export function requisition(
  c: Campaign,
  companies: readonly number[],
  keys: readonly KitKey[],
  pattern = false,
) {
  const lines: { id: number; k: KitKey; level: number; cost: number }[] = [];
  let cost = 0;
  for (const id of new Set(companies)) {
    const co = c.companies[id];
    if (!co) continue;
    for (const k of new Set(keys)) {
      if (!kitKeys.includes(k) || !fits(co, k)) continue;
      const current = gearLevel(co, k);
      if (current >= gearCap(k)) continue;
      const level = pattern ? ((co.gear[k] ?? 0) + 1) * stepsPerIssue[k] : current + 1;
      const amount = priceTo(c, co, k, level);
      lines.push({ id, k, level, cost: amount });
      cost += amount;
    }
  }
  return { cost, lines };
}
export function issueOrder(
  c: Campaign,
  companies: readonly number[],
  keys: readonly KitKey[],
  pattern = false,
) {
  const order = requisition(c, companies, keys, pattern);
  if (c.status !== 'camp' || !order.lines.length || order.cost > c.stores) return false;
  c.stores -= order.cost;
  for (const item of order.lines) setLevel(c.companies[item.id], item.k, item.level);
  return true;
}
export function supply(c: Campaign, i: number, k: KitKey) {
  return issueOrder(c, [i], [k], true);
}
// A bulk order sets a minimum standard. Companies already at that standard
// or better keep their gear and never pay twice. Each missing tier is priced.
export function quoteKit(c: Campaign, indices: number[], k: KitKey, goal?: number) {
  const members = [...new Set(indices)].filter(
    (i) => c.companies[i] && kitKeys.includes(k) && fits(c.companies[i], k),
  );
  if (!members.length) return;
  const tiers = kitList[k].tiers;
  const floor = Math.min(...members.map((i) => c.companies[i].gear[k] ?? 0));
  const tier =
    goal !== undefined && Number.isInteger(goal) && goal > floor && goal < tiers.length
      ? goal
      : Math.min(floor + 1, tiers.length - 1);
  const ids = members.filter((i) => (c.companies[i].gear[k] ?? 0) < tier);
  let cost = 0;
  for (const id of ids) {
    cost += priceTo(c, c.companies[id], k, tier * stepsPerIssue[k]);
  }
  return { ids, members, tier, floor, cost };
}

export function supplyGroup(c: Campaign, indices: number[], k: KitKey, tier: number) {
  if (c.status !== 'camp') return false;
  const quote = quoteKit(c, indices, k, tier);
  if (!quote || quote.tier !== tier || !quote.ids.length || quote.cost > c.stores) return false;
  c.stores -= quote.cost;
  for (const i of quote.ids) setLevel(c.companies[i], k, tier * stepsPerIssue[k]);
  return true;
}
export const hospitals = [
  { name: 'Dressing station', survival: 0, beds: 0, cost: 0 },
  { name: 'Field hospital', survival: 0.08, beds: 3, cost: 32 },
  { name: 'Surgical tents', survival: 0.16, beds: 7, cost: 55 },
  { name: 'Regimental hospital', survival: 0.24, beds: 14, cost: 78 },
];
export function expand(c: Campaign) {
  if (c.baggage) return purchase(c, 'ward');
  const next = hospitals[c.hospital + 1];
  if (!next || c.status !== 'camp' || next.cost > c.stores) return false;
  c.stores -= next.cost;
  c.hospital++;
  return true;
}
export const standards = {
  eagle: { name: 'Imperial eagle', desc: '+0.5 morale per second nearby.', ribbons: 0, color: 0x254fa9 },
  dawn: { name: 'Dawn star', desc: 'Nearby companies gain 2m of sight.', ribbons: 1, color: 0x178772 },
  lion: { name: 'Golden lion', desc: 'Nearby companies resist 10% of damage.', ribbons: 2, color: 0xec9627 },
  wing: {
    name: 'Silver wings',
    desc: 'Nearby companies march 15% faster.',
    ribbons: Infinity,
    color: 0x6543b5,
  },
  cross: {
    name: 'White cross',
    desc: '+7 points to the chance of surviving wounds nearby.',
    ribbons: Infinity,
    color: 0x962134,
  },
  sun: {
    name: 'Sun of victory',
    desc: 'Nearby companies deal 10% more damage.',
    ribbons: Infinity,
    color: 0x153844,
  },
  veteran: {
    name: 'Laurel wreath',
    desc: 'Nearby companies recover 8% faster after a volley.',
    ribbons: 3,
    color: 0x75224a,
  },
};
export type Standard = keyof typeof standards;
export const standardKeys = Object.keys(standards) as Standard[];
export const bannerPrice: Record<Standard, number> = {
  eagle: 0,
  dawn: 16,
  lion: 23,
  veteran: 29,
  wing: 24,
  cross: 30,
  sun: 36,
};
export const owns = (co: Company, k: Standard) =>
  co.standard === k || co.ribbons >= standards[k].ribbons || !!co.banners?.includes(k);
// Some early saves held only the currently raised standard.
function rememberStandard(co: Company) {
  if (co.ribbons < standards[co.standard].ribbons && !co.banners?.includes(co.standard))
    (co.banners ??= []).push(co.standard);
}
export function buyBanner(c: Campaign, i: number, k: Standard) {
  const co = c.companies[i];
  if (c.status !== 'camp' || !co || !standardKeys.includes(k) || owns(co, k) || c.stores < bannerPrice[k])
    return false;
  c.stores -= bannerPrice[k];
  (co.banners ??= []).push(k);
  rememberStandard(co);
  co.standard = k;
  return true;
}
export function raise(c: Campaign, i: number, k: Standard) {
  const co = c.companies[i];
  if (!co || c.status !== 'camp' || !standardKeys.includes(k) || !owns(co, k)) return false;
  rememberStandard(co);
  co.standard = k;
  return true;
}
export function bannerOrder(c: Campaign, ids: number[], key: Standard) {
  if (!standardKeys.includes(key)) return;
  const changes = [...new Set(ids)].filter((i) => c.companies[i] && c.companies[i].standard !== key);
  const buyers = changes.filter((i) => !owns(c.companies[i], key));
  return { changes, buyers, cost: buyers.length * bannerPrice[key] };
}
export function issueBanners(c: Campaign, ids: number[], key: Standard) {
  const q = bannerOrder(c, ids, key);
  if (c.status !== 'camp' || !q?.changes.length || q.cost > c.stores) return false;
  for (const i of q.changes) {
    if (owns(c.companies[i], key)) raise(c, i, key);
    else buyBanner(c, i, key);
  }
  return true;
}
export const stride = (co: Company) =>
  paceOf(co.arm) * (1 + 0.15 * quality(co, 'boots')) * (1 - 0.09 * Math.max(0, quality(co, 'armour') - 1));
const power = [1, 1.13, 1.26, 1.33, 1.38, 1.44],
  reach = [0, 0, 1.5, 3, 3, 4],
  interval = [1, 1, 1, 1, 0.8, 0.64],
  accuracy = [0, 0, 0, 0.05, 0.05, 0.08];
export function rating(n: number, values: number[]) {
  const i = Math.floor(n),
    weight = n - i;
  return weight ? values[i] + (values[i + 1] - values[i]) * weight : values[i];
}
export const volleyPower = (co: Company) => rating(quality(co, 'muskets'), power);
export const extraReach = (co: Company) => rating(quality(co, 'muskets'), reach);
export const fireInterval = (co: Company) => rating(quality(co, 'muskets'), interval);
export const extraAccuracy = (co: Company) => rating(quality(co, 'muskets'), accuracy);
export function benefits(k: KitKey, level: number) {
  const v = level / stepsPerIssue[k],
    n = (q: number) => Math.round(100 * q) / 100;
  const lines: string[] = [];
  if (k === 'torches') return kitList.torches.tiers[level].desc;
  if (!level) return 'Standard issue';
  switch (k) {
    case 'armour':
      lines.push('−' + n(v * 16) + '% damage taken');
      if (v > 1) lines.push('−' + n((v - 1) * 9) + '% pace');
      break;
    case 'boots':
      lines.push('+' + n(v * 15) + '% pace');
      if (v > 1) lines.push('−' + n((v - 1) * 2) + ' s to rally');
      break;
    case 'coats':
      lines.push('+' + n(v * 6) + ' starting morale', '−' + n(v * 50) + '% weather penalty');
      break;
    case 'bayonets':
      lines.push('+' + n(v * 25) + '% melee power');
      if (v > 1) lines.push('−' + n((v - 1) * 0.19) + ' s melee recovery');
      break;
    case 'muskets': {
      lines.push('+' + n((rating(v, power) - 1) * 100) + '% power');
      const r = rating(v, reach),
        a = rating(v, accuracy),
        t = rating(v, interval);
      if (r) lines.push('+' + n(r) + ' m reach');
      if (a) lines.push('+' + n(a * 100) + ' accuracy');
      if (t < 1) lines.push('−' + n((1 - t) * 100) + '% base cycle');
    }
  }
  return lines.join(' · ');
}
export const commandRadius = 16;
export const commandTeam = [
  'officer',
  'sergeant',
  'drummer',
  'fifer',
  'bearer',
  'medic',
  'sapper',
] as const;
export const positions = {
  officer: { icon: 'crown', limit: 1, xp: 12, cost: 0 },
  sergeant: { icon: 'guard', limit: 2, xp: 10, cost: 0 },
  bearer: { icon: 'flag', limit: 1, xp: 6, cost: 0 },
  drummer: { icon: 'drum', limit: 2, xp: 0, cost: 8 },
  fifer: { icon: 'horn', limit: 2, xp: 0, cost: 8 },
  medic: { icon: 'medic', limit: 2, xp: 0, cost: 12 },
  sapper: { icon: 'hammer', limit: 2, xp: 0, cost: 8 },
};
export type Post = keyof typeof positions;
// These prices add a new named recruit. Appointments in camp instead draw
// on the service records of existing men (and their earned XP).
export const staffPrice: Record<Post, number> = {
  officer: 24,
  sergeant: 14,
  drummer: 10,
  fifer: 10,
  bearer: 12,
  medic: 16,
  sapper: 11,
};

export const crests: Record<Standard, string[]> = {
  wing: [
    '........#',
    '......###',
    '....#####',
    '..######.',
    '.###.....',
    '#######..',
    '###......',
    '#####....',
    '#........',
  ],
  cross: [
    '...###...',
    '...###...',
    '...###...',
    '#########',
    '#########',
    '#########',
    '...###...',
    '...###...',
    '...###...',
  ],
  sun: [
    '....#....',
    '.#..#..#.',
    '..#####..',
    '..#####..',
    '#########',
    '..#####..',
    '..#####..',
    '.#..#..#.',
    '....#....',
  ],
  eagle: [
    '#.......#',
    '##..##.##',
    '###.#.###',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
    '..#####..',
    '...#.#...',
  ],
  dawn: [
    '....#....',
    '.#..#..#.',
    '..#.#.#..',
    '...###...',
    '#########',
    '...###...',
    '..#.#.#..',
    '.#..#..#.',
    '....#....',
  ],
  lion: [
    '.#.#..#..',
    '.######..',
    '...###..#',
    '#..###..#',
    '.#####.#.',
    '#..####..',
    '....##...',
    '...###...',
    '..##.##..',
  ],
  veteran: [
    '....#....',
    '.#.###.#.',
    '##..#..##',
    '#.#...#.#',
    '.##...##.',
    '..##.##..',
    '.#######.',
    '....#....',
    '...#.#...',
  ],
};
