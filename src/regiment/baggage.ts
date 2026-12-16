import { inheritedBeds, validCare, wardOrders, type Care, type WardOrder } from './care';
import { findStudy, researchBook, researchPoints, studied, validResearch, type Research } from './studies';
import { trophies, setValue, honoursIncome } from './spoils';
import type { AfterAction, Campaign } from './regiment';
import { commissioned } from './commissions';
import { battery, mounted } from './units';

// The train is part of a campaign save. Crowns still pay the men and the
// engineers at the front. Supplies buy equipment that marches to the next map.
import { allowance, rule, receipts, fieldMorale, fieldPace } from './column';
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
export const details = ['guides', 'pioneers', 'ambulances'] as const;
export type Detail = (typeof details)[number];
export const isDetail = (k: unknown): k is Detail => details.some((d) => d === k);
const marksRequired = [0, 2, 6, 12];
const facilities = ['academy', 'market', 'recovery'] as const;
export const improvements = {
  academy: {
    name: 'Staff college',
    site: 'billets',
    icon: 'academy',
    cost: [32, 64, 108, 165],
    effect: '+1 research point per victory while the barracks stand.',
  },
  market: {
    name: 'Sutlers’ stalls',
    site: 'wagons',
    icon: 'market',
    cost: [23, 41, 68, 104],
    effect: '+3 supplies per victory while the train stands.',
  },
  recovery: {
    name: 'Convalescent garden',
    site: 'ward',
    icon: 'recovery',
    cost: [18, 31, 56, 82],
    effect: '+2 free discharges at dawn while the hospital stands.',
  },
  guides: {
    name: 'Guide patrol',
    site: 'billets',
    icon: 'guides',
    cost: [18, 44, 92, 155],
    effect: 'Faster marches between positions.',
  },
  pioneers: {
    name: 'Pioneer train',
    site: 'forge',
    icon: 'pioneers',
    cost: [24, 56, 105, 168],
    effect: 'Field works resist more damage in close combat.',
  },
  ambulances: {
    name: 'Mobile infirmary',
    site: 'ward',
    icon: 'ambulances',
    cost: [22, 52, 98, 160],
    effect: 'Extra beds and stretcher teams for this battle.',
  },
  wagons: {
    name: 'Supply wagons',
    site: 'wagons',
    icon: 'wagon',
    cost: [20, 32, 46, 65, 90],
    effect:
      '+45 storage, +5 supplies per victory, four more ammunition loads and faster carts. An extra team at ranks II and IV.',
  },
  school: {
    name: 'Drill ground',
    site: 'billets',
    icon: 'barracks',
    cost: [14, 28, 46, 72, 112],
    effect: 'Each rank grants fit reserves 1 XP per victory up to grade III. Requires intact barracks.',
  },
  reserve: {
    name: 'Replacement depot',
    site: 'billets',
    icon: 'guard',
    cost: [17, 25, 36, 50, 70, 93, 124],
    effect: '+45 reserves at the medical tent.',
  },
  billets: {
    name: 'Travelling barracks',
    site: 'billets',
    icon: 'barracks',
    cost: [13, 17, 21, 25, 29, 33, 37, 41],
    effect: '+216 troop spaces and 3 field works.',
  },
  kitchen: {
    name: 'Field kitchens',
    site: 'wagons',
    icon: 'kitchen',
    cost: [14, 25, 38, 58, 80, 109],
    effect: 'Save 2 supplies per march. Minimum cost 3.',
  },
  forge: {
    name: 'Field workshop',
    site: 'forge',
    icon: 'forge',
    cost: [24, 37, 56, 78, 105, 138],
    effect: 'All companies recover 3% faster after firing.',
  },
  ward: {
    name: 'Hospital tents',
    site: 'ward',
    icon: 'ward',
    cost: [22, 36, 54],
    effect: '+8% survival, more beds and faster healing. First upgrade lets two companies refit at once.',
  },
  beds: {
    name: 'Hospital beds',
    site: 'ward',
    icon: 'bed',
    cost: [10, 16, 24, 36, 50, 69],
    effect: '+8 beds in battle and 4 discharges at dawn.',
  },
  bearers: {
    name: 'Stretcher teams',
    site: 'ward',
    icon: 'stretcher',
    cost: [10, 16, 24, 36, 50, 69],
    effect: '+4 teams and 10% faster evacuation.',
  },
  surgeons: {
    name: 'Surgical staff',
    site: 'ward',
    icon: 'surgeon',
    cost: [16, 25, 38, 52, 70],
    effect: 'Reduce treatment by 3 seconds. +2% survival.',
  },
  guard: {
    name: 'Guardhouse',
    site: 'guard',
    icon: 'guard',
    cost: [19, 32, 48, 65, 87, 113, 142],
    effect: 'Pickets watch the rear road. Each rank adds a sentry and 3m of reach.',
  },
  walls: {
    name: 'Breastworks',
    site: 'west',
    icon: 'walls',
    cost: [15, 24, 37, 53, 74, 99, 130],
    effect: 'Two barricades protect the camp. Each rank adds 130 HP to each wing.',
  },
} as const;
export type Project = keyof typeof improvements;
export const projects = Object.keys(improvements) as Project[];
export const depots = Object.keys(stations) as Station[];
export const rations = {
  lean: { name: 'Half', text: 'Half cost, −8 morale and 6% slower movement.' },
  normal: { name: 'Regular', text: 'Full strength at the usual cost.' },
  hearty: { name: 'Extra', text: 'Double cost, +8 morale and 6% faster movement.' },
};
export type Ration = keyof typeof rations;
export type Baggage = {
  care?: Care;
  research?: Research;
  isolation?: number;
  detail?: Detail;
  supplies: number;
  ration: Ration;
  rank: Record<Project, number>;
  condition: Record<Station, number>;
};
export type SupplyReport = {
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
      validResearch(t.research) &&
      validCare(c, t.care) &&
      t.supplies <= 345 + 30 * studied(c, 'packing') + 25 * (c.tech?.wagons ?? 0) &&
      typeof t.ration === 'string' &&
      Object.hasOwn(rations, t.ration) &&
      t.rank &&
      t.rank.ward === c.hospital &&
      (t.detail === undefined || (isDetail(t.detail) && t.rank[t.detail] > 0)) &&
      projects.every(
        (k) =>
          ((k === 'school' || isDetail(k) || facilities.some((f) => f === k)) && t.rank[k] === undefined) ||
          (Number.isInteger(t.rank[k]) && t.rank[k] >= 0 && t.rank[k] <= improvements[k].cost.length),
      ) &&
      t.condition &&
      depots.every((k) => Number.isInteger(t.condition[k]) && t.condition[k] >= 0 && t.condition[k] <= 100)
    )
  );
}
export const standing = (c: Campaign, k: Station) => !c.baggage || c.baggage.condition[k] > 0;
export const activeRank = (c: Campaign, k: Project) =>
  c.baggage && standing(c, improvements[k].site) ? (c.baggage.rank[k] ?? 0) : 0;
export function exchangeColours(c: Campaign, indices: number[]) {
  if (!atCamp(c) || indices.length !== 3 || !indices.every((i) => Number.isSafeInteger(i) && i >= 0))
    return 0;
  const flags = trophies(c),
    group = indices.map((i) => flags[i]);
  const pay = setValue(group);
  if (!pay || c.baggage!.supplies + pay > carrying(c)) return 0;
  group.forEach((f) => (f.exchanged = c.night));
  c.baggage!.supplies += pay;
  return pay;
}
export const carrying = (c: Campaign) =>
  120 + 30 * studied(c, 'packing') + 45 * activeRank(c, 'wagons') + 25 * (c.tech.wagons ?? 0);
export const reservesAtCamp = (c: Campaign) =>
  !c.route ? 40 : !standing(c, 'billets') ? 0 : Math.min(allowance(c), 120 + 45 * activeRank(c, 'reserve'));
export const trainedSurgeons = (c: Campaign) =>
  (activeRank(c, 'surgeons') + (standing(c, 'ward') ? (c.tech.theatre ?? 0) : 0)) * 0.02;
export const carePlan = (c: Campaign) => {
  const tents = c.hospital,
    level = c.tech.hospital;
  const teams = activeRank(c, 'bearers'),
    beds = activeRank(c, 'beds');
  return {
    beds:
      6 +
      (c.baggage?.care?.inherited ?? 0) +
      8 * beds +
      6 * tents +
      level * 2 +
      (standing(c, 'ward') ? 3 * commissioned(c, 'ambulance') : 0),
    bearers: 5 + 3 * studied(c, 'relays') + 2 * (c.tech.porters ?? 0) + 4 * teams + 2 * tents,
    pace: 5 * (1 + teams * 0.1) * (1 + 0.15 * (c.tech.flying ?? 0)),
    seconds: 22 - 2 * studied(c, 'triage') - activeRank(c, 'surgeons') * 3 - 2 * (c.tech.theatre ?? 0),
    discharge: standing(c, 'ward')
      ? 4 +
        3 * (c.tech.rounds ?? 0) +
        4 * beds +
        2 * activeRank(c, 'recovery') +
        4 * studied(c, 'rounds') +
        [0, 3, 7, 14][tents] +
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
export function conductResearch(c: Campaign, key: string) {
  const node = findStudy(key);
  if (
    !atCamp(c) ||
    !node ||
    studied(c, node.key) ||
    !node.needs.every((k) => studied(c, k)) ||
    researchPoints(c) < node.cost
  )
    return false;
  const book = researchBook(c);
  book.points -= node.cost;
  book.learned.push(node.key);
  return true;
}
export const researchIncome = (c: Campaign) => 2 + activeRank(c, 'academy');
// Shared across short campaigns and the Grand Campaign. Service follows the actual
// return, so a cancelled deployment or a replay cannot train the support crews.
export const marksEarned = (r: AfterAction) =>
  r.won && r.supply?.detail
    ? 1 + Number(!!r.orders && r.orders.given > 0 && r.orders.met === r.orders.given)
    : 0;
export const detailMarks = (c: Campaign, k: Detail) =>
  c.history.reduce((marks, r) => marks + (r.supply?.detail === k ? marksEarned(r) : 0), 0);
export const requiredMarks = (c: Campaign, k: Detail) => marksRequired[c.baggage?.rank[k] ?? 0] ?? 0;
export const detailPrice = (k: Detail, rank: number) =>
  ({ guides: 10, pioneers: 14, ambulances: 16 })[k] + (rank - 1) * 3;
export const guideBonus = (rank: number) => 6 + 4 * rank;
export const pioneerBonus = (rank: number) => 12 + 8 * rank;
export const extraTeams = (rank: number) => 2 + rank * 2;
export function detailEffect(k: Detail, rank: number) {
  switch (k) {
    case 'guides':
      return '+' + guideBonus(rank) + '% march speed outside combat.';
    case 'pioneers':
      return 'Field works take ' + pioneerBonus(rank) + '% less melee damage.';
    case 'ambulances':
      return '+' + extraTeams(rank) + ' stretcher teams and +' + 2 * extraTeams(rank) + ' beds.';
  }
}
export function projectCost(c: Campaign, k: Project) {
  if (!c.baggage || !Object.hasOwn(improvements, k)) return;
  if (k === 'billets' && troopBillets(c) >= 8) return;
  const price = improvements[k].cost[c.baggage.rank[k] ?? 0];
  return price === undefined
    ? undefined
    : Math.ceil(price * (1 - 0.08 * (c.tech.quartermasters ?? 0)) * (1 - 0.08 * studied(c, 'contracts')));
}
export function funded(c: Campaign, k: Project) {
  if (!atCamp(c)) return false;
  const cost = projectCost(c, k);
  return (
    !!cost &&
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
      (1 - 0.2 * studied(c, 'carpentry')) *
      (k === 'east' || k === 'west' ? 0.08 : 0.14),
  );
}
export function restore(c: Campaign, k: Station) {
  const price = repairCost(c, k);
  if (!atCamp(c) || !price || price > c.baggage!.supplies) return false;
  c.baggage!.condition[k] = 100;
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
          2 * activeRank(c, 'kitchen') -
          (c.tech.rationing ?? 0) -
          2 * commissioned(c, 'kitchens') +
          (rule(c)?.issue ?? 0),
      )
    : 0;
  const selected = t?.ration ?? 'normal';
  const want = need * (selected === 'hearty' ? 2 : selected === 'lean' ? 0.5 : 1);
  const cost = Math.ceil(want);
  const supply = Math.max(0, (t?.supplies ?? 0) - attachments);
  const ration = supply >= cost ? selected : supply >= need ? 'normal' : 'lean';
  const issued = Math.min(supply, Math.ceil(need * (ration === 'hearty' ? 2 : ration === 'lean' ? 0.5 : 1)));
  // Troop attachments and rations always have priority over optional services.
  const rank = choice && !c.route?.replay ? activeRank(c, choice) : 0;
  const fee = rank && choice ? detailPrice(choice, rank) : 0;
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
    cost,
    detail,
    detailCost: detail ? fee : 0,
    issued: issued + attachments + (detail ? fee : 0),
    ration,
    morale: extra * 8 + fieldMorale(c) + 3 * studied(c, 'signals'),
    pace: (1 + extra * 0.06) * fieldPace(c) * (1 + 0.04 * studied(c, 'survey')),
  };
}
export function mobiliseTrain(c: Campaign, attachments = 0) {
  const result = issuePlan(c, attachments);
  if (c.baggage && !engaged.has(c)) {
    engaged.add(c);
    c.baggage.detail = result.detail;
    c.baggage.supplies -= result.issued;
  }
  return result;
}
export const convoyReturn = (c: Campaign) =>
  Math.max(
    3,
    (standing(c, 'wagons')
      ? 30 +
        3 * activeRank(c, 'market') +
        5 * studied(c, 'ledger') +
        5 * activeRank(c, 'wagons') +
        2 * c.tech.train +
        4 * (c.tech.markets ?? 0)
      : 14) +
      receipts(c) +
      honoursIncome(c),
  );
export function settleTrain(
  c: Campaign,
  won: boolean,
  held: boolean,
  issued: number,
  returned: number,
  relief = 0,
  ordersMet = false,
): SupplyReport | undefined {
  const t = c.baggage;
  if (!t) return;
  const research = engaged.has(c) && won && !c.route?.replay ? researchIncome(c) + Number(ordersMet) : 0;
  if (research) researchBook(c).points += research;
  const detail = engaged.has(c) ? t.detail : undefined;
  delete t.detail;
  engaged.delete(c);
  const earned = won
    ? Math.max(0, Math.min(carrying(c) - t.supplies, convoyReturn(c) + relief + (held ? 8 : 0)))
    : 0;
  t.supplies += earned;
  return {
    research,
    detail,
    issued,
    earned,
    returned,
    destroyed: depots.filter((k) => t.condition[k] === 0),
    damaged: depots.filter((k) => t.condition[k] > 0 && t.condition[k] < 100),
  };
}
