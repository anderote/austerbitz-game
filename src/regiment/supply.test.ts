import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { newMarch, validate } from './regiment';
import { quoteKit, supplyGroup } from './quartermaster';
import { corps } from './units';
describe('Quartermaster group issue', () => {
  it('charges the missing tiers on a mixed line and never downgrades a veteran', () => {
    const c = newMarch(12);
    c.stores = 1000;
    const ids = c.companies.map((_, i) => i).filter((i) => corps(c.companies[i].arm) === 'Infantry');
    expect(ids).toHaveLength(6);
    c.companies[0].gear.muskets = 1;
    c.companies[2].gear.muskets = 5;
    const quote = quoteKit(c, [...ids, 1], 'muskets', 2)!;
    expect(quote.ids).toEqual([0, 1, 3, 4, 5]);
    expect(quote.cost).toBe(32 + 4 * (32 + 20));
    expect(supplyGroup(c, ids, 'muskets', 2)).toBe(true);
    expect(c.stores).toBe(760);
    expect(c.companies.map((co) => co.gear.muskets)).toEqual([2, 2, 5, 2, 2, 2, 0, 0, 0]);
    expect(supplyGroup(c, ids, 'muskets', 2)).toBe(false);
    expect(c.stores).toBe(760);
    expect(validate(c)).toBe(true);
  });
  it('keeps the entire order unchanged if unaffordable, including in battle', () => {
    const c = newMarch(42),
      b = new Battle(c);
    c.stores = 35;
    b.begin();
    const before = JSON.stringify(c);
    expect(b.equip(0, () => supplyGroup(c, [0, 1], 'armour', 1))).toBe(false);
    expect(JSON.stringify(c)).toBe(before);
    expect(b.spent).toBe(0);
    expect(b.equip(0, () => supplyGroup(c, [0, 1], 'boots', 1))).toBe(true);
    expect(c.stores).toBe(11);
    expect(b.spent).toBe(24);
    expect(c.companies.map((co) => co.gear.boots)).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(b.state).toBe('fight');
  });
  it('skips incompatible kit and refuses closed ledgers', () => {
    const c = newMarch(42);
    expect(quoteKit(c, [6, 7], 'muskets')).toBeUndefined();
    expect(quoteKit(c, [6, 7, 8], 'bayonets')?.ids).toEqual([6, 7]);
    expect(quoteKit(c, [6, 7, 8], 'muskets')?.ids).toEqual([8]);
    expect(supplyGroup(c, [6, 7], 'bayonets', 15)).toBe(false);
    expect(supplyGroup(c, [8], 'bayonets', 1)).toBe(false);
    c.status = 'defeat';
    expect(supplyGroup(c, [6, 7], 'bayonets', 1)).toBe(false);
  });
});
