import { describe, it, expect } from 'vitest';
import { newGrand, newMarch, validate } from './regiment';
import {
  gearLevel,
  gearCap,
  kitKeys,
  kitList,
  requisition,
  issueOrder,
  supply,
  quality,
  stride,
  volleyPower,
  extraAccuracy,
  fireInterval,
  extraReach,
} from './quartermaster';
import { Battle } from './battle';
import { longService, progress } from './growth';

describe('Quartermaster and company points', () => {
  it('honours issued kit, fills each gap once, skips incompatible arms and charges atomically', () => {
    const c = newGrand(431);
    const co = c.companies[1];
    co.gear.armour = 1;
    expect(gearLevel(co, 'armour')).toBe(6);
    const all = [1, 1, 6, 8],
      q = requisition(c, all, kitKeys);
    expect(q.lines.length).toBe(14);
    c.stores = q.cost - 1;
    expect(issueOrder(c, all, kitKeys)).toBe(false);
    expect(co.fittings).toBeUndefined();
    c.stores++;
    expect(issueOrder(c, all, kitKeys)).toBe(true);
    expect(gearLevel(co, 'armour')).toBe(7);
    expect(c.stores).toBe(0);
    expect(quality(co, 'boots')).toBe(0.2);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    expect(c.companies[6].fittings?.muskets).toBeUndefined();
    expect(c.companies[8].fittings?.bayonets).toBeUndefined();
    expect(requisition(c, [1], ['muskets'], true).cost).toBe(
      requisition(newGrand(431), [1], ['muskets'], true).cost -
        q.lines.find((l) => l.id === 1 && l.k === 'muskets')!.cost,
    );
    co.fittings!.armour = 6;
    expect(validate(c)).toBe(false);
  });
  it('advances every level, pays the same price one step at a time or per issue, and stops at the cap', () => {
    for (const start of [newMarch, newGrand]) {
      const c = start(318),
        d = start(318);
      c.stores = d.stores = 10000;
      const co = c.companies[1];
      const speed = stride(co);
      for (const k of kitKeys) {
        for (let i = 1; i <= gearCap(k); i++) {
          const before = volleyPower(co);
          expect(issueOrder(c, [1], [k])).toBe(true);
          expect(gearLevel(co, k)).toBe(i);
          if (k === 'muskets') expect(volleyPower(co)).toBeGreaterThan(before);
        }
        expect(issueOrder(c, [1], [k])).toBe(false);
        for (let i = 1; i < kitList[k].tiers.length; i++) expect(supply(d, 1, k)).toBe(true);
        expect(c.stores).toBe(d.stores);
      }
      expect(stride(co)).toBeGreaterThan(speed);
      expect(extraAccuracy(co)).toBe(0.08);
      expect(fireInterval(co)).toBe(0.64);
      expect(extraReach(co)).toBe(4);
      expect(validate(c)).toBe(true);
    }
  });
  it('keeps spending until the final eligible company has run out', () => {
    const c = newGrand(323);
    for (const [i, n] of [0, 3, 6, 0, 0, 1].entries())
      c.roster.find((m) => m.company === i)!.kills = longService[n];
    const b = new Battle(c);
    expect(b.trainCorps('Infantry', 'watch')).toEqual([1, 2]);
    expect(b.trainCorps('Infantry', 'watch')).toEqual([2]);
    expect(b.trainCorps('Infantry', 'watch')).toEqual([]);
    for (const count of [3, 2, 2, 1, 1, 1, 0])
      expect(b.trainCorps('Infantry', 'accuracy')).toHaveLength(count);
    for (const s of b.squads.slice(0, 6))
      expect(progress(c.companies[s.id], s.merit)).toMatchObject({ stats: 0, perks: 0 });
    expect(validate(c)).toBe(true);
  });
});
