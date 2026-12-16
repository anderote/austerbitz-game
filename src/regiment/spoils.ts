import type { Colours } from './distinctions';
import type { Campaign } from './regiment';
import type { Detachment } from './columns';

export const suits = ['foot', 'horse', 'gun'] as const;
export type Suit = (typeof suits)[number];
export type Worth = 1 | 2 | 3;
export const suitNames = { foot: 'Infantry', horse: 'Cavalry', gun: 'Artillery' };
export const suitIcons = { foot: 'line', horse: 'horse', gun: 'wheel' };
export const grades = ['', 'Regular', 'Veteran', 'Elite'];
export type Silk = Pick<Colours, 'enemy' | 'number' | 'corrupt' | 'suit' | 'grade' | 'wave'>;
export const suitOf = (f: Silk): Suit => f.suit ?? 'foot';
export const gradeOf = (f: Silk): Worth => f.grade ?? (f.corrupt ? 2 : 1);
export const prizeValue = (f: Silk) => [0, 5, 8, 12][gradeOf(f)];
export const flagXP = (f: Silk) => 6 + gradeOf(f) * 4;
export const valueOfUnit = (u: Detachment): Worth =>
  u.guard ? 3 : u.cavalry || u.flankGuard || u.size >= 140 ? 2 : 1;
export function trophies(c: Campaign) {
  return c.history.flatMap((h) => (h?.won ? (h.citations?.colours ?? []) : []));
}
// Each flag still matters after the first few sets. Carry partial supplies
// and XP across wins without mutating a save when opening a preview.
const precision = 1000000;
function credit(c: Campaign, key: 'drillCredit' | 'honourCredit', rate: number, collect: boolean) {
  const t = c.baggage;
  const amount = Math.round(rate * precision) + (t?.[key] ?? 0);
  if (t && collect) t[key] = amount % precision;
  return Math.floor(amount / precision);
}
export const honourRate = (captures: number) => Math.sqrt(1 + captures) - 1;
export function honoursIncome(c: Campaign, collect = false) {
  let flags = 0;
  for (const r of c.history) if (r?.won) flags += r.citations?.colours.length ?? 0;
  return credit(c, 'honourCredit', honourRate(flags), collect);
}
export function setValue(flags: Colours[]) {
  if (flags.length !== 3 || new Set(flags).size !== 3 || flags.some((f) => !f || f.exchanged)) return 0;
  const suits = new Set(flags.map(suitOf));
  return suits.size === 2 ? 0 : flags.reduce((n, f) => n + prizeValue(f), 0);
}
export function strongestSet(flags: Colours[]) {
  const bySuit = suits.map((key) =>
    flags
      .filter((f) => f && !f.exchanged && suitOf(f) === key)
      .sort((a, b) => prizeValue(b) - prizeValue(a))
      .slice(0, 3),
  );
  const sets = bySuit.concat([bySuit.map((fs) => fs[0]).filter(Boolean)]);
  return sets.filter((group) => setValue(group)).sort((a, b) => setValue(b) - setValue(a))[0] ?? [];
}
export function reward(flags: Colours[]) {
  // A distinct company earns renown once per field. Returning the same
  // standard several times never multiplies the reward.
  return new Set(flags.map((f) => f.company)).size + flags.filter((f) => gradeOf(f) === 3).length;
}

// Keeping colours gives the boys in camp real training while their
// comrades are on detachment. Only flags already home on departure count.
// Solve n = k(k+1)/2. Levels still arrive at 1, 3, 6, 10, 15, 21...
export const reserveRate = (held: number) => (Math.sqrt(1 + 8 * Math.max(0, held)) - 1) / 2;
export const reserveBonus = (held: number) => Math.floor(reserveRate(held));
export function trophyDrill(c: Campaign, collect = false) {
  return credit(c, 'drillCredit', reserveRate(trophies(c).filter((t) => !t.exchanged).length), collect);
}
