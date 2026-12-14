import type { Campaign, Company } from './regiment';
import { atCamp } from './baggage';
import { battery, mounted } from './units';

export const honours = [
  { name: 'Regulation colours', cost: 0, wins: 0 },
  { name: 'Gilt fringe', cost: 1, wins: 1 },
  { name: 'Silken cords', cost: 2, wins: 3 },
  { name: 'Battle honours', cost: 3, wins: 6 },
  { name: 'Laurel wreath', cost: 5, wins: 12 },
  { name: 'Cross of honour', cost: 8, wins: 24 },
  { name: 'Imperial eagle', cost: 12, wins: 40 },
];
export function nextHonour(c: Campaign) {
  const level = c.standardRank ?? 0,
    next = honours[level + 1];
  const wins = c.history.filter((r) => r?.won).length;
  return { level, next, wins, eligible: !!next && wins >= next.wins && c.glory >= next.cost && atCamp(c) };
}
export function decorate(c: Campaign) {
  const { level, next, eligible } = nextHonour(c);
  if (!eligible) return false;
  c.glory -= next.cost;
  c.standardRank = level + 1;
  return true;
}
export const pennants = ['national', 'company', 'arm'] as const;
export type Pennant = (typeof pennants)[number];
export const clothCost = { national: 12, company: 16, arm: 20 };
export function pennantTitle(k: Pennant, co?: Company) {
  if (k === 'national') return 'National';
  if (k === 'company') return 'Company';
  return !co ? 'Arm' : mounted(co.arm) ? 'Squadron' : battery(co.arm) ? 'Battery' : 'Battalion';
}
export function pennantEffect(co: Company, k: Pennant) {
  if (k === 'national') return '+8 percentage points to rally chance';
  if (k === 'company') return '+6% movement speed';
  return mounted(co.arm) ? '+8% melee damage' : battery(co.arm) ? '−6% base cycle' : '−6% damage taken';
}
export function pennantOrder(c: Campaign, targets: number[], k: Pennant) {
  const ids = [...new Set(targets)].filter((i) => !!c.companies[i] && c.companies[i].pennant !== k);
  const cost = ids.reduce((v, i) => v + (c.companies[i].pennants?.includes(k) ? 0 : clothCost[k]), 0);
  return { ids, cost, ready: atCamp(c) && pennants.includes(k) && ids.length > 0 && c.stores >= cost };
}
export function raisePennant(c: Campaign, targets: number[], k: Pennant) {
  const { ids, cost, ready } = pennantOrder(c, targets, k);
  if (!ready) return false;
  c.stores -= cost;
  for (const i of ids) {
    const co = c.companies[i];
    co.pennant = k;
    if (!co.pennants?.includes(k)) (co.pennants ??= []).push(k);
  }
  return true;
}
export function validPennants(co: Company) {
  const list = co.pennants ?? [];
  return (
    Array.isArray(list) &&
    list.every((k) => pennants.includes(k)) &&
    list.length === new Set(list).size &&
    (co.pennant === undefined || list.includes(co.pennant))
  );
}
