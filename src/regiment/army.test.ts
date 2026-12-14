import { describe, it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import {
  available,
  build,
  enlist,
  learn,
  newCampaign,
  newMarch,
  oldForts,
  validate,
  mobilise,
  freePlaces,
  slots,
  markPrice,
  troopCap,
} from './regiment';
import { cardOrder } from './units';
import { ranks } from './world';
import { Navigation } from './navigation';
import { convoyLine, medicalTent, bivouac } from './camp';

describe('Scale of the field army', () => {
  it('forms 120 per infantry company with a separate classic campaign', () => {
    const c = newMarch(4),
      b = new Battle(c);
    expect(b.squads.map((s) => s.men.length)).toEqual([120, 120, 120, 120, 120, 120, 30, 30, 3]);
    expect(new Set(c.roster.map((m) => m.name)).size).toBe(783);
    expect(new Set(b.men.map((p) => p.x + ' ' + p.z)).size).toBe(783);
    expect([troopCap(c), freePlaces(c), markPrice(c)]).toEqual([960, 177, 16]);
    expect(available(newCampaign(4), 0).length).toBe(40);
    expect(validate(c)).toBe(true);
  });
  it('loads older marching columns only once and keeps names, XP, wounds and losses', () => {
    const c = newCampaign(22);
    c.route = { scores: {} };
    c.works = oldForts(3);
    c.roster[0].xp = 66;
    c.roster[1].fallen = 1;
    c.roster[2].returnDay = 2;
    const old = structuredClone(c.roster);
    const one = new Battle(c),
      again = new Battle(structuredClone(c));
    expect(one.fit).toBe(718);
    expect(again.fit).toBe(718);
    expect(c.roster.slice(0, old.length)).toEqual(old);
    expect(mobilise(c).roster.length).toBe(720);
    expect(validate(c)).toBe(true);
  });
  it('allows a full 24 companies, 120 per new infantry company and validates a round trip', () => {
    const c = newMarch(22);
    c.stores = 99000;
    for (let i = 0; i < 8; i++) expect(build(c, { x: -120 + i * 8, z: 37 }, 'barracks')).toBe(true);
    for (let i = 9; i < 24; i++) expect(enlist(c, 'line')).toBe(i);
    const b = new Battle(c);
    expect(available(c, 23).length).toBe(120);
    expect(b.fit).toBe(2583);
    expect(slots(c)).toBe(24);
    expect(cardOrder(c.companies)).toHaveLength(24);
    expect(ranks[slots(c) - 1]).toBe('XXIV');
    expect(enlist(c, 'six')).toBe(-1);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
  });
  it('keeps a clear evacuation road on twelve different fields', () => {
    const set = new Set<string>();
    for (let i = 3; i < 15; i++) {
      const z = convoyLine(i),
        nav = new Navigation(oldForts(i), i),
        start = { x: 2, z: 10 },
        ward = medicalTent(i);
      expect(nav.via(start, ward)).toBeDefined();
      expect(nav.flee(start, false)?.at(-1)?.z).toBeCloseTo(45);
      expect(ward.z).toBeLessThan(z);
      set.add(bivouac(i)!.title);
    }
    expect(set.size).toBe(12);
  });
});
describe('Automatic repair', () => {
  for (const level of [0, 1, 2])
    it('restores only intact works after the cooldown, rank ' + level, () => {
      const c = newMarch(444);
      c.glory = 4;
      for (let i = 0; i < level; i++) expect(learn(c, 'maintenance')).toBe(true);
      const w = c.works[0];
      w.life = w.max * 0.25;
      const ruin = { ...w, x: -62, z: 4, life: 0 };
      c.works.push(ruin);
      const b = new Battle(c),
        purse = c.stores;
      b.begin();
      b.step(7);
      expect(w.life).toBeCloseTo(w.max * 0.25);
      b.step(3 - STEP);
      expect(w.life).toBeCloseTo(w.max * (0.25 + level * 0.04));
      expect(ruin.life).toBe(0);
      expect(c.stores).toBe(purse);
      // As at dawn, only surviving works are written to the campaign save.
      c.works = c.works.filter((w) => w.life > 0);
      expect(validate(c)).toBe(true);
    });
});
