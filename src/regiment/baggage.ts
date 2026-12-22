import {
  desks,
  deskCost,
  filled,
  offer,
  specialists,
  trained,
  validAppointments,
  type Appointments,
} from './attaches';
import { inheritedBeds, validCare, wardOrders, type Care, type WardOrder } from './care';
import { detached } from './field-support';
import { campaignLength } from './road';
import {
  settings,
  setting,
  type Setting,
  findStudy,
  researchBook,
  researchPoints,
  studied,
  validResearch,
  type Research,
} from './studies';
import { trophies, saleQuote, honoursIncome } from './spoils';
import type { AfterAction, Campaign } from './regiment';
import { commissioned } from './commissions';
import { battery, mounted } from './units';

// The train is part of a campaign save. Crowns still pay the men and the
// engineers at the front. Supplies buy equipment that marches to the next map.
import { allowance, closing, rule, receipts, fieldMorale, fieldPace, theatreKey } from './column';
export const stations = {
  ward: 'Field hospital',
  wagons: 'Baggage train',
  billets: 'Barracks',
  forge: 'Field workshop',
  guard: 'Guardhouse',
  west: 'West breastwork',
  east: 'East breastwork',
};
export type Station = keyof typeof stations;
export const details = [
  'guides',
  'pioneers',
  'ambulances',
  'water',
  'teamsters',
  'musicians',
  'wrights',
] as const;
export type Detail = (typeof details)[number];
export const isDetail = (k: unknown): k is Detail => details.some((d) => d === k);
export const campLimit = 50;
const firstTier = 20;
// Common denominator for the first 19 and subsequent 30 steps.
export const awardShares = (firstTier - 1) * (campLimit - firstTier);
const facilities = [
  'academy',
  'market',
  'recovery',
  'gabions',
  'bell',
  'shelter',
  'palisade',
  'remounts',
  'mess',
  'wheels',
  'laundry',
  'dispensary',
] as const;
const designs = {
  water: {
    name: 'Water carriers',
    site: 'wagons',
    cost: [14, 30, 61, 98],
    icon: 'water',
  },
  teamsters: {
    name: 'Reserve teamsters',
    site: 'wagons',
    cost: [18, 40, 74, 128],
    icon: 'teamsters',
  },
  musicians: {
    name: 'Marching band',
    site: 'billets',
    cost: [16, 37, 72, 116],
    icon: 'musicians',
  },
  wrights: {
    name: 'Repair party',
    site: 'billets',
    cost: [20, 43, 82, 136],
    icon: 'wrights',
  },
  gabions: {
    name: 'Gabion yard',
    site: 'guard',
    cost: [13, 24, 39, 61],
    icon: 'gabions',
  },
  bell: {
    name: 'Alarm belfry',
    site: 'guard',
    cost: [18, 34, 58, 89],
    icon: 'bell',
  },
  shelter: {
    name: 'Covered storehouses',
    site: 'wagons',
    cost: [15, 28, 44, 70],
    icon: 'shelter',
  },
  palisade: {
    name: 'Timber palisade',
    site: 'guard',
    cost: [16, 30, 51, 82],
    icon: 'palisade',
  },
  remounts: {
    name: 'Remount paddocks',
    site: 'billets',
    cost: [16, 29, 48, 73],
    icon: 'remounts',
  },
  mess: {
    name: 'Regimental mess',
    site: 'billets',
    cost: [20, 35, 59, 88],
    icon: 'mess',
  },
  wheels: {
    name: 'Wheelwright’s shop',
    site: 'wagons',
    cost: [12, 27, 45, 72],
    icon: 'wheels',
  },
  laundry: {
    name: 'Laundry yard',
    site: 'ward',
    cost: [14, 26, 43, 64],
    icon: 'laundry',
  },
  dispensary: {
    name: 'Dispensary',
    site: 'ward',
    cost: [15, 32, 54, 87],
    icon: 'dispensary',
  },
  academy: {
    name: 'Staff college',
    site: 'billets',
    icon: 'academy',
    cost: [32, 64, 108, 165],
  },
  market: {
    name: 'Sutlers’ stalls',
    site: 'wagons',
    icon: 'market',
    cost: [23, 41, 68, 104],
  },
  recovery: {
    name: 'Convalescent garden',
    site: 'ward',
    icon: 'recovery',
    cost: [18, 31, 56, 82],
  },
  guides: {
    name: 'Guide patrol',
    site: 'billets',
    icon: 'guides',
    cost: [18, 44, 92, 155],
  },
  pioneers: {
    name: 'Pioneer train',
    site: 'forge',
    icon: 'pioneers',
    cost: [24, 56, 105, 168],
  },
  ambulances: {
    name: 'Mobile infirmary',
    site: 'ward',
    icon: 'ambulances',
    cost: [22, 52, 98, 160],
  },
  wagons: {
    name: 'Supply wagons',
    site: 'wagons',
    icon: 'wagon',
    cost: [20, 32, 46, 65, 90],
  },
  school: {
    name: 'Drill ground',
    site: 'billets',
    icon: 'barracks',
    cost: [14, 28, 46, 72, 112],
  },
  reserve: {
    name: 'Replacement depot',
    site: 'billets',
    icon: 'guard',
    cost: [17, 25, 36, 50, 70, 93, 124],
  },
  billets: {
    name: 'Travelling barracks',
    site: 'billets',
    icon: 'barracks',
    cost: [13, 17, 21, 25, 29, 33, 37, 41],
  },
  kitchen: {
    name: 'Field kitchens',
    site: 'wagons',
    icon: 'kitchen',
    cost: [14, 25, 38, 58, 80, 109],
  },
  forge: {
    name: 'Field workshop',
    site: 'forge',
    icon: 'forge',
    cost: [24, 37, 56, 78, 105, 138],
  },
  ward: {
    name: 'Hospital tents',
    site: 'ward',
    icon: 'ward',
    cost: [22, 36, 54],
  },
  beds: {
    name: 'Hospital beds',
    site: 'ward',
    icon: 'bed',
    cost: [10, 16, 24, 36, 50, 69],
  },
  bearers: {
    name: 'Stretcher teams',
    site: 'ward',
    icon: 'stretcher',
    cost: [10, 16, 24, 36, 50, 69],
  },
  surgeons: {
    name: 'Surgical staff',
    site: 'ward',
    icon: 'surgeon',
    cost: [16, 25, 38, 52, 70],
  },
  guard: {
    name: 'Guardhouse',
    site: 'guard',
    icon: 'guard',
    cost: [19, 32, 48, 65, 87, 113, 142],
  },
  walls: {
    name: 'Breastworks',
    site: 'west',
    icon: 'walls',
    cost: [15, 24, 37, 53, 74, 99, 130],
  },
} as const;
export type Project = keyof typeof designs;
export const projects = Object.keys(designs) as Project[];
// The original price tables also describe how many distinct models fit in
// each part of camp. Intermediate levels improve the site without cloning it.
export const improvements = Object.fromEntries(
  projects.map((k) => {
    const d = designs[k],
      first = d.cost[0],
      last = d.cost[d.cost.length - 1];
    const cost = Array.from({ length: campLimit }, (_, i) =>
      i < firstTier
        ? first + Math.round((last - first) * Math.pow(i / (firstTier - 1), 1.2))
        : last + Math.round((last * (i + 1 - firstTier)) / 40),
    );
    return [k, { ...d, cost }];
  }),
) as { [K in Project]: Omit<(typeof designs)[K], 'cost'> & { cost: number[] } };
const maximum: Partial<Record<Project, number>> = {
  ward: 5,
  surgeons: 6,
  bearers: 9,
  beds: 10,
  kitchen: 10,
  school: 9,
  forge: 9,
  wagons: 9,
  billets: 12,
  guard: 11,
  walls: 11,
  reserve: 11,
};
const imperial: Partial<Record<Project, number>> = {
  wagons: 26,
  billets: 24,
  reserve: 27,
  guard: 20,
  walls: 24,
  ward: 6,
  surgeons: 7,
  bearers: 15,
  beds: 24,
  kitchen: 18,
  school: 14,
  academy: 15,
  forge: 14,
  market: 16,
  recovery: 16,
  shelter: 18,
  palisade: 18,
  pioneers: 10,
  laundry: 9,
  gabions: 11,
  remounts: 13,
};
const top = (k: Project) => imperial[k] ?? 11;
const established = (k: Project) => maximum[k] ?? 8;
export const projectPower = (k: Project, level: number) =>
  !level
    ? 0
    : level <= firstTier
      ? 1 + ((level - 1) * (established(k) - 1)) / (firstTier - 1)
      : established(k) + ((level - firstTier) * (top(k) - established(k))) / (campLimit - firstTier);
export const towerCount = (level: number) => (level >= 15 ? 5 : level >= 7 ? 3 : level ? 1 : 0);
export const guardFloors = (level: number) => level >= 40 ? 4 : level >= 25 ? 3 : level >= 10 ? 2 : level ? 1 : 0;
export const guardFiles = (level: number) => level ? Math.min(12, 4 + Math.floor((level - 1) / 6)) : 0;
export const towerRange = (power: number) => 24 + 3 * power;
export const levelForPower = (k: Project, value: number) => {
  for (let n = 0; n <= campLimit; n++) if (projectPower(k, n) >= value) return n;
  return campLimit;
};
export const visualRank = (c: Campaign, k: Project) => {
  const n = Math.min(firstTier, c.baggage?.rank[k] ?? 0);
  return n && standing(c, designs[k].site)
    ? 1 + Math.floor(((n - 1) * (designs[k].cost.length - 1)) / (firstTier - 1))
    : 0;
};
export const campRanks = (c: Campaign, visual = false) =>
  Object.fromEntries(
    projects.map((k) => [k, visual ? visualRank(c, k) : projectPower(k, c.baggage?.rank[k] ?? 0)]),
  ) as Baggage['rank'];
export const tentCount = (c: Campaign) =>
  c.baggage ? 1 + Math.floor(projectPower('ward', c.hospital)) : 1 + c.hospital;
export const wardPower = (c: Campaign) => (c.baggage ? activeRank(c, 'ward') : c.hospital);

export const depots = Object.keys(stations) as Station[];
export const rations = {
  lean: { name: 'Half', text: 'Half cost, −8 morale and 6% slower movement.' },
  normal: { name: 'Regular', text: 'Full strength at the usual cost.' },
  hearty: { name: 'Extra', text: 'Double cost, +8 morale and 6% faster movement.' },
};
export type Ration = keyof typeof rations;
export type Baggage = {
  scale?: number;
  drillCredit?: number;
  honourCredit?: number;
  fractions?: Partial<Record<Project, number>>;
  care?: Care;
  attaches?: Appointments;
  research?: Research;
  isolation?: number;
  detail?: Detail;
  supplies: number;
  ration: Ration;
  rank: Record<Project, number>;
  condition: Record<Station, number>;
  towers?: number[];
};
export type SupplyReport = {
  surplus?: number;
  research?: number;
  detail?: Detail;
  issued: number;
  earned: number;
  returned: number;
  destroyed: Station[];
  damaged: Station[];
};
export function newBaggage(hospital = 0): Baggage {
  return {
    scale: campLimit,
    care: { priority: 'regular' },
    supplies: 56,
    ration: 'normal',
    rank: Object.fromEntries(projects.map((k) => [k, k === 'ward' ? hospital : 0])) as Baggage['rank'],
    condition: Object.fromEntries(depots.map((k) => [k, 100])) as Baggage['condition'],
  };
}
export function equipTrain(c: Campaign) {
  if (c.route && !c.baggage) c.baggage = newBaggage(c.hospital);
  if (c.baggage) {
    c.baggage.rank.school ??= 0;
    for (const k of [...details, ...facilities]) c.baggage.rank[k] ??= 0;
    if (c.baggage.scale === firstTier) {
      const bank = c.baggage.fractions;
      if (bank) for (const k of projects) if (bank[k]) bank[k]! *= campLimit - firstTier;
      c.baggage.scale = campLimit;
    }
    if (c.baggage.scale === undefined) {
      for (const k of projects) c.baggage.rank[k] = levelForPower(k, c.baggage.rank[k]);
      c.hospital = c.baggage.rank.ward;
      c.baggage.scale = campLimit;
    }
    researchBook(c);
    c.baggage.care ??= { priority: 'regular', inherited: inheritedBeds(c) };
  }
  return c.baggage;
}
export function validBaggage(c: Campaign) {
  const t = c.baggage;
  return (
    t === undefined ||
    !!(
      c.route &&
      t &&
      (t.isolation === undefined ||
        (Number.isInteger(t.isolation) && t.isolation >= 0 && t.isolation <= 3)) &&
      Number.isInteger(t.supplies) &&
      t.supplies >= 0 &&
      validResearch(t.research, c.companies?.length ?? 0) &&
      validCare(c, t.care) &&
      validAppointments(t.attaches) &&
      (t.scale === undefined || t.scale === firstTier || t.scale === campLimit) &&
      [t.drillCredit, t.honourCredit].every(
        (v) => v === undefined || (Number.isInteger(v) && v >= 0 && v < 1000000),
      ) &&
      (t.fractions === undefined ||
        (t.fractions &&
          Object.entries(t.fractions).every(
            ([k, x]) =>
              Object.hasOwn(designs, k) &&
              Number.isInteger(x) &&
              x >= 0 &&
              x < (t.scale === firstTier ? firstTier - 1 : awardShares),
          ))) &&
      t.supplies <= 120 + 45 * top('wagons') + 30 * studied(c, 'packing') + 25 * (c.tech?.wagons ?? 0) &&
      typeof t.ration === 'string' &&
      Object.hasOwn(rations, t.ration) &&
      t.rank &&
      t.rank.ward === c.hospital &&
      (t.detail === undefined || (isDetail(t.detail) && t.rank[t.detail] > 0)) &&
      projects.every(
        (k) =>
          ((k === 'school' || isDetail(k) || facilities.some((f) => f === k)) && t.rank[k] === undefined) ||
          (Number.isInteger(t.rank[k]) && t.rank[k] >= 0 && t.rank[k] <= (t.scale ?? designs[k].cost.length)),
      ) &&
      t.condition &&
      (t.towers === undefined ||
        (Array.isArray(t.towers) &&
          t.towers.length <= 5 &&
          t.towers.every((hp) => Number.isInteger(hp) && hp >= 0 && hp <= 100))) &&
      depots.every((k) => Number.isInteger(t.condition[k]) && t.condition[k] >= 0 && t.condition[k] <= 100)
    )
  );
}
export const standing = (c: Campaign, k: Station) => !c.baggage || c.baggage.condition[k] > 0;
export const activeRank = (c: Campaign, k: Project) =>
  c.baggage && standing(c, improvements[k].site) ? projectPower(k, c.baggage.rank[k] ?? 0) : 0;
// Bank fractions of indivisible victory awards without rounding each victory. Preview
// calls never spend the balance and a destroyed site cannot collect it.
export function award(c: Campaign, k: Project, scale = 1, collect = false) {
  const b = c.baggage;
  if (!b || !activeRank(c, k)) return 0;
  const shares = Math.round(activeRank(c, k) * scale * awardShares) + (b.fractions?.[k] ?? 0);
  if (collect) {
    const rest = shares % awardShares;
    if (rest) (b.fractions ??= {})[k] = rest;
    else if (b.fractions) delete b.fractions[k];
  }
  return Math.floor(shares / awardShares);
}
export function exchangeColours(c: Campaign, indices: number[]) {
  if (!atCamp(c) || !indices.every((i) => Number.isSafeInteger(i) && i >= 0)) return 0;
  const flags = trophies(c),
    group = indices.map((i) => flags[i]);
  const pay = saleQuote(group);
  if (!pay || c.baggage!.supplies + pay.supplies > carrying(c)) return 0;
  group.forEach((f) => (f.exchanged = c.night));
  c.baggage!.supplies += pay.supplies;
  c.stores += pay.crowns;
  return pay.supplies;
}
export const carrying = (c: Campaign) =>
  120 + 30 * studied(c, 'packing') + Math.round(45 * activeRank(c, 'wagons')) + 25 * (c.tech.wagons ?? 0);
export const reservesAtCamp = (c: Campaign) =>
  !c.route
    ? 40
    : !standing(c, 'billets')
      ? 0
      : Math.min(allowance(c), 120 + Math.round(45 * activeRank(c, 'reserve')));
export const trainedSurgeons = (c: Campaign) =>
  0.03 * (trained(c, 'surgeon') + trained(c, 'faculty')) +
  (activeRank(c, 'surgeons') + (standing(c, 'ward') ? (c.tech.theatre ?? 0) : 0)) * 0.02;
export const carePlan = (c: Campaign, collect = false) => {
  const tents = wardPower(c),
    level = c.tech.hospital;
  const teams = activeRank(c, 'bearers'),
    beds = activeRank(c, 'beds');
  return {
    beds:
      6 +
      4 * (trained(c, 'wards') + trained(c, 'faculty')) -
      4 * setting(c, 'flying') +
      (c.baggage?.care?.inherited ?? 0) +
      Math.round(8 * beds) +
      Math.round(6 * tents) +
      level * 2 +
      (standing(c, 'ward') ? 3 * commissioned(c, 'ambulance') : 0),
    bearers:
      5 +
      2 * trained(c, 'orderlies') +
      2 * setting(c, 'flying') +
      Number(setting(c, 'carpentry') === 2 && standing(c, 'wagons')) +
      3 * studied(c, 'relays') +
      2 * (c.tech.porters ?? 0) +
      Math.round(4 * teams) +
      Math.round(2 * tents),
    pace: 5 * (1 + 0.1 * trained(c, 'runners')) * (1 + teams * 0.1) * (1 + 0.15 * (c.tech.flying ?? 0)),
    seconds: Math.max(
      2,
      22 - 2 * studied(c, 'triage') - activeRank(c, 'surgeons') * 3 - 2 * (c.tech.theatre ?? 0),
    ),
    discharge: standing(c, 'ward')
      ? 4 +
        3 * (c.tech.rounds ?? 0) +
        Math.round(4 * beds) +
        award(c, 'recovery', 2, collect) +
        6 * trained(c, 'rounds') +
        4 * studied(c, 'rounds') +
        (c.baggage ? Math.round(3 * tents + Math.max(0, tents - 1) ** 2) : [0, 3, 7, 14][tents]) +
        level * 2 +
        8 * commissioned(c, 'ambulance')
      : 0,
  };
};
export const troopBillets = (c: Campaign) =>
  activeRank(c, 'billets') + c.works.filter((w) => w.kind === 'barracks' && w.life > 0).length;
const engaged = new WeakSet<Campaign>();
export const atCamp = (c: Campaign) =>
  !!c.baggage && c.status === 'camp' && !c.route?.replay && !engaged.has(c);
export function appoint(c: Campaign, person: number, node: number) {
  if (!atCamp(c)) return false;
  const choice = offer(c, person, node);
  if (!choice || choice.reason) return false;
  const t = c.baggage!;
  const office = (t.attaches ??= { desks: 2, paid: [] });
  t.supplies -= choice.cost;
  office.paid.push(choice.key);
  return true;
}
export function addDesk(c: Campaign) {
  if (
    !atCamp(c) ||
    desks(c) >= specialists.length ||
    filled(c) < desks(c) ||
    c.baggage!.supplies < deskCost(c)
  )
    return false;
  c.baggage!.supplies -= deskCost(c);
  c.baggage!.attaches!.desks++;
  return true;
}
export function setWardOrder(c: Campaign, value: string) {
  const care = c.baggage?.care;
  if (
    !care ||
    !atCamp(c) ||
    !standing(c, 'ward') ||
    !studied(c, 'rounds') ||
    !Object.hasOwn(wardOrders, value)
  )
    return false;
  care.priority = value as WardOrder;
  return true;
}
export function setStudyOrder(c: Campaign, k: string, value: number) {
  const key = k as Setting;
  if (!atCamp(c) || !Object.hasOwn(settings, key) || !studied(c, key)) return false;
  const options = settings[key];
  if (
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > (options === 'company' ? c.companies.length : options.length - 1)
  )
    return false;
  const book = researchBook(c);
  const orders = (book.orders ??= {});
  // One company cannot be both the outgoing line and its own replacement.
  if (value && ['signals', 'survey', 'rotation', 'instructors'].includes(key))
    for (const k of ['signals', 'survey', 'rotation', 'instructors'] as const)
      if (orders[k] === value) delete orders[k];
  orders[key] = value;
  return true;
}
export function studyCost(c: Campaign, node: NonNullable<ReturnType<typeof findStudy>>) {
  const length = campaignLength(c);
  return length > 30
    ? node.cost
    : Math.max(1, node.cost === 3 ? 3 : Math.round(node.shortCost * Math.min(1, length / 12)));
}
export function conductResearch(c: Campaign, key: string) {
  const node = findStudy(key);
  if (
    !atCamp(c) ||
    !node ||
    studied(c, node.key) ||
    !node.needs.every((k) => studied(c, k)) ||
    researchPoints(c) < studyCost(c, node)
  )
    return false;
  const book = researchBook(c);
  book.points -= studyCost(c, node);
  book.learned.push(node.key);
  return true;
}
export function researchIncome(c: Campaign, collect = false) {
  const college = activeRank(c, 'academy');
  if (college && c.route?.itinerary === 'europe') {
    const here = theatreKey(c);
    if (c.history.some((r) => r.won && r.night < c.night && theatreKey(c, r.night) === here)) return 2;
  }
  return 2 + award(c, 'academy', 1, collect);
}
// Shared across short campaigns and the Grand Campaign. Service follows the actual
// return, so a cancelled deployment or a replay cannot train the support crews.
export const marksEarned = (r: AfterAction) =>
  r.won && r.supply?.detail
    ? 1 + Number(!!r.orders && r.orders.given > 0 && r.orders.met === r.orders.given)
    : 0;
export const detailMarks = (c: Campaign, k: Detail) =>
  c.history.reduce((marks, r) => marks + (r.supply?.detail === k ? marksEarned(r) : 0), 0);
export const requiredMarks = (c: Campaign, k: Detail) => 2 * (c.baggage?.rank[k] ?? 0);
export const detailPrice = (k: Detail, rank: number) =>
  ({ guides: 10, pioneers: 14, ambulances: 16, water: 8, teamsters: 12, musicians: 9, wrights: 11 })[k] +
  Math.round((projectPower(k, rank) - 1) * 3);
export const guideBonus = (rank: number) => Number((6 + 4 * rank).toFixed(2));
export const pioneerBonus = (rank: number) => Number((12 + 8 * rank).toFixed(2));
export const extraTeams = (rank: number) => Math.round(2 + rank * 2);
export const waterBonus = (rank: number) => Number((rank ? 15 + 10 * rank : 0).toFixed(2));
export const teamBonus = (rank: number) => Math.ceil(rank / 2);
export const bandBonus = (rank: number) => Number((rank ? 4 + 3 * rank : 0).toFixed(2));
export const rebuildPercent = (rank: number) => Number((rank ? 0.5 + 0.5 * rank : 0).toFixed(2));
export function detailEffect(k: Detail, level: number) {
  const rank = projectPower(k, level);
  switch (k) {
    case 'musicians':
      return '+' + bandBonus(rank) + ' starting morale for every company.';
    case 'water':
      return 'Recover fatigue ' + waterBonus(rank) + '% faster at rest.';
    case 'teamsters':
      return (
        '+' +
        teamBonus(rank) +
        ' supply ' +
        (teamBonus(rank) === 1 ? 'cart' : 'carts') +
        ' and +' +
        Math.round(rank * 3) +
        ' loads in field service.'
      );
    case 'wrights':
      return (
        'After 10s without damage, restore ' +
        rebuildPercent(rank) +
        '% of each standing camp site per second.'
      );
    case 'guides':
      return '+' + guideBonus(rank) + '% march speed outside combat.';
    case 'pioneers':
      return 'Field works take ' + pioneerBonus(rank) + '% less melee damage.';
    case 'ambulances':
      return '+' + extraTeams(rank) + ' stretcher teams and +' + 2 * extraTeams(rank) + ' beds.';
  }
}
// Report total effects, including the rounded number actually fielded.
export function projectBenefit(c: Campaign, k: Project, level: number) {
  const power = projectPower(k, level);
  const v = (factor: number) => Number((power * factor).toFixed(2));
  const count = (factor: number) => Math.round(power * factor);
  switch (k) {
    case 'guard':
      return `${towerCount(level)} ${towerCount(level) === 1 ? 'tower' : 'towers'} · ${guardFloors(level)} ${guardFloors(level) === 1 ? 'floor' : 'floors'} × ${guardFiles(level)} shooters per floor · ${Number(towerRange(power).toFixed(1))} m`;
    case 'walls':
      return `${level >= 15 ? 'Four walls' : level >= 7 ? 'Front and sides' : 'Front works'} · ${200 + count(130)} HP per wing`;
    case 'gabions':
      return `−${v(8)}% damage to breastworks`;
    case 'bell':
      return `−${v(2)} s rally cooldown`;
    case 'palisade':
      return `+${count(90)} HP to guardhouse and barracks`;
    case 'shelter':
      return `+${count(60)} HP to hospital and wagons`;
    case 'remounts':
      return `−${v(6)}% cavalry fatigue`;
    case 'mess':
      return `+${v(2)} starting morale`;
    case 'wheels':
      return `+${v(0.6)} m/s cart speed`;
    case 'laundry':
      return `−${v(10)}% illness on the march`;
    case 'dispensary':
      return `+${v(1)}% health/s on refit`;
    case 'academy':
      return `+${v(1)} RP per ${c.route?.itinerary === 'europe' ? 'theatre' : 'victory'}`;
    case 'market':
      return `+${v(3)} supplies per victory`;
    case 'recovery':
      return `+${v(2)} discharges at dawn`;
    case 'school':
      return `+${v(1)} reserve XP per win to grade III`;
    case 'reserve':
      return closing(c) ? `+${count(5)} immediate treatments` : `+${count(45)} reserves`;
    case 'billets':
      return (
        `+${count(216)} troop spaces · +${count(3)} works` +
        (level > 20 ? ` · ${144 + 4 * (level - 20)} infantry per company` : '')
      );
    case 'kitchen':
      return `−${v(2)} supplies per march · Min 3`;
    case 'forge':
      return `−${v(3)}% firing cycle`;
    case 'ward':
      return `${1 + Math.floor(power)} tents · +${v(8)}% survival · +${count(6)} beds`;
    case 'beds':
      return `+${count(8)} beds · +${count(4)} dawn discharges`;
    case 'bearers':
      return `+${count(4)} teams · +${v(10)}% speed`;
    case 'surgeons':
      return `−${v(3)} s treatment · +${v(2)}% survival`;
    case 'wagons':
      return `+${count(45)} storage · +${v(5)} per win · +${count(4)} loads`;
    default:
      return detailEffect(k, level);
  }
}
export function projectCost(c: Campaign, k: Project) {
  if (!c.baggage || !Object.hasOwn(improvements, k)) return;
  const price = improvements[k].cost[c.baggage.rank[k] ?? 0];
  return price === undefined
    ? undefined
    : Math.ceil(
        price *
          (1 - 0.04 * trained(c, 'moulds') - 0.06 * trained(c, 'foundry')) *
          (1 - 0.08 * (c.tech.quartermasters ?? 0)) *
          (1 - 0.08 * studied(c, 'contracts')),
      );
}
export function missingProject(c: Campaign, k: Project) {
  const rank = c.baggage?.rank;
  if (k === 'gabions' && !rank?.walls) return 'walls';
  if ((k === 'bell' || k === 'palisade' || k === 'gabions') && !rank?.guard) return 'guard';
}
export function funded(c: Campaign, k: Project) {
  if (!atCamp(c)) return false;
  const cost = projectCost(c, k);
  return (
    !!cost &&
    !missingProject(c, k) &&
    (!isDetail(k) || detailMarks(c, k) >= requiredMarks(c, k)) &&
    cost <= c.baggage!.supplies &&
    standing(c, improvements[k].site) &&
    (k !== 'walls' || standing(c, 'east'))
  );
}
export function purchase(c: Campaign, k: Project) {
  if (!funded(c, k)) return false;
  const t = c.baggage!;
  t.supplies -= projectCost(c, k)!;
  t.rank[k] = (t.rank[k] ?? 0) + 1;
  if (k === 'ward') c.hospital = t.rank.ward;
  return true;
}
export function repairCost(c: Campaign, k: Station) {
  if (!c.baggage || !Object.hasOwn(stations, k)) return 0;
  return Math.ceil(
    (100 - c.baggage.condition[k]) *
      (1 - 0.15 * (c.tech.carpenters ?? 0)) *
      (1 - 0.1 * (trained(c, 'smith') + trained(c, 'bolts'))) *
      (1 - 0.2 * studied(c, 'carpentry')) *
      (k === 'east' || k === 'west' ? 0.08 : 0.14),
  );
}
export function restore(c: Campaign, k: Station) {
  const price = repairCost(c, k);
  if (!atCamp(c) || !price || price > c.baggage!.supplies) return false;
  c.baggage!.condition[k] = 100;
  if (k === 'guard') delete c.baggage!.towers;
  c.baggage!.supplies -= price;
  return true;
}
export function chooseRation(c: Campaign, k: Ration) {
  if (!atCamp(c) || !Object.hasOwn(rations, k)) return false;
  c.baggage!.ration = k;
  return true;
}
export function packDetail(c: Campaign, k: Detail, attachments = 0) {
  if (!atCamp(c) || !isDetail(k)) return false;
  const t = c.baggage!;
  if (t.detail === k) {
    delete t.detail;
    return true;
  }
  if (issuePlan(c, attachments, k).detail !== k) return false;
  t.detail = k;
  return true;
}
export const needsTrain = (k: Detail) => k === 'teamsters' || k === 'ambulances' || k === 'wrights';
export function issuePlan(c: Campaign, attachments = 0, choice = c.baggage?.detail) {
  let personnel = 0,
    horses = 0,
    guns = 0,
    wounded = 0,
    dead = 0;
  for (const m of c.roster) {
    if (m.fallen) {
      if (m.struck !== 'desertion') dead++;
      continue;
    }
    if (m.returnDay > c.night) {
      wounded++;
      continue;
    }
    const arm = c.companies[m.company].arm;
    personnel++;
    if (mounted(arm)) horses++;
    else if (battery(arm) && !m.aide) guns++;
  }
  const t = c.baggage;
  const need = t
    ? Math.max(
        3,
        Math.ceil((personnel + horses * 2 + guns * 6 + wounded * 0.5) / 90) -
          trained(c, 'larder') -
          award(c, 'kitchen', 2) -
          (c.tech.rationing ?? 0) -
          2 * commissioned(c, 'kitchens') +
          (rule(c)?.issue ?? 0),
      )
    : 0;
  const selected = t?.ration ?? 'normal';
  const want = need * (selected === 'hearty' ? 2 : selected === 'lean' ? 0.5 : 1);
  const cost = Math.ceil(want);
  const available = Math.max(0, (t?.supplies ?? 0) - attachments);
  // Earmarking only limits optional expenditure. Never starve the column.
  const supply = Math.min(available, Math.max(need, available - 8 * setting(c, 'ledger')));
  const ration = supply >= cost ? selected : supply >= need ? 'normal' : 'lean';
  const issued = Math.min(supply, Math.ceil(need * (ration === 'hearty' ? 2 : ration === 'lean' ? 0.5 : 1)));
  // Troop attachments and rations always have priority over optional services.
  const rank = choice && !c.route?.replay && !(needsTrain(choice) && detached(c)) ? activeRank(c, choice) : 0;
  const fee = rank && choice ? detailPrice(choice, t!.rank[choice]) : 0;
  const detail = rank && issued + fee <= supply ? choice : undefined;
  const extra = ration === 'hearty' ? 1 : ration === 'normal' ? 0 : -1;
  return {
    personnel,
    horses,
    guns,
    wounded,
    dead,
    need,
    selected,
    protectedStores: available - supply,
    cost,
    detail,
    detailCost: detail ? fee : 0,
    issued: issued + attachments + (detail ? fee : 0),
    ration,
    morale:
      extra * 8 +
      Number((2 * activeRank(c, 'mess')).toFixed(2)) +
      (detail === 'musicians' ? bandBonus(rank) : 0) +
      2 * trained(c, 'band') +
      3 * trained(c, 'choir') +
      fieldMorale(c) +
      3 * studied(c, 'signals'),
    pace:
      (1 + extra * 0.06) *
      (1 + 0.02 * trained(c, 'routes')) *
      fieldPace(c) *
      (1 + 0.04 * studied(c, 'survey')),
  };
}
export function mobiliseTrain(c: Campaign, attachments = 0) {
  const result = issuePlan(c, attachments);
  if (c.baggage && !engaged.has(c)) {
    engaged.add(c);
    if (!c.route?.replay) award(c, 'kitchen', 2, true);
    c.baggage.detail = result.detail;
    c.baggage.supplies -= result.issued;
  }
  return result;
}
export const convoyReturn = (c: Campaign, collect = false) =>
  Math.max(
    3,
    (standing(c, 'wagons')
      ? 30 +
        award(c, 'market', 3, collect) +
        5 * studied(c, 'ledger') +
        award(c, 'wagons', 5, collect) +
        2 * c.tech.train +
        4 * (c.tech.markets ?? 0)
      : 14) +
      3 * trained(c, 'purveyor') +
      5 * trained(c, 'charter') +
      receipts(c) +
      honoursIncome(c, collect),
  );
export function settleTrain(
  c: Campaign,
  won: boolean,
  held: boolean,
  issued: number,
  returned: number,
  relief = 0,
  ordersMet = false,
  cargo = 0,
): SupplyReport | undefined {
  const t = c.baggage;
  if (!t) return;
  const research =
    engaged.has(c) && won && !c.route?.replay ? researchIncome(c, true) + Number(ordersMet) : 0;
  if (research) researchBook(c).points += research;
  const detail = engaged.has(c) ? t.detail : undefined;
  delete t.detail;
  engaged.delete(c);
  const earned = won
    ? Math.max(0, Math.min(carrying(c) - t.supplies, convoyReturn(c, true) + relief + (held ? 8 : 0)))
    : 0;
  const stores = won && ordersMet && !c.route?.replay ? cargo : 0;
  const stowed = Math.max(0,Math.min(stores,carrying(c) - t.supplies - earned));
  t.supplies += earned + stowed;
  return {
    surplus: stores - stowed || undefined,
    research,
    detail,
    issued,
    earned: earned + stowed,
    returned,
    destroyed: depots.filter((k) => t.condition[k] === 0),
    damaged: depots.filter((k) => t.condition[k] > 0 && t.condition[k] < 100),
  };
}
