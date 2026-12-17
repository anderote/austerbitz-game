import { describe, it, expect } from 'vitest';
import { newGrand, nextDay, validate, fit } from './regiment';
import { Battle, movement, protection, squadStats } from './battle';
import { exchangeColours, carrying } from './baggage';
import { decorate, raisePennant } from './colours';
import {
  reserveRate,
  honourRate,
  trophyDrill,
  trophies,
  honoursIncome,
  strongestSet,
  saleQuote,
  bulkSelection,
  setValue,
  reserveBonus,
} from './spoils';
import { coloursOf } from './orchard/wardrobe';
import { service } from './growth';

function returnFromValmy() {
  const c = newGrand(313),
    b = new Battle(c);
  expect(decorate(c)).toBe(false);
  b.begin();
  b['spawns'].length = 0;
  for (let i = 0; i < 8; i++)
    b.duty!.standard(
      b.squads[i].men[0],
      i + 15,
      i === 2,
      (['gun', 'horse', 'foot'] as const)[i % 3],
      ([1, 2, 3] as const)[i % 3],
    );
  b.step(4);
  b['finish'](true);
  expect(trophies(c)).toHaveLength(8);
  expect(validate(c)).toBe(true);
  nextDay(c);
  c.glory = 10;
  c.baggage!.supplies = 48;
  return c;
}
describe('Colours and custody', () => {
  it('permits both valid sets, apart from medals, army renown, and recurring income', () => {
    const c = returnFromValmy(),
      flags = trophies(c);
    expect(trophyDrill(c)).toBe(4);
    expect(honoursIncome(c)).toBe(2);
    expect(reserveBonus(1)).toBe(1);
    expect(reserveBonus(375)).toBe(85);
    for (const rate of [reserveRate, honourRate]) {
      for (let i = 1; i <= 375; i++) {
        expect(rate(i + 1)).toBeGreaterThan(rate(i));
        expect(rate(i + 1) - rate(i)).toBeLessThan(rate(i) - rate(i - 1));
      }
    }
    const copy = structuredClone(c);
    let sum = 0;
    for (let i = 0; i < 10; i++) {
      const preview = trophyDrill(copy);
      expect(trophyDrill(copy, true)).toBe(preview);
      sum += preview;
    }
    expect(sum).toBe(Math.floor(reserveRate(8) * 10));
    expect(validate(copy)).toBe(true);
    const best = strongestSet(flags);
    expect(setValue(best)).toBe(25);
    expect(setValue([flags[0], flags[0], flags[0]])).toBe(0);
    const alike = flags.filter((f) => f.suit === 'horse');
    expect(setValue(alike)).toBe(24);
    expect(exchangeColours(c, [0, 1, 1])).toBe(0);
    c.baggage!.supplies = carrying(c);
    const selected = best.map((f) => flags.indexOf(f));
    expect(exchangeColours(c, selected)).toBe(0);
    c.baggage!.supplies = 48;
    const crowns = c.stores;
    expect(exchangeColours(c, selected)).toBe(25);
    expect(c.stores).toBe(crowns + 6);
    expect(exchangeColours(c, selected)).toBe(0);
    expect(c.baggage!.supplies).toBe(73);
    expect(trophyDrill(c)).toBe(3);
    expect(honoursIncome(c)).toBe(2);
    expect(trophies(c)).toHaveLength(8);
    expect(validate(c)).toBe(true);
  });
  it('sells multiple sets atomically and preserves the register and victory income across saves', () => {
    const c = returnFromValmy(),
      flags = trophies(c),
      crowns = c.stores;
    const ids = bulkSelection(flags, 39);
    expect(saleQuote(ids.map((i) => flags[i]))).toEqual({ sets: 2, supplies: 39, crowns: 9 });
    expect(bulkSelection(flags, 38)).toHaveLength(3);
    expect(bulkSelection(flags, 14)).toHaveLength(0);
    expect(exchangeColours(c, [0, 3, 6, 0, 1, 2])).toBe(0);
    expect(exchangeColours(c, [0, 3, 6, 1, 4, 2])).toBe(0);
    expect(exchangeColours(c, [0, 3, 6, 1, 4, 50])).toBe(0);
    c.baggage!.supplies = carrying(c) - 38;
    expect(exchangeColours(c, ids)).toBe(0);
    expect(c.stores).toBe(crowns);
    expect(flags.every((f) => !f.exchanged)).toBe(true);
    c.baggage!.supplies--;
    expect(exchangeColours(c, ids)).toBe(39);
    expect(exchangeColours(c, ids)).toBe(0);
    const saved = JSON.parse(JSON.stringify(c));
    expect(validate(saved)).toBe(true);
    expect(saved.stores).toBe(crowns + 9);
    expect(saved.baggage.supplies).toBe(carrying(c));
    expect(trophies(saved).filter((f) => f.exchanged === c.night)).toHaveLength(6);
    expect(trophyDrill(saved)).toBe(1);
    expect(honoursIncome(saved)).toBe(2);
    expect(bulkSelection(trophies(saved), 100)).toHaveLength(0);
  });
  it('can sell two mixed sets even when a same-arm trio would strand the second set', () => {
    const flags = trophies(returnFromValmy()).slice(0, 7);
    const ids = bulkSelection(flags, 50);
    expect(saleQuote(ids.map((i) => flags[i]))).toEqual({ sets: 2, supplies: 50, crowns: 12 });
  });
  it('trains only fit companies in reserve on victory and respects the training ceiling', () => {
    const c = returnFromValmy();
    const b = new Battle(c),
      inCamp = b.party!.rest;
    expect(inCamp.length).toBeGreaterThan(0);
    const m = c.roster.filter((m) => inCamp.includes(m.company) && fit(c, m));
    m[0].returnDay = c.night + 2;
    m[1].xp = 95;
    const xp = m.map((s) => s.xp);
    b.begin();
    b['spawns'].length = 0;
    b['finish'](true);
    expect(m[0].xp).toBe(xp[0]);
    expect(m[1].xp).toBe(95);
    expect(m[2].xp).toBe(xp[2] + 4);
    expect(b.report!.posting!.trainees).toBe(m.length - 2);
    expect(b.report!.posting!.xp).toBe(4 * (m.length - 2));
  });
  it('ties supplemental bonuses to the bearer and keeps permanent credit for a purchase', () => {
    const c = returnFromValmy();
    expect(decorate(c)).toBe(true);
    expect(decorate(c)).toBe(false);
    expect(c.glory).toBe(9);
    expect(c.standardRank).toBe(1);
    c.stores = 80;
    expect(raisePennant(c, [1, 1], 'company')).toBe(true);
    expect(raisePennant(c, [1], 'arm')).toBe(true);
    expect(raisePennant(c, [1], 'company')).toBe(true);
    expect(c.stores).toBe(44);
    const b = new Battle(c),
      s = b.squads[1],
      co = c.companies[1];
    expect(s.pennant).toBe('company');
    const kit = coloursOf(co, 1, 2, c.standardRank).kit;
    expect((kit >> 17) & 7).toBe(1);
    expect((kit >> 20) & 3).toBe(2);
    const speed = movement(c, s),
      hurt = protection(c, s);
    expect(raisePennant(c, [1], 'arm')).toBe(true);
    squadStats(c, s, b.plan.weather, b.squads);
    expect(movement(c, s) * 1.06).toBeCloseTo(speed);
    expect(protection(c, s)).toBeCloseTo(0.94 * hurt);
    s.men.find((m) => m.man.role === 'bearer')!.hp = 0;
    squadStats(c, s, b.plan.weather, b.squads);
    expect(protection(c, s)).toBeCloseTo(hurt);
    expect(validate(c)).toBe(true);
    expect(service(c, 1)).toBeGreaterThan(0);
    co.pennants!.push('company');
    expect(validate(c)).toBe(false);
  });
});
