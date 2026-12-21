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
// Use the victory ledger, so older saves get the bonus without migration.
// Only the original capturing company keeps it, and selling removes it.
export function keptColours(c: Campaign, company: number) {
  if (c.wing && company >= c.wing.split) return c.wing.kept[company - c.wing.split] ?? 0;
  let n = 0;
  for (const r of c.history) if (r?.won && r.citations)
    for (const f of r.citations.colours) if (f.company === company && !f.exchanged) n++;
  return n;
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
export function saleQuote(flags: Colours[]) {
  if (!flags.length || flags.length % 3 || new Set(flags).size !== flags.length) return;
  const count = { foot: 0, horse: 0, gun: 0 };
  let supplies = 0,
    crowns = 0;
  for (const f of flags) {
    if (!f || f.exchanged) return;
    count[suitOf(f)]++;
    supplies += prizeValue(f);
    crowns += gradeOf(f);
  }
  // Remove the mixed trios. Every arm must then split into groups of three.
  if (suits.some((k) => count[k] % 3 !== count.foot % 3)) return;
  return { sets: flags.length / 3, supplies, crowns };
}
export function setValue(flags: Colours[]) {
  return flags.length === 3 ? (saleQuote(flags)?.supplies ?? 0) : 0;
}

// Three mixed sets can always be reshuffled into three matching sets.
// Try each possible remainder, then take the cheapest remaining trios
// first to sell the most flags without losing supplies to the wagon limit.
export function bulkSelection(flags: Colours[], room: number) {
  const byArm = suits.map((k) =>
    flags
      .flatMap((f, i) => (!f.exchanged && suitOf(f) === k ? [i] : []))
      .sort((a, b) => gradeOf(flags[a]) - gradeOf(flags[b])),
  );
  const cost = (ids: number[]) => ids.reduce((n, i) => n + prizeValue(flags[i]), 0);
  let best: number[] = [],
    spent = 0;
  for (let mixed = 0; mixed < 3; mixed++) {
    if (byArm.some((a) => a.length < mixed)) break;
    const ids = byArm.flatMap((a) => a.slice(0, mixed));
    let total = cost(ids);
    if (total > room) break;
    const groups = [];
    for (const arm of byArm) {
      for (let i = mixed; i + 3 <= arm.length; i += 3) {
        const trio = arm.slice(i, i + 3);
        groups.push({ trio, price: cost(trio) });
      }
    }
    for (const { trio, price } of groups.sort((a, b) => a.price - b.price)) {
      if (total + price > room) break;
      ids.push(...trio);
      total += price;
    }
    if (ids.length > best.length || (ids.length === best.length && total < spent)) {
      best = ids;
      spent = total;
    }
  }
  return best;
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
// A fourth-root decline in marginal drill income keeps large collections useful.
export const reserveRate = (held: number) => Math.max(0, held) ** .75;
export const nextReserveBonus = (bonus: number) => Math.ceil((bonus + 1) ** (4 / 3) - 1e-9);
export const reserveBonus = (held: number) => Math.floor(reserveRate(held));
export function trophyDrill(c: Campaign, collect = false) {
  return credit(c, 'drillCredit', reserveRate(trophies(c).filter((t) => !t.exchanged).length), collect);
}
