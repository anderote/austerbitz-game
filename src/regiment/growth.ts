import { corps } from './units';
import type { Campaign, Company } from './regiment';

// The Grand Campaign and its endless march share one service record.
// Even a battery (six attributes) can spend every earned point at the cap.
export const careerCaps = { infantry: 900, other: 850, stat: 150, skill: 15 } as const;
export const statLimit = 20;
export const limitFor = (co: Company) => (co.career ? careerCaps.stat : statLimit);
export const treeLimit = (co: Company) => (co.career ? careerCaps.skill : 1);
export const stats = {
  power: { name: 'Damage', icon: 'fire', step: 5, label: 'damage' },
  rank: { name: 'Rank', icon: 'line', step: 10, label: 'firing depth' },
  accuracy: { name: 'Accuracy', icon: 'aim', step: 3, label: 'accuracy' },
  tempo: { name: 'Reload', icon: 'next', step: 4, label: 'fire rate' },
  march: { name: 'Movement', icon: 'scout', step: 5, label: 'speed' },
  grit: { name: 'Toughness', icon: 'guard', step: 5, label: 'health' },
  courage: { name: 'Morale', icon: 'flag', step: 6, label: 'morale loss', negative: true },
};
export type Attribute = keyof typeof stats;
export const attributes = Object.keys(stats) as Attribute[];
// Preserve all rewards earned in earlier saves. The first nine promotions
// are identical. Later ones arrive regularly even in a long campaign.
export const milestones = [0, 4, 10, 19, 31, 46, 65, 88, 115, 146];
while (milestones.length <= attributes.length * statLimit) {
  const step = 31 + Math.floor((milestones.length - 10) / 6);
  milestones.push(milestones[milestones.length - 1] + step);
}
// A Grand Campaign lasts 180 fields. Pace promotions by lifetime company kills,
// including the service of fallen members. No free levels for replacements.
export const longService = [0];
for (let n = 0; n < careerCaps.infantry - 1; n++) {
  // Preserve every old threshold. After level 351, keep the last promotion
  // price so a second march earns levels at the same pace as the first finale.
  const cost = 24 + Math.min(9, n) * 6 + Math.floor(Math.max(0, Math.min(n, 349) - 9) * 0.85);
  longService.push(longService[n] + cost);
}
// The three field batteries score several kills per hit. Their first
// ten promotions use ordinary service, then each further step needs
// three times as many kills. Older rosters keep their original schedule.
const batteryService = longService
  .slice(0, careerCaps.other)
  .map((kills) => kills + 2 * Math.max(0, kills - longService[10]));
const mountedService = longService.slice(0, careerCaps.other);
const shortService = milestones.slice(0, 121);
export const promotionSchedule = (co?: Company) =>
  co?.career === 'battery'
    ? batteryService
    : co && corps(co.arm) !== 'Infantry'
      ? co.career
        ? mountedService
        : shortService
      : co?.career
        ? longService
        : milestones;
export function companyTitle(co: Company, level: number) {
  if (!co.career || level < 100) return '';
  if (level >= promotionSchedule(co).length) return 'Immortals';
  if (level >= 600) return 'Legends';
  if (level >= 400) return 'Grognards';
  return level >= 250 ? 'Elite' : 'Veterans';
}
export function advantage(k: Attribute, n: number) {
  const base =
    Math.min(5, n) + Math.min(15, Math.max(0, n - 5)) * 0.4 + Math.min(30, Math.max(0, n - 20)) * 0.15;
  // Courage already absorbs 93% of morale loss at 50. Never reverse it.
  const late = k === 'courage' ? 0.04 : stats[k].step * (k === 'march' ? 0.04 : 0.06);
  return stats[k].step * base + Math.max(0, n - 50) * late;
}
export const firingDepth = (co: Company, level = points(co, 'rank')) =>
  100 + Math.min(50, level) * (co.career ? 10 : 25) + Math.max(0, level - 50) * 4;
export function firingLabel(co: Company, level: number) {
  const depth = firingDepth(co, level);
  const full = Math.floor(depth / 100);
  return (
    full +
    (full === 1 ? ' firing rank' : ' firing ranks') +
    (depth % 100 ? ' + ' + (depth % 100) + '% of rank ' + (full + 1) : '')
  );
}
// Bonus is a percentage of the original reach. It never multiplies the
// extra distance from equipment, high ground or a defensive position.
export const accuracyRange = (level: number) =>
  (Math.min(level, 20) * 5 + Math.min(30, Math.max(0, level - 20)) * 2 + Math.max(0, level - 50)) / 10;
export const nextStep = (k: Attribute, n: number) => +(advantage(k, n + 1) - advantage(k, n)).toFixed(2);

// Keep the same learned keys in old campaigns. Effects are expressed as
// whole percentages, metres, seconds and HP in both the tooltip and simulation.
export const benefit = {
  watch: 3,
  drill: 38,
  pursuit: 38,
  ride: 30,
  volley: 40,
  ridge: 5,
  hunters: 50,
  veterans: 32,
  brace: 22,
  steel: 55,
  shelter: 32,
  rally: 75,
  formation: 22,
  stubborn: 42,
  bastion: 26,
  aid: 14,
  camp: 0.24,
  rest: 3,
  signal: 9,
  colours: 30,
  morale: 38,
  guides: 24,
  regroup: 3,
  spirits: 1.25,
  comrades: 5,
  perKill: 1.2,
  fury: 60,
  iron: 65,
  renewal: 50,
  resolve: 45,
} as const;
export const perks = {
  watch: { name: 'Lookouts', icon: 'eye', text: `+${benefit.watch} m sight.`, need: [] },
  drill: {
    name: 'Steady hands',
    icon: 'aim',
    text: `${benefit.drill}% less time to aim while still.`,
    need: ['watch'],
  },
  pursuit: {
    name: 'Skirmishers',
    icon: 'scout',
    text: `Settle ${benefit.pursuit}% sooner after halting. Fire and reload only at a halt.`,
    need: ['watch'],
  },
  volley: {
    name: 'Thunder',
    icon: 'next',
    text: `Volley hits deal ${benefit.volley}% more damage.`,
    need: ['drill', 'pursuit'],
  },

  brace: { name: 'Brace', icon: 'guard', text: `Take ${benefit.brace}% less damage in a square.`, need: [] },
  steel: { name: 'Steel', icon: 'line', text: `+${benefit.steel}% close combat damage.`, need: ['brace'] },
  shelter: {
    name: 'Rampart',
    icon: 'wall',
    text: `Take ${benefit.shelter}% less damage near ramparts, in forts or at a garrison.`,
    need: ['brace'],
  },
  rally: {
    name: 'Last stand',
    icon: 'crown',
    text: `Once per battle, avoid a rout and recover ${benefit.rally} morale.`,
    need: ['steel', 'shelter'],
  },

  aid: {
    name: 'Dressings',
    icon: 'medic',
    text: `+${benefit.aid} points to survival chance when struck down.`,
    need: [],
  },
  camp: {
    name: 'Field care',
    icon: 'tent',
    text: `Regain ${benefit.camp} HP/s after ${benefit.rest} seconds clear of danger.`,
    need: ['aid'],
  },
  signal: {
    name: 'Buglers',
    icon: 'horn',
    text: `Surge recharges ${benefit.signal} seconds sooner.`,
    need: ['aid'],
  },
  colours: {
    name: 'To the colours',
    icon: 'flag',
    text: `Surge restores ${benefit.morale} morale and ${benefit.colours}% of each soldier’s health.`,
    need: ['camp', 'signal'],
  },
  ridge: {
    name: 'High ground',
    icon: 'growth',
    text: `+${benefit.ridge} m reach when holding a named height.`,
    need: ['volley'],
  },
  hunters: {
    name: 'Hunters',
    icon: 'skull',
    text: `+${benefit.hunters}% damage against the Hollow Guard, Gravediggers, captains and the Marshal.`,
    need: ['volley'],
  },
  veterans: {
    name: 'Vanguard',
    icon: 'star',
    text: `+${benefit.veterans}% damage at 75 morale or higher.`,
    need: ['ridge', 'hunters'],
  },
  formation: {
    name: 'Close ranks',
    icon: 'people',
    text: `Take ${benefit.formation}% less damage with a living officer.`,
    need: ['rally'],
  },
  stubborn: {
    name: 'Stalwart',
    icon: 'shield',
    text: `Take ${benefit.stubborn}% less damage below 40 morale.`,
    need: ['rally'],
  },
  bastion: {
    name: 'Bastion',
    icon: 'fort',
    text: `Standing still cuts incoming damage by ${benefit.bastion}%.`,
    need: ['formation', 'stubborn'],
  },
  guides: {
    name: 'Guides',
    icon: 'light',
    text: `+${benefit.guides}% movement and ${benefit.regroup} seconds less time in a rout.`,
    need: ['colours'],
  },
  spirits: {
    name: 'Élan',
    icon: 'drum',
    text: `Gain ${benefit.spirits} extra morale per second near friendly drummers.`,
    need: ['colours'],
  },
  comrades: {
    name: 'Old friends',
    icon: 'award',
    text: `Surge lasts ${benefit.comrades} seconds longer. Each kill restores ${benefit.perKill} extra morale.`,
    need: ['guides', 'spirits'],
  },
} as const;
export type Perk = keyof typeof perks;
export const branches: { name: string; nodes: [Perk, Perk, Perk, Perk, Perk, Perk, Perk] }[] = [
  { name: 'Fire', nodes: ['watch', 'drill', 'pursuit', 'volley', 'ridge', 'hunters', 'veterans'] },
  { name: 'Defence', nodes: ['brace', 'steel', 'shelter', 'rally', 'formation', 'stubborn', 'bastion'] },
  { name: 'Support', nodes: ['aid', 'camp', 'signal', 'colours', 'guides', 'spirits', 'comrades'] },
];
export const heroics = {
  fury: { name: 'Fury', icon: 'fire', level: 2, text: `+${benefit.fury}% damage during Surge.` },
  iron: {
    name: 'Iron will',
    icon: 'shield',
    level: 3,
    text: `Take ${benefit.iron}% less damage during Surge.`,
  },
  renewal: {
    name: 'Second wind',
    icon: 'medic',
    level: 4,
    text: `Surge restores ${benefit.renewal}% health and ${benefit.resolve} morale.`,
  },
};
export type Heroic = keyof typeof heroics;
export type Training = {
  inheritedRanks?: number;
  mastery?: Partial<Record<Perk, number>>;
  hero?: Heroic;
  points: Partial<Record<Attribute, number>>;
  perks: Perk[];
};
export const hasPerk = (co: Company, k: Perk) => co.training?.perks.includes(k) ?? false;
export const perkRank = (co: Company, k: Perk) => (hasPerk(co, k) ? 1 + (co.training?.mastery?.[k] ?? 0) : 0);
// The first four ranks keep their original values. Smaller subsequent gains
// leave positive cooldowns, damage taken and movement recovery at rank 15.
export const masteryPct = (rank: number) =>
  12 * Math.min(3, Math.max(0, rank - 1)) + 3 * Math.max(0, rank - 4);
export const intensity = (co: Company, k: Perk) => 1 + masteryPct(perkRank(co, k)) / 100;
export const lastStandGrace = (rank: number) => Math.max(0, rank - 4) * 0.5;
export const points = (co: Company, k: Attribute) => co.training?.points[k] ?? 0;
export const bonus = (co: Company, k: Attribute) => advantage(k, points(co, k)) * 0.01;
export const rank = (kills: number, co?: Company) => {
  const list = promotionSchedule(co);
  let lo = 0,
    hi = list.length;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (kills >= list[mid]) lo = mid;
    else hi = mid;
  }
  return lo;
};
// Each company promotion improves the baseline before purchased training.
// Diminishing gains keep long campaigns bounded even at the highest ranks.
export const levelBonus = (earned: number) => 0.3 * earned / (50 + earned);
export function service(c: Campaign, i: number) {
  const past = c.companies[i]?.past ?? 0;
  const inherited = c.guard?.groups.find((g) => g.to === i)?.credit ?? 0;
  const away =
    c.guard?.away.reduce((n, m) => n + (m.company === i ? m.kills - (m.postedKills ?? 0) : 0), 0) ?? 0;
  return c.roster.reduce(
    (sum, p) => sum + (p.company === i ? p.kills - (p.postedKills ?? 0) : 0),
    past + inherited + away + (c.companies[i]?.standardXP ?? 0) + (c.companies[i]?.orderXP ?? 0),
  );
}
export function progress(co: Company, kills: number) {
  const earned = rank(kills, co),
    schedule = promotionSchedule(co);
  const lessons = co.training?.perks.reduce((n, k) => n + perkRank(co, k), 0) ?? 0;
  const used = attributes.reduce((sum, k) => sum + points(co, k), 0) - (co.training?.inheritedRanks ?? 0);
  const next = schedule[earned + 1];
  return {
    level: earned + 1,
    cap: schedule.length,
    earned,
    kills,
    next,
    fraction: next ? (kills - schedule[earned]) / (next - schedule[earned]) : 1,
    stats: earned - used,
    perks:
      Math.min(Math.floor(earned / (co.career ? 3 : 2)), Object.keys(perks).length * treeLimit(co)) - lessons,
  };
}
export function canSpend(co: Company, kills: number, key: string) {
  if (key === 'rank' && corps(co.arm) !== 'Infantry') return false;
  const budget = progress(co, kills);
  if (Object.hasOwn(heroics, key)) {
    const k = key as Heroic;
    return budget.level >= heroics[k].level && co.training?.hero !== k;
  }
  if (Object.hasOwn(stats, key)) return budget.stats > 0 && points(co, key as Attribute) < limitFor(co);
  if (!Object.hasOwn(perks, key)) return false;
  const k = key as Perk;
  return (
    budget.perks > 0 &&
    perkRank(co, k) < treeLimit(co) &&
    perks[k].need.every((p) => perkRank(co, p) > perkRank(co, k))
  );
}
export function spend(co: Company, kills: number, key: string) {
  if (!canSpend(co, kills, key)) return false;
  co.training ??= { points: {}, perks: [] };
  if (Object.hasOwn(heroics, key)) co.training.hero = key as Heroic;
  else if (Object.hasOwn(stats, key)) {
    const k = key as Attribute;
    if (k === 'accuracy' && corps(co.arm) === 'Infantry') co.training.points.rank ??= 0;
    co.training.points[k] = points(co, k) + 1;
  } else if (hasPerk(co, key as Perk)) {
    const mastery = (co.training.mastery ??= {});
    const k = key as Perk;
    mastery[k] = (mastery[k] ?? 0) + 1;
  } else co.training.perks.push(key as Perk);
  return true;
}
// Saves made before Rank became independent paid for both effects together.
export function splitRanks(co: Company) {
  const t = co.training;
  if (t?.points.accuracy && t.points.rank === undefined && corps(co.arm) === 'Infantry') {
    t.points.rank = t.inheritedRanks = t.points.accuracy;
  }
}
export function validTraining(co: Company, kills: number) {
  const t = co.training;
  if (t === undefined) return true;
  if (
    !t ||
    !t.points ||
    typeof t.points !== 'object' ||
    Array.isArray(t.points) ||
    (t.inheritedRanks !== undefined &&
      (!Number.isInteger(t.inheritedRanks) ||
        t.inheritedRanks < 0 ||
        t.inheritedRanks > Math.min(t.points.rank ?? 0, t.points.accuracy ?? 0))) ||
    !Array.isArray(t.perks) ||
    !Object.entries(t.points).every(
      ([k, v]) => Object.hasOwn(stats, k) && Number.isInteger(v) && v >= 0 && v <= limitFor(co),
    ) ||
    new Set(t.perks).size !== t.perks.length ||
    (t.mastery !== undefined &&
      (!t.mastery ||
        typeof t.mastery !== 'object' ||
        Array.isArray(t.mastery) ||
        !Object.entries(t.mastery).every(
          ([k, n]) => t.perks.includes(k as Perk) && Number.isInteger(n) && n >= 1 && n < treeLimit(co),
        ))) ||
    !t.perks.every(
      (k) =>
        typeof k === 'string' &&
        Object.hasOwn(perks, k) &&
        perks[k].need.every((need) => perkRank(co, need) >= perkRank(co, k)),
    )
  )
    return false;
  const p = progress(co, kills);
  return (
    p.stats >= 0 &&
    p.perks >= 0 &&
    (t.hero === undefined ||
      (typeof t.hero === 'string' && Object.hasOwn(heroics, t.hero) && p.level >= heroics[t.hero].level))
  );
}
