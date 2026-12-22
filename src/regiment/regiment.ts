import { detached } from './field-support';
import { isShell, type Shell } from './battery-orders';
import { studied } from './studies';
import { levelForPower, campLimit, tentCount } from './baggage';
import { rounds, validCareReport, type CareReport } from './care';
import { learnTradition, validTraditions, type KnowHow } from './traditions';
export { traditions, type Tradition } from './traditions';
import { type Pennant, validPennants, honours } from './colours';
import { guardSize, validGuard, rollWithGuard, commissionGuard, musterGuard, type Guard } from './guard';
import { validCommitment } from './imperial-reserve';
import { itinerary, waterlooDay } from './itinerary';
import { commissioned } from './commissions';
import { passage } from './passage';
import { validCurse, isolation, type Requiem } from './blight';
import { validCommand, type CommandReport } from './field-command';
import { validPrizes,settlePrizes,type PrizeGun } from './field-prizes';
import { validService, type Personal, type Citation, type Legacy } from './distinctions';
import { clinicGate, medicalTent } from './camp';
import {
  newBaggage,
  validBaggage,
  isDetail,
  carePlan,
  standing,
  troopBillets,
  stations,
  type Baggage,
  type SupplyReport,
} from './baggage';
import { deployLine, anchor, offLimits } from './deployment';
import {
  assigned,
  isPost,
  isPosition,
  positions as defences,
  isDoctrine,
  topTier,
  firstBranch,
  secondBranch,
  wallGain,
  type Doctrine,
} from './defences';
import { trained } from './attaches';
import { parapet } from './engineering';
import {
  allowance,
  arrive,
  depart,
  standardMarch,
  accompany,
  validColumn,
  closing,
  treatmentLeft,
  onMarch,
  ordered,
  type RoadLoss,
  type ColumnBook,
  type StrengthReturn,
  type Itinerary,
} from './column';
import { mapOffset, type Route, type Seals, validRoute, stageDay, workshop } from './road';
import {
  specialistArms,
  contracts,
  initialSize,
  capacity,
  priceEach,
  impactRadius,
  openingNames,
  type Contract,
  battery,
  mounted,
} from './units';
import { promotionSchedule, service, validTraining, type Training } from './growth';
import { request } from './objectives';
import {
  pointAt,
  dimensions,
  corners,
  touches,
  overlaps,
  sharesPost,
  validSpan,
  Site,
  Footprint,
} from './engineering';
import { landmarks } from './geography';
import { arena, water, onLake, existingForts, signalHills } from './world';
import {
  hospitals,
  fits,
  issue,
  validFittings,
  kitKeys,
  kitList,
  KitKey,
  positions,
  Standard,
  standards,
} from './quartermaster';
import {
  clamp,
  Difficulty,
  dist2,
  Formation,
  initialOrders,
  MAX_FILES,
  levels,
  fieldIndex,
  maps,
  order,
  Point,
  randomStream,
} from './world';

export const arms = {
  line: {
    name: 'Line infantry',
    badge: 'line',
    desc: 'Trained regulars. Dependable volleys and strong morale.',
    reach: 19,
    rate: 3.8,
    power: 1.06,
    grit: 1,
    hue: 0x22489b,
  },
  light: {
    name: 'Light infantry',
    badge: 'light',
    desc: 'Move quickly and fire at greater range. Fragile in a crowd.',
    reach: 23,
    rate: 3.25,
    power: 0.96,
    grit: 0.8,
    hue: 0x206056,
  },
  grenadier: {
    name: 'Grenadiers',
    badge: 'guard',
    desc: 'Stalwarts in close quarters. Heavy volleys stop several dead.',
    reach: 16,
    rate: 4.1,
    power: 1.55,
    grit: 1.32,
    hue: 0x283f78,
  },
  guard: {
    name: 'Old Guard',
    badge: 'crown',
    desc: 'Veteran elite. Extended reach, devastating volleys and nerves of steel.',
    reach: 22,
    rate: 3.35,
    power: 1.76,
    grit: 1.5,
    hue: 0x182e62,
  },
  ...specialistArms,
};
export type Arm = keyof typeof arms;
export const traits = {
  resolute: 'Resists the fear of close contact.',
  keen: 'Spots targets at greater distance.',
  swift: 'Moves faster when changing position.',
  lucky: 'More likely to survive a wound.',
  inspiring: 'Restores the courage of comrades as an officer.',
  tireless: 'Recovers more quickly after a volley.',
};
export const jobs = {
  private: 'Private',
  fifer: 'Fifer',
  bearer: 'Standard-bearer',
  drummer: 'Drummer',
  sapper: 'Sapper',
  torch: 'Torch bearer',
  medic: 'Surgeon',
  sergeant: 'Sergeant',
  officer: 'Captain',
};
export const jobsInfo = {
  private: 'Fights in the ranks.',
  drummer: 'Adds 0.6 morale per second within 16m. Up to two drum corps can combine.',
  fifer: 'Adds 10% march speed and reduces volley time by 3% within 16m. Two fifes can combine.',
  bearer:
    'Carries this company’s standard. Its bonus reaches companies within 16m. Losing the colours costs 12 morale. Recovery reach starts at 16m and grows with company level. Troops must rally before recovering their colours.',
  torch:
    'Legacy appointment converted to company torches.',
  sapper: 'Adds 6% durability to new works across the regiment. Up to ten sappers.',
  medic: 'Adds 10 percentage points to this company’s casualty survival chance.',
  sergeant: '+4% company power and +0.25 morale per second per sergeant.',
  officer: 'Restores 0.5 morale per second. Without a captain the volley cycle takes 12% longer.',
};
export type Job = keyof typeof jobs;
export type Trait = keyof typeof traits;
export type Soldier = {
  curse?: true;
  personal?: Personal;
  postedKills?: number;
  career?: true;
  id: number;
  name: string;
  home: string;
  age: number;
  company: number;
  trait: Trait;
  role: Job;
  /** A battery specialist travels on foot and never counts as a gun. */
  aide?: true;
  joined: number;
  served: number;
  kills: number;
  shots?: number;
  hits?: number;
  xp: number;
  morale: number;
  wounds: number;
  returnDay: number;
  struck?: RoadLoss;
  ailing?: true;
  fallen: number;
  deeds: string[];
};
export const priorities = { nearest: 'Nearest', fast: 'Fast', heavy: 'Heavy', leaders: 'Officers' };
export type Priority = keyof typeof priorities;
export type Company = {
  past?: number;
  standardXP?: number;
  orderXP?: number;
  record?: Partial<Record<Legacy, number>>;
  reserve?: boolean;
  career?: true | 'battery';
  training?: Training;
  priority?: Priority;
  shell?: Shell;
  fireMode?: 'free' | 'volley' | 'hold';
  name: string;
  arm: Arm;
  order: Formation;
  honours: string[];
  ribbons: number;
  gear: Record<KitKey, number>;
  fittings?: Partial<Record<KitKey, number>>;
  standard: Standard;
  pennant?: Pennant;
  pennants?: Pennant[];
  banners?: Standard[];
};
export const colours = {
  empire: { name: 'Imperial blue', coat: 0x1c4b98, trim: 0xd6322c, flag: '#245db1' },
  chasseurs: { name: 'Forest green', coat: 0x175552, trim: 0xd3ae47, flag: '#268172' },
  royal: { name: 'Madder red', coat: 0x9c2524, trim: 0xf3b947, flag: '#ca4032' },
};
export type Livery = keyof typeof colours;
export const fortifications = {
  ...defences,
  barricade: {
    name: 'Barricade',
    cost: 8,
    life: 315,
    desc: 'Stops the dead until they tear it down.',
    icon: 'fence',
  },
  rampart: {
    name: 'Rampart',
    cost: 28,
    life: 720,
    desc: 'Stone cover reduces harm to men within 4m by 25%. Withstands heavy crowds.',
    icon: 'wall',
  },
  gate: {
    name: 'Gatehouse',
    cost: 16,
    life: 415,
    desc: 'Opens for marching troops. Click in battle to hold it open. Shots and enemies can pass through the opening.',
    icon: 'gate',
  },
  barracks: {
    name: 'Barracks',
    cost: 48,
    life: 380,
    desc: 'Adds troop spaces and 3 field works. Surviving barracks travel with the regiment.',
    icon: 'tent',
  },
  aid: {
    name: 'Aid post',
    cost: 20,
    life: 170,
    desc: 'Heals nearby troops within 8 m. In campaigns, stretchers bring wounded here for treatment.',
    icon: 'medic',
  },
  wire: {
    name: 'Abatis',
    cost: 5,
    life: 118,
    desc: 'Slows and harms the dead as they pass.',
    icon: 'thorns',
  },
  beacon: {
    name: 'Brazier',
    cost: 12,
    life: 1,
    desc: 'Restores courage and adds 3m of sight within 10m.',
    icon: 'fire',
  },
};
export type Work = keyof typeof fortifications;
// Two engineer ranks and ten active sappers are attainable in the campaign.
const worksStrength = (rank: number, sappers: number) => 1 + rank * 0.35 + Math.min(10, sappers) * 0.06;
function maxWorkLife(w: Building) {
  const hp = Math.round(fortifications[w.kind].life * (worksStrength(2, 10) + 0.16));
  return isPost(w) ? hp + wallGain(w.kind) * ((w.tier ?? 1) - 1 + (w.masonry ?? 0)) : hp;
}
export type Building = Site & {
  kind: Work;
  tier?: number;
  steps?: number;
  masonry?: number;
  path?: Doctrine;
  wing?: Doctrine;
  life: number;
  max: number;
  cost: number;
  built: number;
};
export function oldForts(map: number): Building[] {
  return existingForts[map].map((i) => {
    const { x, z } = signalHills[map][i];
    const { life, cost } = fortifications.redoubt;
    return {
      x,
      z,
      kind: 'redoubt',
      ...(map < mapOffset ? { compact: true as const } : {}),
      angle: i === 0 ? -0.18 : 0.18,
      max: life,
      life: Math.floor(life * 0.42),
      cost,
      built: 0,
    };
  });
}
// Unlike the final wounded and fallen list, this counts each casualty
// where it happened. A soldier can return from the ward and be hit again.
export type Discipline = {
  holding: number;
  marching: number;
  forming: number;
  routed: number;
  breaks: number;
};
export type CompanyReport = {
  orderXP?: number;
  inCamp?: number;
  discipline?: Discipline;
  fielded: number;
  levels?: number;
  shots?: number;
  hits?: number;
  fallen: number;
  hurt: number;
  slain: number;
  xp: number;
  advanced: number;
  held: number;
};
export type AfterAction = {
  prizes?:PrizeGun[];
  fieldSupport?: import('./field-support').FieldSupport;
  enemyCare?: { returned: number; overrun: boolean; destroyed?: boolean };
  care?: CareReport;
  outcome?: 'held' | 'routed' | 'fallen' | 'withdrew';
  fled?: number;
  rallies?: number;
  campLost?: boolean;
  posting?: { fielded: number; reserved: number; cost: number; trainees: number; xp: number };
  penetrations?: number;
  column?: StrengthReturn;
  curse?: Requiem;
  citations?: Citation;
  command?: CommandReport;
  orders?: import('./field-orders').OrdersReport;
  duty?: import('./field-duty').DutyReport;
  support?: { fielded: number; lost: number; kills: number };
  supply?: SupplyReport;
  seals?: Seals;
  routed?: number;
  risen?: number;
  companies?: CompanyReport[];
  night: number;
  won: boolean;
  detachment?: number;
  kills: number;
  bounty?: number;
  hired?: number;
  spent?: number;
  lost: number[];
  hurt: number[];
  breach: number;
  star: number;
  starKills: number;
  stores: number;
  glory: number;
  record: string[];
  duration: number;
};
export type Campaign = {
  coop?: true;
  wing?: {
    train?:PrizeGun[];
    split: number;
    active: number[];
    kept: number[];
    partner: Pick<Campaign, 'tech' | 'standardRank' | 'baggage' | 'hospital' | 'livery'>;
  };
  column?: ColumnBook;
  baggage?: Baggage;
  expanded?: true;
  route?: Route;
  version: 1;
  seed: number;
  difficulty: Difficulty;
  name: string;
  motto: string;
  livery: Livery;
  night: number;
  stores: number;
  marks?: number;
  glory: number;
  refugees: number;
  expedition: number;
  roster: Soldier[];
  companies: Company[];
  works: Building[];
  history: AfterAction[];
  tech: KnowHow;
  standardRank?: number;
  status: 'camp' | 'defeat' | 'victory' | 'dawn';
  dispatch: string;
  blessing: number;
  nextId: number;
  guard?: Guard;
  detail?: { day: number; ids: number[] };
  deployment?: 'wide' | 'reserve';
  hospital: number;
};
const given =
  'Jean Louis Claude Antoine Émile Gabriel Jules Charles Henri André Étienne René Pierre Luc Jacques Nicolas Augustin Laurent Georges Aimé Antoine Eugène Sébastien Marcel Léon Frédéric Alexandre Auguste Victor Gaston Paul Mathieu Michel Pascal Étienne Yves Armand François Jean-Baptiste Guillaume Denis Albert Florian Marc Théodore Félix Édouard Félix Vincent Jean-Luc Albertin Maurice Maxime Adrien Emmanuel Noël Raoul Valentin Xavier'.split(
    ' ',
  );
const family =
  'Lefèvre Bernard Picard Besson Girard Dumas Boucher Duval Mercier Lambert Perrin Faure Robin Pascal Blanchard Marchand Guérin Lefort Fontaine Chevalier Breton Renard Brun Vasseur Charles Rivière Roy Millet Petit Leclerc Rousseau Beaumont Meyer Durand Gautier Fournier Legrand Clément Martin Dupuis Vallée Colin Vaillant Joubert Dubois Lacroix Moulin Simon Caron Morel Roux Richard Dumont Allard Moreau Laurent Olivier Laurent Lemaire Rivet Pelletier Lucas Gauthier Dufour Bonnet Morin Tessier Lavigne Denis Delaunay Hubert Brunet David Giraud Barbier Leroy Renaud Lemieux Legros Meunier Pons Lambert Aubry Leblanc Perrot Michaud Moreau Masson Cordier Blin Gagnon Chapuis Garnier Vidal Bertrand Leroux Deschamps Rivière Marceau Marchal'.split(
    ' ',
  );
const towns =
  'Lyon Paris Strasbourg Reims Metz Lille Marseille Dijon Rouen Troyes Caen Nantes Toulon Nancy Grenoble Avignon Brest Orléans Rennes Nice Bayonne'.split(
    ' ',
  );
export function addMan(c: Campaign, company: number, role: Job = 'private', founding = false, contracted = false) {
  if (!founding && c.column && (!contracted || closing(c)) && allowance(c) <= 0) throw new Error('No replacements available');
  const id = c.nextId++;
  const rng = randomStream(c.seed + id * 881);
  const pick = <T>(a: T[]) => a[Math.floor(rng() * a.length)];
  let name = pick(given) + ' ' + pick(family);
  for (let i = 0; i < 20 && c.roster.some((m) => m.name === name); i++)
    name = pick(given) + ' ' + pick(family);
  const man: Soldier = {
    ...(c.route?.grand ? { career: true as const } : {}),
    id,
    name,
    company,
    home: pick(towns),
    age: 18 + Math.floor(rng() * 17) + (role === 'officer' ? 9 : 0),
    role,
    trait: pick(Object.keys(traits)) as Trait,
    joined: c.night,
    served: 0,
    kills: 0,
    xp: 0,
    morale: founding ? 75 + Math.floor(rng() * 22) : 55 + Math.floor(rng() * 18),
    wounds: 0,
    returnDay: 0,
    fallen: 0,
    deeds: [],
  };
  if (c.column && !founding && !contracted && Number.isFinite(allowance(c))) {
    c.column.replacements--;
    if (c.column.draftees && c.column.replacements < c.column.draftees) {
      c.column.draftees--;
      man.morale = Math.min(man.morale, 45);
      man.deeds.push('Day ' + c.night + ' · Conscript');
    }
  }
  c.roster.push(man);
  return man;
}
export function newCampaign(
  seed = Math.floor(Math.random() * 0x7fffffff),
  difficulty: Difficulty = 'regular',
): Campaign {
  const names = ['La Garde', 'Les Bleus', 'Les Braves', 'Les Éclairs', 'La Patrie', 'Les Lions'];
  const specialties: Arm[] = ['light', 'line', 'line', 'light', 'grenadier', 'grenadier'];
  const c: Campaign = {
    version: 1,
    expanded: true,
    seed,
    difficulty,
    name: '9e Régiment de ligne',
    motto: 'Toujours debout',
    livery: 'empire',
    night: 1,
    stores: 82,
    hospital: 0,
    glory: 1,
    refugees: 100,
    expedition: -1,
    history: [],
    roster: [],
    works: oldForts(0),
    dispatch: '',
    blessing: 0,
    nextId: 1,
    companies: names.map((name, i) => ({
      name,
      arm: specialties[i],
      order: { ...initialOrders[i] },
      honours: [],
      ribbons: 0,
      gear: issue(),
      standard: 'eagle',
    })),
    tech: { maintenance: 0, drill: 0, watch: 0, hospital: 0, works: 0, fellowship: 0, train: 0 },
    status: 'camp',
  };
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < initialSize(specialties[i]); j++)
      addMan(
        c,
        i,
        j === 3
          ? 'officer'
          : j === 4
            ? 'bearer'
            : j === 15
              ? i % 2
                ? 'drummer'
                : 'fifer'
              : j === 11
                ? i % 2
                  ? 'medic'
                  : 'sapper'
                : 'private',
        true,
      );
  return c;
}
// Old saves bought a specialist. Keep that purchase and restore the soldier's musket.
export function migrateTorches(c: Campaign) {
  for (const co of c.companies) co.gear.torches ??= 0;
  const convert = (m: Soldier) => {
    if (m.role !== 'torch') return;
    const co = c.companies[m.company];
    if (co && fits(co, 'torches')) co.gear.torches = 1;
    m.role = 'private';
  };
  c.roster.forEach(convert);
  c.guard?.away.forEach(convert);
}

// The road army uses a broader front than the three compact classic maps.
// An older army receives its additional recruits exactly once. Existing
// veterans, casualties, wounds, costs and individual service records survive.
export function mobilise(c: Campaign) {
  migrateTorches(c);
  if (!c.route) for (const w of c.works) if (w.kind === 'redoubt') w.compact = true;
  if (!c.route || c.route.mobilised || c.column) return c;
  c.route.mobilised = true;
  for (let i = 0; i < c.companies.length; i++) {
    const co = c.companies[i],
      pos = co.order;
    const atDefault =
      (i < 6 && pos.x === initialOrders[i].x && pos.z === initialOrders[i].z) ||
      (i >= 6 && i <= 7 && Math.abs(pos.x) === 31 && pos.z === 1.2) ||
      (i === 8 && pos.x === 0 && pos.z === 9) ||
      (i > 8 && i < initialOrders.length && pos.x === initialOrders[i].x && pos.z === initialOrders[i].z);
    // A destroyed company must still be reconstituted by the player.
    if (!strength(c, i)) continue;
    const balance = Math.min(
      capacity(co.arm, c) - strength(c, i),
      initialSize(co.arm, c) - initialSize(co.arm),
    );
    for (let j = 0; j < balance; j++) addMan(c, i, 'private', c.night === 1);
    if (atDefault) co.order = anchor(fieldIndex(c), i, co.arm);
    else if (!battery(co.arm))
      co.order = order(
        pos,
        { ...pos, files: Math.min(MAX_FILES, Math.max(8, pos.files * 2)) },
        undefined,
        strength(c, i),
        fieldIndex(c),
      );
  }
  return c;
}
export const slots = (c: Campaign) =>
  c.route
    ? (c.route.custom ? 24 : 50) + (c.guard?.returnDay ? c.guard.groups.length : 0)
    : initialOrders.length;
export const billets = (c: Campaign) => (c.route ? 216 : 64);
export const markPrice = (c: Campaign) => (c.route ? 16 : 5);
export function newMarch(
  seed?: number,
  difficulty: Difficulty = 'regular',
  grand = false,
  calendar?: string,
) {
  const c = newCampaign(seed, difficulty);
  c.route = { scores: {} };
  c.baggage = newBaggage();
  if (grand) {
    c.route.grand = true;
    if (calendar) c.route.itinerary = calendar;
    for (const co of c.companies) co.career = true;
    for (const m of c.roster) m.career = true;
  }
  mobilise(c);
  c.works = oldForts(fieldIndex(c));
  c.stores = 122 + contracts.hussar + contracts.cuirassier + contracts.twelve;
  enlist(c, 'hussar');
  enlist(c, 'cuirassier');
  enlist(c, 'twelve');
  deployLine(c);
  return c;
}
// Short scenarios and drills can still muster the nine-company base roster.
// A new playable Russian column assembles its entire force before crossing.
export function newExpedition(
  seed?: number,
  difficulty: Difficulty = 'regular',
  grand = false,
  calendar?: string,
  mobilized = false,
) {
  const c = newMarch(seed, difficulty, grand, calendar);
  // A detached army joining the late war has missed the years of recruiting.
  // Give it its own full muster. Nobody is added to an ongoing Grand Campaign.
  if (!grand || itinerary(c).late || mobilized) {
    const baggage = c.baggage!;
    Object.assign(baggage.rank, {
      billets: levelForPower('billets', 6),
      ward: 1,
      beds: levelForPower('beds', 2),
      bearers: 1,
      surgeons: 1,
      wagons: levelForPower('wagons', 2),
      kitchen: 1,
    });
    c.hospital = 1;
    baggage.supplies = 132;
    c.stores = 3000;
    const reinforcement: Contract[] = [
      'six',
      'line',
      'line',
      'grenadier',
      'grenadier',
      'light',
      'twelve',
      'line',
      'line',
      'cuirassier',
      'twentyFour',
      'line',
      'light',
      'grenadier',
      'line',
    ];
    for (const arm of reinforcement) enlist(c, arm);
    for (const [i, co] of c.companies.entries()) {
      if (battery(co.arm)) recruit(c, i, 5 - strength(c, i));
      co.gear.muskets = grand ? 2 : 1;
      if (grand) co.gear.armour = 1;
      co.gear.bayonets = mounted(co.arm) || battery(co.arm) ? 0 : 1;
    }
    c.stores = 288;
    for (const m of c.roster) m.morale = Math.max(77, m.morale);
    deployLine(c);
  }
  if (calendar === 'belgium') {
    const groups = [0, 1].map((from) => {
      const ids = Array.from({ length: 48 }, () => {
        const m = addMan(c, from, 'private', true);
        m.xp = 88 + (m.id % 50);
        m.deeds.push('Imperial Guard · Recalled to France');
        return m.id;
      });
      return { from, ids, credit: 672 };
    });
    c.guard = { since: 1, groups, away: c.roster.splice(-96) };
    musterGuard(c);
    deployLine(c);
  }
  return accompany(c);
}
export const newGrand = (seed?: number, difficulty: Difficulty = 'regular') =>
  newMarch(seed, difficulty, true);
export function fit(c: Campaign, m: Soldier) {
  return !m.fallen && m.returnDay <= c.night;
}
export function available(c: Campaign, ci?: number) {
  return c.roster.filter((m) => fit(c, m) && (ci === undefined || m.company === ci));
}
export function wounded(c: Campaign) {
  return c.roster.filter((m) => !m.fallen && m.returnDay > c.night);
}
export function strength(c: Campaign, ci: number) {
  return c.roster.filter((m) => m.company === ci && !m.fallen && !m.aide).length;
}
export const thresholds = [0, 10, 28, 60, 110];
export function experience(m: Soldier) {
  return thresholdsFor(m).reduce((rank, xp, i) => (m.xp >= xp ? i : rank), 0);
}
export const careerThresholds = [0, 28, 72, 134, 210, 308, 426, 562, 718, 894, 1090, 1306];
export const thresholdsFor = (m: Soldier) => (m.career ? careerThresholds : thresholds);
export const grades = [
  'Untried',
  'Regular',
  'Veteran',
  'Elite',
  'Legend',
  'Chosen',
  'Eagle Guard',
  'Grenadier Guard',
  'Young Guard',
  'Middle Guard',
  'Old Guard',
  'Immortal',
];
export function gradeName(m: Soldier, grade = experience(m)) {
  if (!m.career) return grades[grade];
  return [
    'Volunteer',
    'Regular',
    'Trained',
    'Seasoned',
    'Veteran',
    'Elite',
    'Chosen',
    'Eagle Guard',
    'Young Guard',
    'Middle Guard',
    'Old Guard',
    'Immortal',
  ][grade];
}
export const MAX_COMPANY = capacity('line');
export const barracksCount = troopBillets;
export const enlisted = (c: Campaign) => c.roster.reduce((n, m) => n + Number(!m.fallen), 0);
export const troopCap = (c: Campaign) =>
  (c.route ? 960 : 320) + Math.round(barracksCount(c) * billets(c)) + guardSize(c);
export const openBillets = (c: Campaign) => Math.max(0, troopCap(c) - enlisted(c));
export const freePlaces = (c: Campaign) => Math.min(allowance(c), openBillets(c));
const workLimit = (c: Campaign) =>
  (c.route ? 96 : 48) + 2 * commissioned(c, 'pioneers') + 3 * (c.tech.engineers ?? 0);
export const workCap = (c: Campaign) =>
  Math.min(c.route ? 96 : 48, 24 + Math.round(barracksCount(c) * 3)) +
  2 * commissioned(c, 'pioneers') +
  3 * (c.tech.engineers ?? 0);
export const standingWorks = (c: Campaign) => c.works.reduce((n, w) => n + Number(w.life > 0), 0);
export function underCanvas(c: Campaign, w: Building) {
  return (
    w.kind === 'barracks' &&
    w.life > 0 &&
    (enlisted(c) > troopCap(c) - billets(c) || standingWorks(c) - 1 > workCap(c) - 3)
  );
}
// A small detachment can form around an officer, colours and a first file.
// Artillery contracts still supply whole batteries.
export function companyOffer(c: Campaign, k: Contract, spaces = openBillets(c)) {
  const full = initialSize(k, c);
  const minimum = c.route?.grand && !c.route.custom && !battery(k) ? 8 : full;
  const size = Math.min(full, Math.max(minimum, spaces));
  return { size, full, cost: Math.ceil(contracts[k] * size / full), short: Math.max(0, minimum - spaces) };
}
export function enlist(c: Campaign, k: Contract) {
  const id = c.companies.length;
  if (c.status !== 'camp' || id >= slots(c) || !Object.hasOwn(contracts, k) || closing(c)) return -1;
  const offer = companyOffer(c, k);
  if (offer.short || c.stores < offer.cost) return -1;
  const name = openingNames[id - 6 - (c.guard?.returnDay ? c.guard.groups.length : 0)];
  c.companies.push({
    ...(c.route?.grand ? { career: impactRadius(k) ? ('battery' as const) : (true as const) } : {}),
    name,
    arm: k,
    order: c.route
      ? anchor(fieldIndex(c), id, k)
      : {
          ...initialOrders[id],
          ...(!battery(k) && !mounted(k) ? { files: 10 } : {}),
          ...(battery(k) ? { spread: 2.3 } : mounted(k) ? { spread: 1.66 } : {}),
        },
    honours: [],
    ribbons: 0,
    gear: issue(),
    standard: 'eagle',
  });
  for (let j = 0; j < offer.size; j++)
    addMan(
      c,
      id,
      j === 0
        ? 'officer'
        : j === 1
          ? 'bearer'
          : j === 7 && !mounted(k)
            ? k === 'light'
              ? 'fifer'
              : 'drummer'
            : 'private',
      false,
      true,
    );
  if (c.route) deployLine(c, [id]);
  c.stores -= offer.cost;
  return id;
}
// Re-check the footprint when a new rear rank becomes necessary.
export function align(c: Campaign, ci: number) {
  const co = c.companies[ci];
  if (!co.order.station) co.order = order(co.order, co.order, undefined, strength(c, ci), fieldIndex(c));
}
export function recruit(c: Campaign, ci: number, n = 5) {
  if (c.status !== 'camp' || !c.companies[ci] || !Number.isFinite(n)) return 0;
  const arm = c.companies[ci].arm,
    cost = priceEach(arm, c);
  const count = Math.max(
    0,
    Math.min(Math.floor(n), freePlaces(c), capacity(arm, c) - strength(c, ci), Math.floor(c.stores / cost)),
  );
  for (let i = 0; i < count; i++) addMan(c, ci);
  if (count) align(c, ci);
  c.stores -= count * cost;
  return count;
}
// Restore losses before expanding past starting strength. Counting a fresh
// three-piece battery against its eight-piece ceiling would take the entire
// opening budget from the infantry. Wounded men keep their places.
export function fullDraft(c: Campaign) {
  const rows = c.companies.map((co, id) => ({
    id,
    have: 0,
    initial: initialSize(co.arm, c),
    limit: capacity(co.arm, c),
    price: priceEach(co.arm, c),
    add: 0,
  }));
  for (const m of c.roster) if (!m.fallen && !m.aide) rows[m.company].have++;
  const missing = rows.reduce((sum, r) => sum + Math.max(0, r.limit - r.have), 0);
  const places = c.status === 'camp' ? freePlaces(c) : 0;
  let count = 0,
    cost = 0;
  while (count < places && count < missing) {
    let best: (typeof rows)[number] | undefined;
    for (const row of rows) {
      if (row.have + row.add >= row.limit || cost + row.price > c.stores) continue;
      const gap = best ? (row.have + row.add) * best.initial - (best.have + best.add) * row.initial : 0;
      if (!best || gap < 0 || (!gap && row.price < best.price)) best = row;
    }
    if (!best) break;
    best.add++;
    cost += best.price;
    count++;
  }
  return { orders: rows.filter((r) => r.add > 0), count, cost, missing };
}
export function reinforceAll(c: Campaign) {
  const draft = fullDraft(c);
  for (const row of draft.orders) recruit(c, row.id, row.add);
  return draft;
}
export function treat(c: Campaign, m: Soldier) {
  if (
    c.status !== 'camp' ||
    m.fallen ||
    m.curse ||
    m.returnDay <= c.night ||
    c.stores < 2 ||
    treatmentLeft(c) < 1 ||
    (c.baggage && !standing(c, 'ward'))
  )
    return false;
  if (onMarch(c)) c.column!.treated++;
  delete m.ailing;
  m.returnDay = 0;
  c.stores -= 2;
  return true;
}
export function absentCaptain(c: Campaign, company: number) {
  return c.roster.find((m) => m.company === company && !m.fallen && m.role === 'officer' && !fit(c, m));
}
export function appointment(c: Campaign, m: Soldier, job: Job, roll: readonly Soldier[] = c.roster) {
  if (
    c.status !== 'camp' ||
    m.fallen ||
    m.returnDay > c.night ||
    job === 'private' ||
    (job !== 'torch' && !Object.hasOwn(positions, job))
  )
    return 'Unavailable';
  if (job === 'torch') return 'Buy torches under Gear';
  if (m.role === job) return 'Serving';
  if (m.role === 'officer' || (job !== 'officer' && m.role !== 'private')) return 'Occupied';
  const p = positions[job];
  const serving = roll.filter((o) => o.company === m.company && !o.fallen && o.role === job);
  if (serving.length >= p.limit && !(job === 'officer' && absentCaptain(c, m.company)))
    return serving.every((o) => !fit(c, o)) ? 'In hospital' : 'Post filled';
  if (m.xp < p.xp) return p.xp + ' XP needed';
  if (c.stores < p.cost) return p.cost + ' crowns';
  return '';
}
// The adjutant suggests a name. The player can also appoint anyone from their record.
export function nominee(
  c: Campaign,
  company: number,
  job: Exclude<Job, 'private'>,
  roll: readonly Soldier[] = c.roster,
) {
  if (job === 'torch') return;
  const posting = positions[job];
  const score = (m: Soldier) => {
    if (job === 'officer')
      return m.xp + (m.trait === 'inspiring' ? 35 : 0) + (m.role === 'sergeant' ? 10 : 0);
    if (job === 'sergeant' || job === 'bearer') return m.xp;
    return (m.trait === 'lucky' ? 6 : 0) - m.xp;
  };
  return roll
    .filter((m) => m.company === company && fit(c, m))
    .filter(
      (m) => (m.role === 'private' || (job === 'officer' && m.role === 'sergeant')) && m.xp >= posting.xp,
    )
    .sort((a, b) => score(b) - score(a) || a.id - b.id)[0];
}
export function commission(c: Campaign, m: Soldier, job: Job) {
  if (job === 'private' || job === 'torch' || appointment(c, m, job)) return false;
  const previous = job === 'officer' ? absentCaptain(c, m.company) : undefined;
  c.stores -= positions[job].cost;
  m.role = job;
  if (previous) {
    const n = c.roster.filter(
      (other) => other.company === m.company && !other.fallen && other.role === 'sergeant',
    ).length;
    previous.role = n < positions.sergeant.limit ? 'sergeant' : 'private';
    previous.deeds.push('Day ' + c.night + ' · Relieved by ' + m.name + ' while wounded');
  }
  m.deeds.push('Day ' + c.night + ' · Appointed ' + jobs[job]);
  m.morale = 100;
  return true;
}
export function standDown(c: Campaign, m: Soldier) {
  if (c.status !== 'camp' || m.fallen || m.aide || m.role === 'private' || m.role === 'officer') return false;
  m.deeds.push('Day ' + c.night + ' · Stood down as ' + jobs[m.role]);
  m.role = 'private';
  return true;
}
export function train(c: Campaign, i: number, arm: Arm) {
  const co = c.companies[i];
  if (
    c.status !== 'camp' ||
    !co ||
    !Object.hasOwn(arms, arm) ||
    co.arm === arm ||
    mounted(arm) ||
    battery(arm) ||
    mounted(co.arm) ||
    battery(co.arm) ||
    c.stores < (arm === 'guard' ? 38 : 15) ||
    (arm === 'guard' && co.ribbons < 3)
  )
    return false;
  c.stores -= arm === 'guard' ? 38 : 15;
  co.arm = arm;
  delete co.shell;
  return true;
}
export const learn = learnTradition;
export const expenses = (c: Campaign, k: Work) =>
  Math.max(
    2,
    fortifications[k].cost -
      trained(c, 'braces') -
      trained(c, 'salvage') -
      (isPosition(k) ? 2 * (c.tech.stock ?? 0) : 0) -
      c.tech.works * 3 -
      2 * commissioned(c, 'pioneers'),
  );
export const closestBuilding = (c: Campaign, p: Point) =>
  c.works.find((w) => w.life > 0 && touches(w, p)) ?? c.works.find((w) => w.life > 0 && touches(w, p, 0.5));
export function occupiedBy(site: Footprint, p: Point) {
  return site.kind === 'redoubt' ? parapet(site, p) : touches(site, p, 0.16);
}
function checkSite(c: Campaign, site: Footprint, fighting = false) {
  if (!c.route && site.kind === 'redoubt') site = { ...site, compact: true };
  if ((site.kind === 'aid' || site.kind === 'barracks') && detached(c)) return 'The train stayed behind';
  const bounds = arena(fieldIndex(c));
  if (
    !Number.isFinite(site.x) ||
    !Number.isFinite(site.z) ||
    !Number.isFinite(site.angle ?? 0) ||
    !validSpan(site) ||
    corners(site).some((p) => Math.abs(p.x) > bounds.right || p.z < bounds.front || p.z > bounds.rear)
  )
    return 'Build inside the clearing';
  if (
    c.route &&
    site.z > bounds.rear - 18 &&
    !detached(c) &&
    Array.from({ length: tentCount(c) }, (_, i) => i).some((i) =>
      touches(site, clinicGate(medicalTent(fieldIndex(c), i), 1).entrance, 1.4),
    )
  )
    return 'Keep the hospital entrance clear';
  const cornersOfSite = corners(site);
  if (c.route && cornersOfSite.some((p) => offLimits(fieldIndex(c), fighting, p)))
    return fighting ? 'Leave the enemy arrival zone clear' : 'Build inside the blue deployment line';
  if (
    landmarks(fieldIndex(c)).some(
      (f) =>
        cornersOfSite.some((p) => Math.abs(p.x - f.x) < f.w + 0.6 && Math.abs(p.z - f.z) < f.d + 0.6) ||
        touches(site, f, 2.5),
    )
  )
    return 'Leave space around buildings and rocks';
  if ((site.kind === 'redoubt' || isPosition(site.kind)) && touches(site, request(stageDay(c), c), 0.85))
    return 'Keep the outpost clear';
  if (site.z < 0 || cornersOfSite.some((p) => p.z < 0)) {
    const { w, d } = dimensions(site.kind, site);
    for (let u = 0; u <= Math.ceil(w * 2); u++)
      for (let v = 0; v <= Math.ceil(d * 2); v++) {
        const p = pointAt(site, w * ((u * 2) / Math.ceil(w * 2) - 1), d * ((v * 2) / Math.ceil(d * 2) - 1));
        if (onLake(p.x, p.z, fieldIndex(c))) return 'Build on the shore · Thin ice';
        if (water(p.x, p.z, fieldIndex(c), 0.07)) return 'Choose dry ground or a bridge';
      }
  }
  if (c.works.some((w) => w.life > 0 && overlaps(w, site) && !sharesPost(w, site)))
    return 'Too close to another work';
  return '';
}

// Personnel yield to the engineers. Terrain, enemy contact and existing
// works still restrict a site. Battle resolves crowded slots on the new grid.
export const aidLocked = (c: Campaign) => !!c.route && !c.route.custom && !studied(c, 'nursing');
export function plan(c: Campaign, sites: Footprint[], _positions?: Point[], fighting = false) {
  const cost = sites.reduce((sum, p) => sum + expenses(c, p.kind), 0);
  let reason =
    sites.length === 0
      ? 'Choose a site'
      : aidLocked(c) && sites.some((s) => s.kind === 'aid')
        ? 'Research Field nursing in camp'
        : sites.some((s) => s.kind === 'barracks') &&
            sites.filter((s) => s.kind === 'barracks').length + barracksCount(c) > (c.route ? 12 : 8)
          ? 'Barracks complete'
          : sites.length + standingWorks(c) >
              Math.min(workLimit(c), workCap(c) + sites.filter((s) => s.kind === 'barracks').length * 3)
            ? workCap(c) === workLimit(c)
              ? 'Works limit reached'
              : 'Build barracks for more space'
            : cost > c.stores
              ? 'Insufficient crowns'
              : '';
  if (!reason)
    for (const [i, site] of sites.entries()) {
      reason = checkSite(c, site, fighting);
      if (!reason && sites.slice(0, i).some((other) => overlaps(other, site))) reason = 'Sections overlap';
      if (reason) break;
    }
  return { cost, reason };
}

export function placement(c: Campaign, p: Site, kind: Work) {
  return plan(c, [{ ...p, kind }]).reason;
}
export function buildRun(c: Campaign, sites: Footprint[], positions?: Point[], fighting = false) {
  if (c.status !== 'camp') return false;
  const check = plan(c, sites, positions, fighting);
  if (check.reason) return false;
  const sappers = available(c).filter((m) => m.role === 'sapper').length;
  const scale = worksStrength(c.tech.works, sappers) + 0.08 * (c.tech.foundations ?? 0);
  if (c.works.some((w) => w.life <= 0)) c.works = c.works.filter((w) => w.life > 0);
  for (const { x, z, kind, angle = 0, span } of sites) {
    const life = Math.round(fortifications[kind].life * scale);
    c.works.push({
      x,
      z,
      angle,
      kind,
      ...(span !== undefined ? { span } : {}),
      ...(!c.route && kind === 'redoubt' ? { compact: true as const } : {}),
      life,
      max: life,
      cost: expenses(c, kind),
      built: c.night,
    });
  }
  c.stores -= check.cost;
  return true;
}
export function build(c: Campaign, p: Site, kind: Work) {
  return buildRun(c, [{ ...p, kind }]);
}
export const repairPrice = (w: Building) => Math.ceil((1 - w.life / w.max) * w.cost * 0.6);
export const salvage = (c: Campaign, w: Building) =>
  w.built === 0
    ? 0
    : Math.floor(
        ((w.cost * w.life) / w.max) * (w.built === c.night ? 1 : 0.5 + 0.05 * (c.tech.salvage ?? 0)),
      );
export function repair(c: Campaign, p: Point) {
  const w = closestBuilding(c, p);
  if (c.status !== 'camp' || !w || w.life >= w.max || repairPrice(w) > c.stores) return false;
  c.stores -= repairPrice(w);
  w.life = w.max;
  return true;
}

export function dismantle(c: Campaign, p: Point) {
  const w = closestBuilding(c, p);
  if (c.status !== 'camp' || !w) return false;
  if (underCanvas(c, w)) return false;
  if (isPost(w)) for (const co of c.companies) if (assigned(co.order, w)) delete co.order.station;
  c.works.splice(c.works.indexOf(w), 1);
  c.stores += salvage(c, w);
  return true;
}
export function lit(c: Campaign, p: Point) {
  return c.works.some((w) => w.kind === 'beacon' && dist2(w, p) <= 100);
}
export const trips = [
  {
    name: 'Quartermaster’s cart',
    icon: 'cart',
    benefit: '+35 crowns',
    detail: 'The abandoned carts are half buried in snow. The provisions inside are dry.',
  },
  {
    name: 'Stragglers',
    icon: 'people',
    benefit: 'Up to 10 recruits',
    detail: 'Stragglers from a dispersed battalion are available to reinforce the regiment.',
  },
  {
    name: 'The field chapel',
    icon: 'medic',
    benefit: 'Heal all • +12 morale',
    detail: 'The sisters open the old infirmary to the regiment. For once the men can sleep.',
  },
  {
    name: 'The lost eagle',
    icon: 'flag',
    benefit: '+2 renown • a risk of injury',
    detail:
      'The colours of another regiment hang in the trees. Returning them could cost two men a night in the infirmary.',
  },
  {
    name: 'The bell tower',
    icon: 'eye',
    benefit: 'Slower horde tonight',
    detail: 'A lookout above the road gives the regiment more time to prepare for an attack.',
  },
];
export function expeditions(c: Campaign) {
  return [0, 1 + ((c.night - 1) % 4), 1 + (c.night % 4)].filter((i) => i !== 1 || !closing(c));
}
export function expedition(c: Campaign, i: number) {
  if (c.status !== 'camp' || c.expedition !== -1 || !expeditions(c).includes(i)) return false;
  c.expedition = i;
  c.dispatch = trips[i].benefit;
  if (i === 0) c.stores += 35;
  if (i === 1) {
    let count = 0;
    for (; count < 10; count++) {
      const sizes = c.companies.map((unit, j) =>
        mounted(unit.arm) || battery(unit.arm) ? Infinity : strength(c, j),
      );
      const min = Math.min(...sizes);
      if (min >= capacity('line', c) || !freePlaces(c)) break;
      addMan(c, sizes.indexOf(min));
    }
    c.companies.forEach((_, i) => align(c, i));
    c.stores += (10 - count) * 3;
    c.dispatch = count + ' joined the ranks' + (count === 10 ? '' : ' • +' + (10 - count) * 3 + ' crowns');
  }
  if (i === 2)
    for (const m of c.roster)
      if (!m.fallen) {
        if (!m.curse && (!onMarch(c) || m.returnDay <= c.night || treatmentLeft(c) > 0)) {
          if (onMarch(c) && m.returnDay > c.night) c.column!.treated++;
          m.returnDay = 0;
          delete m.ailing;
        }
        m.morale = Math.min(100, m.morale + 12);
      }
  if (i === 3) {
    c.glory += 2;
    const group = available(c).filter((m) => m.role === 'private');
    const rng = randomStream(c.seed + c.night * 72);
    const hurt: string[] = [];
    for (let j = 0; j < 2 && group.length > 1 && rng() < 0.68; j++) {
      const m = group.splice(Math.floor(rng() * group.length), 1)[0];
      m.returnDay = c.night + 1;
      m.wounds++;
      hurt.push(m.name);
    }
    c.dispatch = '+2 renown • ' + (hurt.length ? hurt.join(' and ') + ' wounded' : 'All returned safely');
  }
  if (i === 4) c.blessing = 1;
  return true;
}
function morningRounds(c: Campaign, extra = 0) {
  const beds = c.baggage
    ? standing(c, 'ward')
      ? carePlan(c, true).discharge
      : 0
    : hospitals[c.hospital].beds + c.tech.hospital + 3 * (c.tech.rounds ?? 0);
  let screened = 0;
  for (const m of c.roster)
    if (m.curse) {
      if (m.returnDay <= c.night) {
        delete m.curse;
        continue;
      }
      if (screened < isolation(c) * 5) {
        screened++;
        delete m.curse;
        m.returnDay = 0;
      }
    }
  const recovered = wounded(c)
    .filter((m) => !m.curse)
    .sort((a, b) => rounds(c, a, b))
    .slice(0, beds + extra);
  for (const m of recovered) m.returnDay = 0;
  return { screened, recovered };
}
// Preview the same journey and medical rounds, without cloning old casualty
// records, moving a formation or mutating a soldier's service history.
export function arrivalPreview(c: Campaign, orders: Itinerary) {
  if (!ordered(c)) return;
  const last = c.history.at(-1)!;
  const copy: Campaign = {
    ...c,
    column: { ...c.column! },
    baggage: { ...c.baggage!, fractions: { ...c.baggage?.fractions } },
    history: [...c.history.slice(0, -1), { ...last, column: last.column && { ...last.column } }],
    roster: c.roster.filter((m) => !m.fallen).map((m) => ({ ...m, deeds: [] })),
  };
  const journey = depart(copy, orders);
  if (!journey) return;
  copy.night++;
  morningRounds(copy, journey.extra);
  if (copy.guard?.away.length && itinerary(copy).dispatchAt(copy.night).chapter === 'belgium') {
    copy.guard = structuredClone(copy.guard);
    copy.companies = copy.companies.map((co) => ({ ...co }));
  }
  transferGuard(copy, journey);
  arrive(copy, journey);
  return journey.entry;
}
function transferGuard(c: Campaign, journey: ReturnType<typeof depart>) {
  if (!journey) return false;
  const previous = c.roster.length;
  commissionGuard(c);
  if (c.guard?.away.length && itinerary(c).dispatchAt(c.night).chapter === 'belgium') musterGuard(c);
  if (c.roster.length !== previous) journey.entry.guard = c.roster.length - previous;
  return c.roster.length > previous;
}

export function canWithdraw(c: Campaign) {
  return (
    !c.route?.replay &&
    c.status === 'defeat' &&
    c.night === waterlooDay(c) &&
    c.history[c.night - 1]?.won === false
  );
}

// A lost battle can be accepted only here. Preserve the casualty roll,
// leave the medal book empty, and regroup with the Army of the Loire.
export function withdrawToLoire(c: Campaign) {
  if (!canWithdraw(c)) return false;
  c.status = 'dawn';
  const advanced = nextDay(c, { ...standardMarch(), pace: 'forced' });
  if (!advanced) {
    c.status = 'defeat';
    return false;
  }
  c.refugees = Math.max(c.refugees, 60);
  c.stores += 96;
  c.dispatch = 'Waterloo lost · The Army of the Loire sends a relief convoy and 96 crowns';
  return true;
}
export function nextDay(c: Campaign, route: Itinerary = standardMarch()) {
  if (c.status !== 'dawn' && c.status !== 'victory') return false;
  if (c.route?.custom && c.night >= workshop.stages.length) return false;
  if (itinerary(c).solo && c.night >= itinerary(c).grandLength) return false;
  const chart = ordered(c);
  const journey = chart ? depart(c, route) : undefined;
  if (chart && !journey) return false;
  const oldMap = fieldIndex(c);
  c.night++;
  delete c.detail;
  if (c.column && !journey) {
    delete c.column.draftees;
    delete c.column.commission;
  }
  if (c.route) {
    delete c.route.posting;
    delete c.route.alternate;
    delete c.route.relief;
  }
  c.status = 'camp';
  c.dispatch = '';
  c.expedition = -1;
  c.blessing = 0;
  if (fieldIndex(c) !== oldMap) {
    const returned = c.works.reduce(
      (s, w) =>
        s +
        (w.built && w.kind !== 'barracks'
          ? Math.floor(((0.5 + 0.05 * (c.tech.salvage ?? 0)) * w.cost * w.life) / w.max)
          : 0),
      0,
    );
    c.stores += returned;
    c.dispatch = 'Arrived at ' + maps[fieldIndex(c)].name + ' • ' + returned + ' crowns salvaged';
    const tents = c.works.filter((w) => w.kind === 'barracks' && w.life > 0);
    c.works = oldForts(fieldIndex(c));
    // Transfer the existing structures, including damage. Re-pitch a tent
    // on the rear road if the next river or redoubt occupies its old spot.
    for (const tent of tents) {
      if (checkSite(c, tent)) {
        for (let x = -59; x <= 60; x += 7) {
          const site = { ...tent, x, z: 10.8, angle: 0 };
          if (!checkSite(c, site)) {
            Object.assign(tent, site);
            break;
          }
        }
      }
      c.works.push(tent);
    }
    for (const co of c.companies) if (co.order.station) delete co.order.station;
    if (c.route) deployLine(c);
  } else c.works = c.works.filter((w) => w.life > 0);
  const treatment=settlePrizes(c);
  const { screened, recovered } = morningRounds(c, journey?.extra??treatment);
  if (transferGuard(c, journey)) deployLine(c);
  arrive(c, journey);
  if (screened) c.dispatch += (c.dispatch ? ' • ' : '') + screened + ' cleared of black fever';
  if (recovered.length)
    c.dispatch += (c.dispatch ? ' • ' : '') + recovered.length + ' discharged from hospital';
  return true;
}
// Saves are local or explicitly chosen JSON files. Validate the whole payload before
// replacing a playable campaign. Keep name/motto text escaped at the view boundary.
export function validate(c: Campaign): boolean {
  const whole = (n: number, max = 1e8) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const text = (s: string, max = 256) => typeof s === 'string' && s.length <= max;
  const notes = (a: string[]) => Array.isArray(a) && a.every((v) => text(v));
  const own = (o: object, k: string) => typeof k === 'string' && Object.hasOwn(o, k);
  // Earlier saves have no shot ledger. Keep their service and kills intact.
  const ledger = (p: { shots?: number; hits?: number }) =>
    (p.shots === undefined && p.hits === undefined) ||
    (typeof p.shots === 'number' && whole(p.shots) && typeof p.hits === 'number' && whole(p.hits, p.shots));
  const returns = (d?: Discipline) =>
    d === undefined || (!!d && [d.holding, d.marching, d.forming, d.routed, d.breaks].every((n) => whole(n)));
  if (
    c?.route?.custom !== undefined &&
    (!workshop.edition || c.route.custom !== workshop.edition || !c.route.grand)
  )
    return false;
  if (
    c?.detail !== undefined &&
    (!c.route ||
      c.route.custom ||
      !c.detail ||
      !whole(c.detail.day) ||
      !Array.isArray(c.detail.ids) ||
      !Array.isArray(c.companies) ||
      !c.detail.ids.length ||
      new Set(c.detail.ids).size !== c.detail.ids.length ||
      !c.detail.ids.every((i) => whole(i, c.companies.length - 1)))
  )
    return false;
  if (
    c?.deployment !== undefined &&
    (!c.route || c.route.custom || (c.deployment !== 'wide' && c.deployment !== 'reserve'))
  )
    return false;
  const bounds = arena(
    c?.route && Number.isSafeInteger(c.night) && c.night > 0 && !c.route.replay
      ? fieldIndex(c)
      : c?.route
        ? 3
        : 0,
  );
  const place = (p: Point) =>
    !!p &&
    Number.isFinite(p.x) &&
    Math.abs(p.x) <= bounds.right + 1 &&
    Number.isFinite(p.z) &&
    Math.abs(p.z) <= -bounds.front + 1;
  if (
    !c ||
    c.version !== 1 ||
    !own(levels, c.difficulty) ||
    !whole(c.seed, 0xffffffff) ||
    !whole(c.night, 100000) ||
    !c.night ||
    !whole(c.stores) ||
    (c.marks !== undefined && !whole(c.marks, markPrice(c) - 1)) ||
    !whole(c.glory) ||
    (c.standardRank !== undefined && !whole(c.standardRank, honours.length - 1)) ||
    !whole(c.refugees, 100) ||
    !whole(c.hospital, c.baggage ? campLimit : hospitals.length - 1) ||
    !validBaggage(c) ||
    !whole(c.blessing, 1) ||
    !Number.isInteger(c.expedition) ||
    c.expedition < -1 ||
    c.expedition >= trips.length ||
    (c.expanded !== undefined && c.expanded !== true) ||
    !text(c.name, 32) ||
    !text(c.motto, 40) ||
    !text(c.dispatch) ||
    !whole(c.nextId) ||
    !own(colours, c.livery) ||
    !['camp', 'dawn', 'victory', 'defeat'].includes(c.status) ||
    !Array.isArray(c.roster) ||
    !c.roster.length ||
    !Array.isArray(c.companies) ||
    c.companies.length < 6 ||
    !validGuard(c) ||
    c.companies.length > slots(c) ||
    !validTraditions(c.tech)
  )
    return false;
  if (
    !c.companies.every(
      (co) =>
        co &&
        (co.career === c.route?.grand ||
          (c.route?.grand && co.career === 'battery' && impactRadius(co.arm) > 0)) &&
        (co.shell === undefined || isShell(co.shell)) &&
        (co.priority === undefined || own(priorities, co.priority)) &&
        (co.reserve === undefined || typeof co.reserve === 'boolean') &&
        (co.fireMode === undefined || ['free', 'volley', 'hold'].includes(co.fireMode)) &&
        own(arms, co.arm) &&
        text(co.name, 23) &&
        whole(co.ribbons, c.night) &&
        notes(co.honours) &&
        place(co.order) &&
        (co.order.station === undefined || typeof co.order.station === 'boolean') &&
        whole(co.order.files, MAX_FILES) &&
        (co.order.spread === undefined || co.order.spread === 1.66 || co.order.spread === 2.3) &&
        co.order.files >= 1 &&
        Number.isFinite(co.order.angle) &&
        own(standards, co.standard) &&
        validPennants(co) &&
        co.gear &&
        validFittings(co) &&
        (co.banners === undefined ||
          (Array.isArray(co.banners) &&
            new Set(co.banners).size === co.banners.length &&
            co.banners.every((k) => own(standards, k)))) &&
        kitKeys.every(
          (k) =>
            ((k === 'bayonets' || k === 'torches') && co.gear[k] === undefined) ||
            whole(co.gear[k], kitList[k].tiers.length - 1),
        ),
    )
  )
    return false;
  const ids = new Set<number>();
  for (const m of rollWithGuard(c)) {
    if (
      !m ||
      m.career !== c.route?.grand ||
      !whole(m.id, c.nextId - 1) ||
      !m.id ||
      ids.has(m.id) ||
      !whole(m.company, c.companies.length - 1) ||
      !own(jobs, m.role) ||
      (m.aide !== undefined && (m.aide !== true || !battery(c.companies[m.company].arm))) ||
      !own(traits, m.trait) ||
      !text(m.name, 96) ||
      !text(m.home) ||
      !whole(m.age, 120) ||
      !whole(m.joined, c.night) ||
      !whole(m.served, c.night) ||
      !whole(m.kills) ||
      !ledger(m) ||
      !whole(m.xp) ||
      !whole(m.morale, 100) ||
      !whole(m.wounds) ||
      !whole(m.returnDay, c.night + 3) ||
      (m.curse !== undefined && (m.curse !== true || !!m.fallen || m.returnDay <= c.night || !c.route)) ||
      !whole(m.fallen, c.night) ||
      !notes(m.deeds)
    )
      return false;
    ids.add(m.id);
  }
  if (
    !c.companies.every(
      (_, i) =>
        validTraining(c.companies[i], service(c, i)) &&
        strength(c, i) <= capacity(c.companies[i].arm, c) &&
        c.roster.filter((m) => m.company === i && !m.fallen && m.aide).length <= 12 &&
        c.roster.filter((m) => m.company === i && !m.fallen && m.role === 'officer').length <= 1,
    )
  )
    return false;
  if (
    !Array.isArray(c.works) ||
    c.works.length > workLimit(c) ||
    !c.works.every(
      (w) =>
        place(w) &&
        (w.angle === undefined || Number.isFinite(w.angle)) &&
        validSpan(w) &&
        own(fortifications, w.kind) &&
        (w.compact === undefined || (w.kind === 'redoubt' && w.compact === true)) &&
        whole(w.max, maxWorkLife(w)) &&
        Number.isFinite(w.life) &&
        w.life > 0 &&
        w.life <= w.max &&
        whole(w.built, c.night) &&
        (w.steps === undefined ||
          (isPosition(w.kind) && !w.compact && w.kind !== 'remount' && whole(w.steps, 3))) &&
        (w.masonry === undefined ||
          (isPosition(w.kind) && (w.tier ?? 1) >= firstBranch && whole(w.masonry, 7))) &&
        (w.tier === undefined || (isPosition(w.kind) && whole(w.tier, topTier) && w.tier >= 1)) &&
        ((w.tier ?? 1) > firstBranch ? isDoctrine(w.path) : w.path === undefined) &&
        ((w.tier ?? 1) > secondBranch ? isDoctrine(w.wing) : w.wing === undefined) &&
        // A rank VIII position from an older save may already have cost 692 crowns.
        whole(w.cost, isPosition(w.kind) ? 1200 : 100),
    )
  )
    return false;
  if (!Array.isArray(c.history) || c.history.length !== c.night - (c.status === 'camp' ? 1 : 0)) return false;
  if (!validRoute(c) || !validService(c) || !validColumn(c)) return false;
  return c.history.every(
    (r, i) =>
      !!r &&
      r.night === i + 1 &&
      validCurse(c, r.curse) &&
      validCommand(r.command) &&
      validPrizes(c,r,ids) &&
      (r.duty === undefined ||
        (r.duty &&
          [
            r.duty.escorted ?? 0,
            r.duty.deliveries,
            r.duty.lost,
            r.duty.salvaged,
            r.duty.supplies ?? 0,
            r.duty.lostColours ?? 0,
            r.duty.relieved,
            r.duty.exhausted,
            r.duty.screened,
          ].every((n) => whole(n)))) &&
      (r.orders === undefined ||
        (r.orders &&
          validCommitment(r.orders.imperial, !!c.guard && i + 1 === waterlooDay(c)) &&
          (!r.orders.imperial?.leader ||
            c.guard?.groups.some((k) => k.ids.includes(r.orders!.imperial!.leader!))) &&
          whole(r.orders.given, 20) &&
          (r.orders.lostCrossing===undefined||(r.orders.lostCrossing===true && r.orders.met<r.orders.given)) &&
          whole(r.orders.met, r.orders.given) &&
          [r.orders.escorts, r.orders.saved, r.orders.lost, r.orders.carts].every((n) => whole(n)) &&
          (r.orders.crossing === undefined ||
            (!!r.orders.crossing &&
              whole(r.orders.crossing.patients, passage.patients) &&
              whole(r.orders.crossing.seconds, passage.seconds) &&
              r.orders.saved <= passage.people &&
              r.orders.carts <= passage.carts &&
              r.orders.saved + r.orders.lost + r.orders.crossing.patients <=
                passage.people + passage.patients)) &&
          (r.orders.boats === undefined || (!!r.orders.boats && whole(r.orders.boats.saved) && whole(r.orders.boats.total) &&
            r.orders.boats.saved <= r.orders.boats.total && r.orders.boats.total <= 32)) &&
          (r.orders.homes === undefined || whole(r.orders.homes)) &&
          (r.orders.choice === undefined || (!!r.orders.choice &&
            ['market','signal','horses'].includes(r.orders.choice.prompt) && typeof r.orders.choice.first === 'boolean')) &&
          (r.orders.survivors === undefined || (!!r.orders.survivors &&
            whole(r.orders.survivors.started) && whole(r.orders.survivors.mustered))) &&
          text(r.orders.note, 100) &&
          (r.orders.post === undefined || text(r.orders.post, 45)) &&
          [r.orders.pact, r.orders.withdrawal, r.orders.decisive].every(
            (a) => a === undefined || typeof a === 'boolean',
          ))) &&
      (r.posting === undefined ||
        (r.posting &&
          [r.posting.fielded, r.posting.reserved, r.posting.cost, r.posting.trainees, r.posting.xp].every(
            (n) => whole(n),
          ))) &&
      (r.supply === undefined ||
        (r.supply &&
          (r.supply.detail === undefined || isDetail(r.supply.detail)) &&
          (r.supply.surplus === undefined || whole(r.supply.surplus,36)) &&
          (r.supply.research === undefined || whole(r.supply.research)) &&
          [r.supply.issued, r.supply.earned, r.supply.returned].every((n) => whole(n)) &&
          [r.supply.destroyed, r.supply.damaged].every(
            (a) => Array.isArray(a) && a.length <= 7 && a.every((k) => own(stations, k)),
          ))) &&
      (!r.support ||
        (whole(r.support.fielded, c.route?.armies ? 8000 : 960) &&
          whole(r.support.lost, r.support.fielded) &&
          whole(r.support.kills))) &&
      [r.routed, r.risen].every((n) => n === undefined || whole(n)) &&
      (r.seals === undefined ||
        (r.seals &&
          own(levels, r.seals.difficulty) &&
          whole(r.seals.honours, 15) &&
          whole(r.seals.bonus, 30) &&
          r.seals.trial === 'standard')) &&
      typeof r.won === 'boolean' &&
      (r.outcome === undefined || ['held', 'routed', 'fallen', 'withdrew'].includes(r.outcome)) &&
      (r.fieldSupport === undefined || ['camp', 'both', 'detached'].includes(r.fieldSupport)) &&
      (r.enemyCare === undefined ||
        (!!r.enemyCare && whole(r.enemyCare.returned, 100000) && typeof r.enemyCare.overrun === 'boolean' &&
          (r.enemyCare.destroyed === undefined || typeof r.enemyCare.destroyed === 'boolean'))) &&
      (r.campLost === undefined || typeof r.campLost === 'boolean') &&
      [r.fled, r.rallies, r.penetrations].every((n) => n === undefined || whole(n)) &&
      [r.bounty, r.spent, r.hired].every((k) => k === undefined || whole(k)) &&
      (r.companies === undefined ||
        (Array.isArray(r.companies) &&
          r.companies.length >= 6 &&
          r.companies.length <= c.companies.length &&
          r.companies.every(
            (co, i) =>
              co &&
              ledger(co) &&
              returns(co.discipline) &&
              whole(co.orderXP ?? 0, 12) &&
              (co.levels === undefined || whole(co.levels, promotionSchedule(c.companies[i]).length - 1)) &&
              [co.fielded, co.inCamp ?? 0, co.fallen, co.hurt, co.slain, co.xp, co.advanced, co.held].every(
                (n) => whole(n),
              ),
          ))) &&
      (r.detachment === undefined ||
        (Number.isInteger(r.detachment) && r.detachment >= -1 && r.detachment < c.companies.length)) &&
      [r.stores, r.glory, r.duration, r.star, r.starKills, r.breach, r.kills].every((n) => whole(n)) &&
      [r.lost, r.hurt].every((a) => Array.isArray(a) && a.every((id) => ids.has(id))) &&
      validCareReport(r.care, r.hurt.length, r.supply?.returned ?? 0, ids) &&
      notes(r.record),
  );
}
export function bolster(c: Campaign) {
  if (c.status !== 'camp' || c.stores < 12 || c.refugees >= 100) return false;
  c.stores -= 12;
  c.refugees = clamp(c.refugees + 10, 0, 100);
  return true;
}
