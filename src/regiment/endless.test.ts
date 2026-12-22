import { beforeAll, describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { newMarch, troopCap, validate } from './regiment';
import { practiceField } from './scenarios';
import { buyCamp, offerCamp, killCoins } from './endless-camp';
import { assaultLimit, addAssault, endlessPlan } from './endless-waves';
import { progress, service, validTraining, promotionSchedule } from './growth';
import { arena } from './world';
import { damageCamp } from './rear';
import type { Campaign } from './regiment';

describe('Endless on the Marchfeld', () => {
  let initial: Campaign;
  beforeAll(() => {
    initial = practiceField('#endless')!;
  }, 20000);
  const deploy = () => new Battle(structuredClone(initial));
  it('starts all 50 companies at level 100 with matching training and room to advance', () => {
    const b = deploy(),
      c = b.c;
    expect(b.party).toBeUndefined();
    expect(b.fit).toBe(6144);
    expect(c.roster.length).toBe(troopCap(c));
    expect(c.companies).toHaveLength(50);
    expect(c.stores).toBe(100000);
    expect(c.roster.every((m) => m.xp === 100)).toBe(true);
    expect(
      c.companies.every((co, i) => {
        const xp = service(c, i),
          p = progress(co, xp);
        return (
          p.level === 100 &&
          p.fraction === 0 &&
          p.stats === 0 &&
          p.perks === 0 &&
          p.next === promotionSchedule(co)[100] &&
          progress(co, p.next!).level === 101 &&
          validTraining(co, xp)
        );
      }),
    ).toBe(true);
    expect(new Set(b.base.map((s) => s.id))).toEqual(new Set(['west', 'east', 'guard', 'ward']));
    expect(validate(c)).toBe(false); // not an importable campaign
  });
  it('pays coins once per real kill and spends them on the live camp', () => {
    const b = deploy(),
      c = b.c;
    expect(b.begin()).toBe(true);
    const h = b.hospital!,
      first = h.plan.beds,
      teams = h.plan.bearers;
    const tower = b.towers[0];
    damageCamp(b, tower, tower.max / 2);
    const price = offerCamp(b, 0)!.cost;
    c.stores = price - killCoins;
    expect(buyCamp(b, 0)).toBe(false);
    b.step(0.25);
    const m = b.mobs[0];
    b['damageMob'](m, 1e7, b.men[0]);
    b['damageMob'](m, 1e7, b.men[0]);
    expect(c.stores).toBe(price);
    expect(b.kills).toBe(1);
    expect(b.bounty).toBe(killCoins);
    expect(buyCamp(b, 0)).toBe(true);
    expect(c.stores).toBe(0);
    expect(h.plan.beds).toBeGreaterThan(first);
    c.stores = 500000;
    for (let i = 0; i < 4; i++) {
      let n = 0;
      while (buyCamp(b, i)) expect(++n).toBeLessThan(8);
      expect(offerCamp(b, i)?.tier).toBe(8);
    }
    expect(buyCamp(b, 65)).toBe(false);
    expect(buyCamp(b, -1)).toBe(false);
    expect(h.plan.bearers).toBeGreaterThan(teams);
    expect(b.towers).toHaveLength(5);
    expect(b.towers[0]).toBe(tower);
    expect(tower.life / tower.max).toBeCloseTo(0.5, 2);
    expect(b.base.find((s) => s.id === 'west')!.walls).toHaveLength(4);
    expect(b.withdraw()).toBe(true);
    expect(b.report?.outcome).toBe('withdrew');
    expect(buyCamp(b, 1)).toBe(false);
    expect(initial.stores).toBe(100000);
  });
  it('always keeps another army scheduled, rotates nations, and limits overlap', () => {
    const b = deploy();
    b.begin();
    const nations = new Set();
    for (let i = 1; i <= 14; i++) {
      expect(b.wave).toBe(i);
      expect(b.waveSize).toBe(Math.min(4200 + (i - 1) * 200, 6000));
      expect(b.plan.waveCounts.length).toBeGreaterThan(i);
      expect(b.pending).toBe(b.waveSize);
      const marching = b['spawns'];
      expect(
        marching.every(
          (a) => Number.isFinite(a.x) && Number.isFinite(a.time) && Math.abs(a.x) < arena(b.map).right,
        ),
      ).toBe(true);
      nations.add(marching.find((a) => a.troop)?.troop?.unit.rival);
      expect(b['readyForReserves'](120)).toBe(false);
      b['spawnIndex'] = marching.length;
      expect(b['readyForReserves'](120)).toBe(true);
      b.mobs.length = assaultLimit - b.plan.waveCounts[i] + 1;
      expect(b['readyForReserves'](120)).toBe(false);
      b.mobs.length = 0;
      b['sendWave']();
      expect(b.canConclude).toBe(false);
    }
    expect(nations.size).toBe(6);
    const plan = endlessPlan();
    for (let i = 0; i < 1000; i++) addAssault(plan);
    expect(plan.waveCounts[1000]).toBe(6000);
    expect(plan.total).toBe(plan.waveCounts.reduce((s, x) => s + x, 0));
  });
  it('keeps campaign camp payments and objectives separate', () => {
    const c = newMarch(177, 'regular', true);
    const b = new Battle(c);
    expect(offerCamp(b, 0)).toBeUndefined();
    expect(buyCamp(b, 0)).toBe(false);
    expect(validate(c)).toBe(true);
    c.route!.survival = true;
    expect(validate(c)).toBe(false);
  });
});
