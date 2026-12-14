import { describe, expect, it } from 'vitest';
import { newExpedition, validate, type Campaign, available, strength, recruit } from './regiment';
import { apportion, signPostings } from './ranks';
import { Battle } from './battle';
import { allowance, rolls } from './column';
import { service } from './growth';
import { capacity, battery, corps } from './units';
const credit = (c: Campaign) => c.companies.map((_, i) => service(c, i));

function depleted() {
  const c = newExpedition(1812);
  // Veteran light infantry, with staff and patients who must stay put.
  for (const m of c.roster) {
    if (m.company === 0 && m.role === 'private') m.fallen = 1;
    if (m.company === 1) {
      m.kills = m.id % 8;
      m.xp = m.kills * 3;
    }
  }
  const keep = c.roster.filter((m) => m.company === 1 && m.role === 'private');
  keep[0].returnDay = 3;
  keep[1].personal = { mentor: 1 };
  keep[2].personal = { detached: 1 };
  return c;
}
describe('Redistributing survivors at camp', () => {
  it('fills a depleted company with existing soldiers while conserving every XP, casualty, crown and company credit', () => {
    const c = depleted();
    const before = JSON.stringify(c),
      names = c.roster.map((m) => [m.id, m.xp, m.kills, m.fallen, m.returnDay]),
      roll = rolls(c),
      xp = credit(c);
    const old = available(c, 0).length;
    const plan = apportion(c, 0, 'fill')!;
    expect(old).toBeLessThan(10);
    expect(plan.moves.length).toBe(120 - old);
    expect(JSON.stringify(c)).toEqual(before);
    expect(signPostings(c, 0, 'fill')).toEqual(plan.moves.length);
    expect(available(c, 0)).toHaveLength(120);
    expect(c.roster.map((m) => [m.id, m.xp, m.kills, m.fallen, m.returnDay])).toEqual(names);
    expect(rolls(c)).toEqual(roll);
    expect(credit(c)).toEqual(xp);
    expect(allowance(c)).toBe(0);
    expect(recruit(c, 1)).toBe(0);
    expect(c.stores).toBe(JSON.parse(before).stores);
    expect(signPostings(c, 0, 'fill')).toBe(0);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    const b = new Battle(c);
    expect(b.squads[0].men.length).toBe(120);
    expect(b.begin()).toBe(true);
    expect(signPostings(c, 0, 'even')).toBe(0);
  });
  it('evens out only one arm, leaves staff, pupils’ instructors and wounded in place and accounts for their return', () => {
    const c = depleted();
    const stay = c.roster
      .filter(
        (m) =>
          m.role !== 'private' ||
          m.returnDay > 1 ||
          m.personal?.detached ||
          m.personal?.mentor ||
          corps(c.companies[m.company].arm) !== 'Infantry',
      )
      .map((m) => [m, m.company] as const);
    const xp = credit(c);
    const plan = apportion(c, 0, 'even')!;
    expect(plan.rows.reduce((n, r) => n + r.before - r.after, 0)).toBe(0);
    expect(
      Math.max(...plan.rows.map((q) => q.after)) - Math.min(...plan.rows.map((q) => q.after)),
    ).toBeLessThanOrEqual(1);
    expect(signPostings(c, 0, 'even')).toBeGreaterThan(0);
    for (const [m, original] of stay) expect(m.company).toBe(original);
    expect(signPostings(c, 0, 'even')).toBe(0);
    expect(credit(c)).toEqual(xp);
    expect(new Set(c.roster.map((m) => m.id)).size).toBe(c.roster.length);
    expect(validate(c)).toBe(true);
  });
  it('protects the smaller units, does not turn another arm into guns, and reserves beds for returning patients', () => {
    const c = newExpedition(42, 'regular', true);
    const art = c.companies.findIndex((q) => battery(q.arm));
    expect(apportion(c, art, 'even')).toBeUndefined();
    expect(signPostings(c, 50, 'fill')).toBe(0);
    const [a, b] = c.companies.flatMap((co, i) => (corps(co.arm) === 'Cavalry' ? [i] : []));
    for (const m of c.roster) if (m.company === a) m.returnDay = c.night + 1;
    const plan = apportion(c, a, 'fill')!;
    expect(plan.focus.after).toBe(capacity(c.companies[a].arm, c) - strength(c, a));
    expect(signPostings(c, a, 'fill')).toBeGreaterThan(0);
    expect(available(c, b).length).toBeGreaterThanOrEqual(6);
    expect(strength(c, a)).toBe(48);
    expect(validate(c)).toBe(true);
  });
});
