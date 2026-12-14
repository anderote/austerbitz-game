import type { Campaign, Company, Soldier } from './regiment';
import { itinerary } from './itinerary';
import { postSoldier } from './distinctions';
import { anchor } from './deployment';
import { fieldIndex } from './world';
import { battery, mounted } from './units';

export type Deputation = {
  from: number;
  ids: number[];
  to?: number;
  credit: number;
};
export type Guard = {
  since: number;
  returnDay?: number;
  groups: Deputation[];
  away: Soldier[];
};

export const guardSize = (c: Campaign) =>
  c.guard?.returnDay ? c.guard.groups.reduce((n, g) => n + g.ids.length, 0) : 0;
export const guardGroup = (c: Campaign, id: number) => c.guard?.groups.find((g) => g.to === id);
export const rollWithGuard = (c: Campaign) =>
  c.guard?.away.length ? [...c.roster, ...c.guard.away] : c.roster;

// In camp these men no longer eat our rations or fight our battles. Their
// original service remains part of the parent company until their return.
export function commissionGuard(c: Campaign) {
  if (c.guard || c.route?.itinerary !== 'europe' || c.route.replay) return;
  const next = itinerary(c).dispatchAt(c.night);
  if (next.chapter !== 'danube' || next.index !== 0) return;
  const companies = c.companies
    .map((co, i) => {
      const file = c.roster.filter((m) => m.company === i && !m.fallen && m.returnDay <= c.night);
      const volunteers =
        battery(co.arm) || mounted(co.arm)
          ? []
          : file.filter((m) => m.role === 'private' && !m.curse && !m.ailing && m.served >= 3 && m.xp >= 72);
      // The first volunteers get first refusal. Never empty a depleted company.
      volunteers.sort((a, b) => a.joined - b.joined || b.served - a.served || b.xp - a.xp || a.id - b.id);
      const ready = volunteers.slice(0, Math.min(48, Math.floor(file.length * 0.4)));
      return { from: i, ready, founders: ready.filter((m) => m.joined === 1).length };
    })
    .filter((s) => s.ready.length >= 6)
    .sort((a, b) => b.founders - a.founders || b.ready.length - a.ready.length || a.from - b.from)
    .slice(0, 2);
  if (!companies.length) return;
  const groups = companies.map(({ from, ready }) => ({
    from,
    ids: ready.map((m) => m.id),
    credit: Math.floor(ready.reduce((sum, m) => sum + m.xp, 0) / 8),
  }));
  const ids = new Set(groups.flatMap((s) => s.ids));
  const away = c.roster.filter((m) => ids.has(m.id));
  c.roster = c.roster.filter((m) => !ids.has(m.id));
  for (const m of away) m.deeds.push('Day ' + c.night + ' · Seconded to the Consular Guard');
  c.guard = { since: c.night, groups, away };
  c.dispatch += ' • ' + away.length + ' veterans entered the Guard';
}

export function musterGuard(c: Campaign) {
  const g = c.guard;
  if (!g || g.returnDay || !g.away.length || c.route?.replay) return;
  const next = itinerary(c).dispatchAt(c.night);
  if (next.chapter !== 'belgium' || next.index !== 0) return;
  const veterans = new Map(g.away.map((m) => [m.id, m]));
  for (const [i, group] of g.groups.entries()) {
    const original = c.companies[group.from];
    const id = (group.to = c.companies.length);
    const arm = i === 0 ? 'grenadier' : 'light';
    const co: Company = {
      name: i === 0 ? 'Grenadiers de la Garde' : 'Chasseurs de la Garde',
      arm,
      career: true,
      pennants: original.pennants ? [...original.pennants] : undefined,
      gear: { ...original.gear },
      fittings: original.fittings ? { ...original.fittings } : undefined,
      standard: original.standard,
      banners: original.banners?.slice(),
      honours: ['Old Guard · ' + original.name, 'Return from Elba · 1815'],
      ribbons: 0,
      order: anchor(fieldIndex(c), id, arm),
    };
    c.companies.push(co);
    for (const [j, n] of group.ids.entries()) {
      const m = veterans.get(n)!;
      postSoldier(c, m, id);
      m.role =
        j === 0
          ? 'officer'
          : j === 1
            ? 'bearer'
            : j === 2
              ? 'sergeant'
              : j === 3
                ? 'drummer'
                : j === 4
                  ? 'fifer'
                  : 'private';
      m.morale = Math.max(95, m.morale);
      m.deeds.push('Day ' + c.night + ' · Returned to the colours for the Hundred Days');
      c.roster.push(m);
    }
  }
  g.away = [];
  g.returnDay = c.night;
  c.roster.sort((a, b) => a.id - b.id);
  c.dispatch += ' • ' + guardSize(c) + ' veterans returned from the Guard';
}

// The original returns must continue to agree with the names on the roll.
// In particular, no man on service elsewhere should be counted in Russia.
export function presentOn(c: Campaign, day: number) {
  const g = c.guard;
  if (!g) return c.roster;
  if (day < g.since) return rollWithGuard(c);
  if (!g.returnDay || day >= g.returnDay) return c.roster;
  const names = new Set(g.groups.flatMap((s) => s.ids));
  return c.roster.filter((m) => !names.has(m.id));
}
export function validGuard(c: Campaign) {
  const g = c.guard;
  if (g === undefined) return true;
  if (
    !g ||
    !c.route ||
    !['europe', 'belgium'].includes(c.route.itinerary ?? '') ||
    !Array.isArray(g.groups) ||
    !Array.isArray(g.away) ||
    !g.groups.length ||
    g.groups.length > 2
  )
    return false;
  const book = itinerary(c);
  const started = book.chapters.find((ch) => ch.key === 'danube')?.fields[0].id ?? 0;
  const returned = book.chapters.find((ch) => ch.key === 'belgium')!.fields[0].id + 1;
  if (
    g.since !== started + 1 ||
    g.since > c.night ||
    g.returnDay !== (c.night >= returned ? returned : undefined)
  )
    return false;
  const guard = new Set<number>(),
    companies = new Set<number>();
  const roster = Array.isArray(c.roster) ? c.roster : [];
  const men = new Map((g.returnDay ? roster : g.away).map((m) => [m?.id, m]));
  if (g.returnDay && g.away.length) return false;
  for (const k of g.groups) {
    if (
      !k ||
      !Number.isSafeInteger(k.from) ||
      k.from < 0 ||
      !c.companies[k.from] ||
      !Number.isSafeInteger(k.credit) ||
      k.credit < 0 ||
      k.credit > 1e8 ||
      !Array.isArray(k.ids) ||
      k.ids.length > 48 ||
      k.ids.length < 6
    )
      return false;
    if (g.returnDay) {
      if (
        k.to === undefined ||
        !Number.isInteger(k.to) ||
        !c.companies[k.to] ||
        k.to <= k.from ||
        companies.has(k.to)
      )
        return false;
      companies.add(k.to);
    } else if (k.to !== undefined) return false;
    for (const n of k.ids) {
      const m = men.get(n);
      if (
        !m ||
        guard.has(n) ||
        m.joined > g.since ||
        (!g.returnDay && (m.company !== k.from || m.fallen || m.curse || m.returnDay > g.since))
      )
        return false;
      guard.add(n);
    }
  }
  return g.returnDay !== undefined || guard.size === g.away.length;
}
