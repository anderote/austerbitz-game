// Rules of the expedition. These are game scenarios. The strength curve
// always uses the player's rolls, never the historical army totals.
import { commissioned, localOffices, validCommission, type Commission, type Service } from './commissions';
import { waterlooDay } from './itinerary';
import { stageAt, campaignLength } from './road';
import { itinerary } from './itinerary';
import { isWinter } from './career';
import type { Campaign, Soldier, AfterAction } from './regiment';
import { atCamp, activeRank, carrying, type Ration } from './baggage';
import { trained } from './attaches';
import { studied } from './studies';
import { battery, mounted } from './units';

export type MarchPace = 'steady' | 'forced' | 'rest';
export type Load = 'balanced' | 'patients' | 'stores' | 'relief';
export const roadOrders = ['surveyors', 'leave', 'shelter', 'cache', 'sledges', 'quarters'] as const;
export type Itinerary = { pace: MarchPace; load: Load; coats: boolean; warmth?: number } & Partial<
  Record<(typeof roadOrders)[number], boolean>
>;
function validExtras(c: Campaign, o: Itinerary) {
  return (
    roadOrders.every((k) => o[k] === undefined || (typeof o[k] === 'boolean' && (!o[k] || studied(c, k)))) &&
    (o.warmth === undefined || (count(o.warmth, c.companies.length) && (!o.warmth || studied(c, 'warmth'))))
  );
}
export function toggleRoadOrder(c: Campaign, o: Itinerary, k: string) {
  if (k === 'warmth' && studied(c, 'warmth')) {
    delete o.quarters;
    o.warmth = ((o.warmth ?? 0) + 1) % (c.companies.length + 1);
    return true;
  }
  const order = roadOrders.find((key) => key === k);
  if (!order || !studied(c, order)) return false;
  o[order] = !o[order];
  if (order === 'quarters' && o.quarters) {
    o.pace = 'rest';
    delete o.shelter;
    delete o.warmth;
  }
  if (order === 'shelter' && o.shelter) delete o.quarters;
  return true;
}
export const standardMarch = (): Itinerary => ({ pace: 'steady', load: 'balanced', coats: false });
export const blanketCost = [18, 26, 38];
export type RoadLoss = 'desertion' | 'exposure' | 'disease' | 'wounds';
export type ColumnBook = {
  commission?: Commission;
  replacements: number;
  respect: number;
  winter: number;
  treated: number;
  cached?: boolean;
  recruits?: number;
  draftees?: number;
  condition: MarchPace;
};
export type Leg = Itinerary & {
  guard?: number;
  died: number;
  left: number;
  sick: number;
  recovered: number;
  added: number;
  ready: number;
  survivors: number;
  temperature: number;
  supplies: number;
  respect: number;
};
export type StrengthReturn = {
  commission?: Commission;
  ready: number;
  survivors: number;
  ration: Ration;
  ended: number;
  living: number;
  respect: number;
  next?: Leg;
};
export const firstRussian = (c: Campaign) => (c.route?.grand ? itinerary(c).firstRussian : 1);
export const russianNames = [
  'Smolensk',
  'Dorogobuzh',
  'Vyazma',
  'Borodino',
  'Mozhaisk',
  'Moscow',
  'Maloyaroslavets',
  'Medyn',
  'Yelnya',
  'Krasny',
  'Orsha',
  'Berezina',
];
// The temperatures are part of the fictional march and control losses.
export const degrees = [18, 14, 11, 9, 7, 5, 1, -4, -9, -15, -21, -27];
export const russianStop = (c: Campaign, d = c.route?.replay?.day ?? c.night) => {
  if (!c.route || c.route.custom) return -1;
  const k = d - firstRussian(c);
  return k >= 0 && k < degrees.length ? k : -1;
};
export function rolls(c: Campaign) {
  let ready = 0,
    survivors = 0;
  for (const m of c.roster)
    if (!m.fallen) {
      survivors++;
      if (m.returnDay <= c.night) ready++;
    }
  return { ready, survivors };
}
type Rule = {
  name: string;
  note: string;
  draft: number;
  depots: number;
  issue: number;
  sick: number;
  wear: number;
  bonus: number;
};
const law = (
  name: string,
  note: string,
  draft: number,
  depots = 0,
  issue = 0,
  sick = 0,
  wear = 0,
  bonus = 0,
): Rule => ({ name, note, draft, depots, issue, sick, wear, bonus });
export const charters: Record<string, Rule> = {
  holland: law(
    'Canal depots',
    'The canal boats bring extra supplies. Winter raises the cost of a march.',
    115,
    8,
    2,
    0.002,
  ),
  malta: law('Fleet victuals', 'Ships bring plentiful stores but few replacements.', 34, 11, -2),
  ireland: law(
    'Local volunteers',
    'Large drafts. The stores landed at Killala must last inland.',
    162,
    -6,
    2,
  ),
  ionian: law(
    'Island blockade',
    'Almost no fresh troops or stores get through the blockade.',
    20,
    -7,
    4,
    0.003,
  ),
  naples: law('Market levy', 'Food is plentiful but fever spreads on the southern plains.', 96, 7, -2, 0.006),
  dalmatia: law(
    'Pack mules',
    'A light train saves supplies. Long climbs exhaust the column.',
    63,
    3,
    -3,
    0.002,
    0.006,
  ),
  north: law('Levée en masse', 'Large volunteer drafts. Plenty of room to raise new companies.', 170, 3),
  italy: law(
    'Live off the land',
    'The villages supply eight extra crates after a victory. Smaller drafts.',
    89,
    8,
    0,
    0.002,
  ),
  rhine: law(
    'River magazines',
    'Reliable depots and cheap passages. A rest day costs less here.',
    122,
    6,
    -2,
  ),
  egypt: law(
    'Water discipline',
    'Water costs six extra supplies. Disease spreads fast on short rations.',
    42,
    -5,
    6,
    0.022,
    0.002,
  ),
  alps: law(
    'Mountain train',
    'Expensive crossings. Snow makes warm clothing valuable.',
    66,
    -4,
    4,
    0.008,
    0.004,
  ),
  danube: law('Army of the Danube', 'River transports bring large drafts and steady stores.', 132, 5),
  prussia: law(
    'Fast columns',
    'Victory brings captured stores. Forced marches cost less morale.',
    106,
    9,
    1,
    0,
    0,
    3,
  ),
  poland: law(
    'Winter quarters',
    'Thin supply lines. Winter issue protects men on the march.',
    76,
    -3,
    3,
    0.008,
    0.003,
  ),
  portugal: law(
    'Atlantic blockade',
    'Few drafts reach the interior. Rations draw four extra crates.',
    53,
    -6,
    4,
    0.01,
    0.002,
  ),
  spain: law(
    'Partisan country',
    'Losses on the roads. Local goodwill helps keep the train together.',
    61,
    -4,
    2,
    0.006,
    0.009,
  ),
  austria: law('Forward hospitals', 'Surgeons can discharge twelve more patients at every halt.', 104, 2),
  lines: law(
    'Bare country',
    'The depots are empty. A victory brings ten fewer supplies.',
    44,
    -10,
    3,
    0.01,
    0.004,
  ),
  castile: law(
    'Long patrols',
    'Scattered drafts and deserters. Relief parties build goodwill.',
    65,
    -3,
    1,
    0.007,
    0.008,
  ),
  russia: law(
    'The closed column',
    'No new troops or replacement crews. Only survivors and the wounded can return.',
    0,
    -7,
    2,
    0.009,
    0.006,
  ),
  saxony: law(
    'The spring levy',
    'Recruiting resumes with large drafts. Neighbouring depots help rebuild the army.',
    204,
    10,
    -2,
  ),
  pyrenees: law(
    'The passes',
    'Weather and broken roads delay replacements and raise supply costs.',
    58,
    -4,
    4,
    0.007,
    0.005,
  ),
  france: law(
    'Defend the villages',
    'Local recruits answer in force. Short supply routes save three crates.',
    150,
    6,
    -3,
  ),
  belgium: law(
    'The last reserve',
    'Smaller final drafts. The army fights with higher morale.',
    72,
    0,
    1,
    0,
    0,
    4,
  ),
};
export function theatreKey(c: Campaign, day = c.route?.replay?.day ?? c.night) {
  if (!c.route || day < 1) return;
  if (c.route.custom) return day <= campaignLength(c) ? stageAt(day, c).design!.law : undefined;
  if (!c.route.grand) return day <= 12 ? 'russia' : undefined;
  if (day <= campaignLength(c)) return itinerary(c).dispatchAt(day)?.chapter;
}
export function rule(c: Campaign, d?: number) {
  const key = theatreKey(c, d);
  return key && c.column ? charters[key] : undefined;
}
export function winterAt(c: Campaign, day: number) {
  if (c.route?.custom) {
    const f = stageAt(day, c).design!;
    return f.weather === 'Whiteout' ? -24 : f.season === 'winter' ? -14 : f.season === 'desert' ? 34 : 12;
  }
  const k = russianStop(c, day);
  if (k >= 0) return degrees[k];
  const f = c.route?.grand && day <= campaignLength(c) ? itinerary(c).dispatchAt(day) : null;
  if (!f) return 9;
  return isWinter(f) ? -(5 + ((f.id * 7) % 12)) : f.chapter === 'egypt' ? 34 : 14;
}
export const closing = (c: Campaign) => !!c.column && theatreKey(c) === 'russia';
export const allowance = (c: Campaign) => (!rule(c) ? Infinity : closing(c) ? 0 : c.column!.replacements);
export const onMarch = (c: Campaign) => !!(rule(c) && !c.route?.replay);
export const ordered = (c: Campaign) => c.status === 'dawn' && onMarch(c) && !c.history.at(-1)?.column?.next;
const bound = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const renown = (c: Campaign) => (!rule(c) ? 0 : Math.floor(((c.column?.respect ?? 50) - 50) / 15));
export function receipts(c: Campaign) {
  const l = rule(c);
  if (!l) return 0;
  return l.depots + 6 * commissioned(c, 'market') + renown(c) * 2 - (russianStop(c) >= 6 ? 11 : 0);
}
export function treatmentLeft(c: Campaign) {
  if (!onMarch(c)) return Infinity;
  if (!c.baggage?.condition.ward) return 0;
  return Math.max(
    0,
    14 +
      Math.round(8 * activeRank(c, 'surgeons')) +
      Math.round(4 * activeRank(c, 'beds')) +
      Math.round(5 * activeRank(c, 'ward')) +
      (closing(c) ? Math.round(5 * activeRank(c, 'reserve')) : 0) +
      8 * commissioned(c, 'ambulance') -
      c.column!.treated,
  );
}
export function fieldMorale(c: Campaign) {
  const l = rule(c);
  if (!l) return 0;
  const pace = c.column!.condition;
  return (
    (pace === 'rest' ? 6 : pace === 'forced' ? (l === charters.prussia ? -4 : -9) : 0) +
    renown(c) +
    l.bonus +
    commissioned(c, 'guides') +
    commissioned(c, 'escort') +
    commissioned(c, 'kitchens') -
    (lastLeg(c)?.quarters ? 10 : 0)
  );
}
export function fieldPace(c: Campaign) {
  if (!rule(c)) return 1;
  const pace = c.column!.condition;
  return (pace === 'forced' ? 0.94 : pace === 'rest' ? 1.035 : 1) * (1 + 0.03 * commissioned(c, 'guides'));
}
export function accompany(c: Campaign) {
  if (!c.route || c.column || c.route.replay) return c;
  const policy = charters[theatreKey(c) ?? 'north'];
  c.column = { replacements: policy.draft, respect: 50, winter: 0, treated: 0, condition: 'steady' };
  return c;
}
export function openReturn(c: Campaign, ration: Ration): StrengthReturn | undefined {
  if (!onMarch(c)) return;
  const { ready, survivors } = rolls(c);
  return {
    ready,
    survivors,
    ration,
    ended: ready,
    living: survivors,
    respect: c.column!.respect,
    commission: c.column!.commission,
  };
}
export function closeReturn(c: Campaign, result: AfterAction) {
  const entry = result.column,
    b = c.column;
  if (!entry || !b) return;
  const { ready, survivors } = rolls(c);
  entry.ended = ready;
  entry.living = survivors;
  const a = result.command;
  if (result.won) {
    b.respect = bound(
      b.respect +
        Math.min(7, 3 * (a?.allied ?? 0) + 2 * (a?.paid ?? 0)) -
        Math.min(5, a?.declined ?? 0) +
        (result.orders?.pact ? 4 : 0) +
        (result.orders?.met && result.orders.met === result.orders.given ? 1 : 0) -
        Number(result.breach > 0),
      0,
      100,
    );
  }
  entry.respect = b.respect;
}
export function conscript(c: Campaign) {
  const b = c.column,
    t = c.baggage;
  if (
    !b ||
    !t ||
    !onMarch(c) ||
    !atCamp(c) ||
    closing(c) ||
    b.recruits === c.night ||
    t.supplies < 12 ||
    b.replacements > 224
  )
    return false;
  b.recruits = c.night;
  b.replacements += 96;
  b.draftees = 96;
  b.respect = Math.max(0, b.respect - 5);
  t.supplies -= 12;
  return true;
}
// A commission is an upfront purchase, priced only for the fields still
// ahead here. Later armies have much larger purses. Rates are fixed for
// the posting and loyal local partners offer a discount.
export function commissionTerms(c: Campaign) {
  if (!atCamp(c) || !onMarch(c)) return;
  const here = theatreKey(c)!;
  const last = campaignLength(c);
  let first = c.night,
    end = c.night;
  while (first > 1 && theatreKey(c, first - 1) === here) first--;
  while (end < last && theatreKey(c, end + 1) === here) end++;
  const days = end - c.night + 1;
  const b = c.column!,
    current = b.commission;
  const rank = current?.rank ?? 0;
  const base = c.route?.custom
    ? 12
    : !c.route?.grand
      ? 24
      : Math.max(4, first) * (here === 'saxony' || first >= firstRussian(c) + 12 ? 2 : 1);
  const rate = Math.max(1, Math.round(base * (1 - renown(c) * 0.05)));
  const cost = rank === 3 ? 0 : rate * days * (1 << rank);
  const glory = rank === 3 ? 0 : !c.route?.grand ? [1, 2, 3][rank] : [2, 5, 9][rank];
  const ready = rank < 3 && cost <= c.stores && glory <= c.glory;
  return { choices: localOffices[here], days, end, rank, current, cost, glory, ready };
}
export function fundService(c: Campaign, key: Service) {
  const q = commissionTerms(c);
  if (!q?.ready || !q.choices.includes(key) || (q.current && q.current.key !== key)) return false;
  c.stores -= q.cost;
  c.glory -= q.glory;
  c.column!.commission = { key, rank: q.rank + 1 };
  return true;
}
export function winterIssue(c: Campaign) {
  const t = c.baggage,
    b = c.column;
  if (!b || !t || !onMarch(c) || !atCamp(c) || b.winter === 3 || t.supplies < blanketCost[b.winter])
    return false;
  t.supplies -= blanketCost[b.winter++];
  return true;
}
// Compute once for a signed set of orders. The preview uses the same
// integer counts and shortages as the march, and never advances a game RNG.
export function prediction(c: Campaign, order: Itinerary = standardMarch()) {
  const b = c.column!,
    t = c.baggage!,
    leg = c.night + 1,
    current = rule(c) ?? charters.north,
    next = rule(c, leg) ?? current;
  const here = theatreKey(c),
    to = theatreKey(c, leg),
    temp = winterAt(c, leg);
  const russian = to === 'russia' && here === 'russia',
    retreat = russian && russianStop(c, leg) >= 6;
  const issued = c.history.at(-1)?.column?.ration ?? t.ration;
  const cheap = issued === 'lean',
    hearty = issued === 'hearty';
  const force = order.pace === 'forced',
    rest = order.pace === 'rest';
  const rescue = order.load === 'patients',
    kit = order.load === 'stores',
    aid = order.load === 'relief';
  const coats = order.coats && b.winter < 3 ? blanketCost[b.winter] : 0;
  const { ready, survivors } = rolls(c);
  const standard =
    Math.max(3, Math.ceil(survivors / 206) - Math.round(activeRank(c, 'kitchen'))) - trained(c, 'bread');
  const food = force ? 0 : rest ? (here === 'rhine' ? standard + 3 : standard + 9) : standard;
  const draw = order.cache && b.cached ? 8 : 0;
  const deposit = order.cache && !b.cached ? 8 : 0;
  const winterOrders = order.shelter || order.warmth || order.sledges || order.quarters || draw;
  const extras =
    deposit +
    (order.surveyors ? 4 : 0) +
    (order.leave ? 4 : 0) +
    (order.shelter ? 5 : 0) +
    (order.warmth ? 3 : 0) +
    (order.sledges ? 3 : 0) +
    (order.quarters ? 8 : 0);
  const price = food + (rescue ? 5 : aid ? 8 : 0) + coats + extras;
  const shortage = Math.max(0, price - t.supplies - draw);
  const affordable =
    (!draw || t.supplies + draw - price <= carrying(c)) &&
    validExtras(c, order) &&
    (!winterOrders || temp < 0) &&
    (!order.quarters || (rest && !order.shelter && !order.warmth)) &&
    (!shortage || (!rest && !aid && !coats && !rescue && !extras));
  const capacity = carrying(c);
  const refill = studied(c, 'packing') && here === to && b.respect >= 50 ? 4 : 0;
  const gained = (kit && !order.sledges ? 9 + Math.round(activeRank(c, 'wagons') * 2) : 0) + refill;
  const supplies = Math.max(0, t.supplies + draw - price);
  const cash = Math.min(gained, Math.max(0, capacity - supplies));
  const protection = 1 - (b.winter + Number(coats > 0)) * 0.244;
  const cold = Math.min(1, Math.max(0, -temp) / 26);
  const local = bound(b.respect + (aid ? 6 : kit ? -2 : rescue ? 2 : 0) - Number(shortage > 0) * 3, 0, 100);
  // The next army has heard of the regiment but judges its service locally.
  const goodwill = here === to ? local : 50 + Math.round((local - 50) / 2);
  const grade =
    c.difficulty === 'story'
      ? 0.65
      : c.difficulty === 'imperial'
        ? 1.24
        : c.difficulty === 'guard'
          ? 1.11
          : 1;
  const toll =
    grade *
    (1 - 0.15 * commissioned(c, 'escort')) *
    (russian ? 1 : Math.max(0.47, Math.min(1, ready / 1120)));
  const orderly = rest ? 0.69 : force ? 1.16 : 1;
  const sheltered = order.warmth
    ? c.roster.filter((m) => !m.fallen && m.returnDay <= c.night && m.company + 1 === order.warmth).length
    : 0;
  const exposure =
    cold *
    protection *
    (1 - 0.1 * trained(c, 'passes') - 0.15 * trained(c, 'atlas')) *
    (russian ? 0.091 : 0.023) *
    (order.quarters ? 0 : order.shelter ? 0.5 : 1) *
    (1 - sheltered / Math.max(1, ready));
  const strain = cheap ? 0.017 : hearty ? -0.004 : 0,
    debt = bound(shortage / standard, 0, 1);
  const desert = bound(
    (russian ? (retreat ? 0.025 : 0.009) : current.wear) +
      debt * 0.027 +
      strain * 0.74 +
      Math.max(0, 42 - local) * 0.00038 +
      (force ? 0.006 : 0),
    0,
    0.105,
  );
  const sick = bound(
    (current.sick +
      (russian ? (retreat ? 0.016 : 0.004) : 0) +
      (force ? 0.016 : 0) +
      strain * 0.77 +
      debt * 0.036 +
      exposure * 0.8) *
      (1 - activeRank(c, 'surgeons') * 0.066) *
      (1 - 0.1 * activeRank(c, 'laundry')),
    0,
    0.13,
  );
  const leave = Math.round(
    ready *
      (1 - 0.1 * trained(c, 'guide') - 0.15 * trained(c, 'atlas')) *
      (order.surveyors ? 0.5 : 1) *
      desert *
      orderly *
      toll *
      (here === 'spain' ? 1 - local * 0.006 : 1),
  );
  const weather = Math.round(ready * (exposure + (russian ? 0.0025 : 0) + debt * 0.008) * orderly * toll);
  const illness = Math.round(ready * (1 - 0.1 * trained(c, 'hearth')) * sick * orderly * toll);
  const wounds = Math.max(0, survivors - ready);
  const gunTeams = c.history.at(-1)?.prizes?.filter(q=>q.order==='ward').length??0;
  const abandoned = Math.round(
    Math.max(0,wounds-8*gunTeams) *
      (rescue || order.sledges ? 0 : kit ? 0.173 : aid ? 0.072 : 0.043) *
      Math.max(0.01, 1 - activeRank(c, 'bearers') * 0.11) *
      toll,
  );
  const extra =
    gunTeams*8 +
    (rescue ? 18 + Math.round(4 * activeRank(c, 'bearers')) : 0) +
    (rest ? 15 + Math.round(3 * activeRank(c, 'beds')) : 0) +
    (here === 'austria' ? 12 : 0) +
    (order.leave ? 12 : 0) +
    (order.quarters ? 20 : 0);
  const levy = next.draft
    ? Math.min(
        340,
        Math.floor(b.replacements * 0.4) +
          next.draft +
          Math.floor((goodwill - 50) / 3) +
          (to === 'saxony' && here === 'russia' ? 124 : 0),
      )
    : 0;
  const quota = Math.max(0, ready - 90);
  const left = Math.min(leave, quota),
    lost = Math.min(weather, quota - left);
  return {
    ready,
    survivors,
    affordable,
    issued,
    price,
    shortage,
    draw,
    deposit,
    refill,
    exposureLosses: Math.min(lost, Math.round(ready * exposure * orderly * toll)),
    cash,
    supplies: supplies + cash - t.supplies,
    coats,
    protection,
    temp,
    goodwill,
    levy,
    left,
    lost,
    ill: Math.min(illness, quota - left - lost),
    abandoned,
    extra,
  };
}

// Only the march can remove soldiers outside battle. Keep their identity,
// deeds and XP. The roll of the missing is distinct from the memorial.
export function depart(c: Campaign, orders: Itinerary) {
  if (!ordered(c)) return;
  const p = prediction(c, orders),
    book = c.column!,
    t = c.baggage!;
  if (!p.affordable) return;
  const field = c.night + 1;
  const hash = (m: Soldier) => {
    let q = Math.imul(m.id + field * 7301, c.seed | 1);
    q ^= q >>> 16;
    q = Math.imul(q, 0x45d9f3b);
    q ^= q >>> 16;
    return (q >>> 0) / 4294967296;
  };
  const retain = (m: Soldier) =>
    hash(m) +
    Math.min(0.6, m.xp / 500) +
    (m.role !== 'private' ? 3 : 0) +
    (m.morale - 80) * 0.002 +
    (battery(c.companies[m.company].arm) ? 4 : mounted(c.companies[m.company].arm) ? 0.22 : 0);
  const marchers = c.roster
    .filter((m) => !m.fallen && m.returnDay <= c.night)
    .sort((a, b) => retain(a) - retain(b));
  const waiting = c.roster
    .filter((m) => !m.fallen && m.returnDay > c.night)
    .sort((a, b) => retain(a) - retain(b));
  const loss = (m: Soldier, reason: RoadLoss) => {
    m.fallen = field;
    m.struck = reason;
    delete m.curse;
    m.returnDay = 0;
    delete m.ailing;
    m.deeds.push(
      'Day ' +
        field +
        ' · ' +
        (reason === 'desertion'
          ? 'Missing on the march'
          : reason === 'wounds'
            ? 'Died of wounds on the road'
            : reason === 'exposure'
              ? 'Lost to exposure'
              : 'Died of disease'),
    );
  };
  let index = 0;
  for (let j = 0; j < p.left; j++) loss(marchers[index++], 'desertion');
  // Fuel protects this company from cold, not desertion or ordinary illness.
  if (orders.warmth && p.exposureLosses) {
    const remaining = marchers.splice(index);
    for (const m of remaining) if (m.company + 1 !== orders.warmth) marchers.push(m);
    for (const m of remaining) if (m.company + 1 === orders.warmth) marchers.push(m);
  }
  for (let j = 0; j < p.lost; j++) loss(marchers[index++], j < p.exposureLosses ? 'exposure' : 'disease');
  const bereaved=new Set<number>();
  for (let j = 0; j < p.abandoned; j++) {
    bereaved.add(waiting[j].company);
    loss(waiting[j], 'wounds');
  }
  if(bereaved.size)for(const m of c.roster)
    if(!m.fallen&&bereaved.has(m.company))m.morale=Math.max(30,m.morale-5);
  for (let j = 0; j < p.ill; j++) {
    const m = marchers[index++];
    m.returnDay = field + (hash(m) < 0.33 ? 2 : 1);
    m.ailing = true;
    m.deeds.push('Day ' + field + ' · ' + (p.temp < 0 ? 'Frostbite' : 'Sick on the march'));
  }
  t.supplies += p.supplies;
  if (p.coats) book.winter++;
  if (p.deposit) book.cached = true;
  if (p.draw) delete book.cached;
  book.condition = orders.pace;
  book.treated = 0;
  book.respect = p.goodwill;
  book.replacements = p.levy;
  delete book.draftees;
  const record = c.history.at(-1)!;
  const start = (record.column ??= {
    ready: p.ready,
    survivors: p.survivors,
    ended: p.ready,
    living: p.survivors,
    ration: p.issued,
    respect: book.respect,
  });
  start.next = {
    ...orders,
    died: p.lost + p.abandoned,
    left: p.left,
    sick: p.ill,
    recovered: 0,
    added: p.levy,
    ready: 0,
    survivors: 0,
    temperature: p.temp,
    supplies: p.supplies,
    respect: p.goodwill,
  };
  return { extra: p.extra, entry: start.next, waiting: p.survivors - p.ready - p.abandoned + p.ill };
}
export function arrive(c: Campaign, journey: ReturnType<typeof depart>) {
  for (const m of c.roster) if (m.ailing && m.returnDay <= c.night) delete m.ailing;
  if (!journey) return;
  // The departing hospital still cares for its patients through morning rounds.
  if (theatreKey(c, c.night - 1) !== theatreKey(c)) delete c.column!.commission;
  const { entry, waiting } = journey;
  Object.assign(entry, rolls(c));
  entry.recovered = waiting - (entry.survivors - entry.ready);
}
export function lastLeg(c: Campaign) {
  return c.history[c.night - 2]?.column?.next;
}
const count = (v: number, limit = 10000000) => Number.isSafeInteger(v) && v >= 0 && v <= limit;
const speed = (v: string) => ['steady', 'forced', 'rest'].includes(v);
export function validColumn(c: Campaign) {
  const b = c.column;
  if (
    b !== undefined &&
    !(
      b &&
      c.route &&
      c.baggage &&
      (b.commission === undefined || validCommission(b.commission, theatreKey(c, c.night))) &&
      count(b.winter, 3) &&
      (b.cached === undefined || (b.cached === true && !!studied(c, 'cache'))) &&
      count(b.respect, 100) &&
      count(b.replacements, 340) &&
      count(b.treated, 400) &&
      speed(b.condition) &&
      (b.draftees === undefined ||
        (b.recruits === c.night && count(b.draftees, Math.min(b.replacements, 96)))) &&
      (b.recruits === undefined || count(b.recruits, c.night))
    )
  )
    return false;
  for (const m of c.roster) {
    if (
      m.struck !== undefined &&
      (!m.fallen || !['desertion', 'exposure', 'disease', 'wounds'].includes(m.struck))
    )
      return false;
    if (m.ailing !== undefined && (m.ailing !== true || m.fallen || m.returnDay <= c.night)) return false;
  }
  return c.history.every((a, i) => {
    const r = a?.column;
    if (r === undefined) return true;
    if (
      !c.route ||
      !r ||
      ![r.ready, r.survivors, r.ended, r.living].every((n) => count(n)) ||
      r.ready > r.survivors ||
      r.ended > r.living ||
      !count(r.respect, 100) ||
      (r.commission !== undefined && !validCommission(r.commission, theatreKey(c, i + 1))) ||
      !['normal', 'hearty', 'lean'].includes(r.ration)
    )
      return false;
    const n = r.next;
    if (n === undefined) return true;
    return (
      !!n &&
      (a.won || i + 1 === waterlooDay(c)) &&
      i + 1 < c.night &&
      [n.died, n.left, n.sick, n.recovered, n.added, n.ready, n.survivors].every((x) => count(x)) &&
      (n.guard === undefined ||
        (Number.isSafeInteger(n.guard) &&
          !!c.guard &&
          n.guard ===
            (c.guard.since === i + 2 ? -1 : c.guard.returnDay === i + 2 ? 1 : 0) *
              c.guard.groups.reduce((v, k) => v + k.ids.length, 0))) &&
      n.ready <= n.survivors &&
      count(n.respect, 100) &&
      count(Math.abs(n.temperature), 90) &&
      count(Math.abs(n.supplies), 500) &&
      validExtras(c, n) &&
      speed(n.pace) &&
      ['balanced', 'patients', 'stores', 'relief'].includes(n.load) &&
      typeof n.coats === 'boolean'
    );
  });
}
