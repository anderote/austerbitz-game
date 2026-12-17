import { describe, it, expect } from 'vitest';
import { Battle, companyFigures } from './battle';
import { newMarch, validate, freePlaces } from './regiment';
import { issueBanners, bannerOrder } from './quartermaster';
import { progress, points, branches, statLimit, spend, milestones, validTraining } from './growth';
import { cardOrder } from './units';

describe('Company groups', () => {
  it('keeps hotkey identities even when the cards are grouped by arm', () => {
    const c = newMarch(11);
    expect(cardOrder(c.companies)).toEqual([0, 3, 1, 2, 4, 5, 6, 7, 8]);
    expect(c.companies[1].arm).toBe('line');
  });
  it('applies each company’s own points, prerequisites, and heroic level', () => {
    const c = newMarch(10);
    for (let i = 0; i < 6; i++) c.roster.find((m) => m.company === i)!.kills = [36, 10, 4, 1, 0, 40][i];
    const b = new Battle(c);
    expect(b.trainCorps('Infantry', 'watch', [0, 1, 2, 3, 4])).toEqual([0, 1]);
    expect(b.trainCorps('Infantry', 'drill')).toEqual([0]);
    expect(b.trainCorps('Infantry', 'drill')).toEqual([]);
    expect(b.trainCorps('Infantry', 'fury')).toEqual([0, 1, 2, 5]);
    expect(b.trainCorps('Infantry', 'power', [0, 2, 6])).toEqual([0, 2]);
    expect(b.trainCorps('Infantry', 'power', [0, 2, 6])).toEqual([0]);
    expect(b.trainCorps('Infantry', 'unknown')).toEqual([]);
    expect(points(c.companies[2], 'power')).toBe(1);
    expect(validate(c)).toBe(true);
  });
  it('supports twenty ranks in each stat and the second fork of every tree', () => {
    const c = newMarch(1),
      co = c.companies[0],
      kills = milestones.at(-1)!;
    for (let n = 0; n < statLimit; n++) expect(spend(co, kills, 'accuracy')).toBe(true);
    expect(spend(co, kills, 'accuracy')).toBe(false);
    for (const b of branches) {
      expect(spend(co, kills, b.nodes[6])).toBe(false);
      for (const k of b.nodes) expect(spend(co, kills, k)).toBe(true);
    }
    expect(progress(co, kills).perks).toBe(0);
    expect(validTraining(co, kills)).toBe(true);
  });
  it('prices only unowned standards and equips all or none', () => {
    const c = newMarch(2);
    c.companies[0].ribbons = 1;
    c.companies[1].standard = 'dawn';
    c.stores = 15;
    expect(bannerOrder(c, [0, 1, 2, 2], 'dawn')).toEqual({ changes: [0, 2], buyers: [2], cost: 16 });
    expect(issueBanners(c, [0, 1, 2], 'dawn')).toBe(false);
    expect(c.companies[0].standard).toBe('eagle');
    c.stores = 16;
    expect(issueBanners(c, [0, 1, 2], 'dawn')).toBe(true);
    expect(c.stores).toBe(0);
    expect(issueBanners(c, [0, 1, 2], 'eagle')).toBe(true);
    expect(issueBanners(c, [0, 1, 2], 'dawn')).toBe(true);
    expect(c.companies[2].banners).toEqual(['dawn']);
  });
  it('shows a combined draft price and respects beds already taken on the roster', () => {
    const c = newMarch(11),
      b = new Battle(c),
      before = freePlaces(c);
    c.stores = 1;
    const q = b.reinforcementOrder([0, 2]);
    expect(q.ready).toBe(false);
    expect(b.reinforceGroup([0, 2])).toBe(0);
    c.stores = q.cost;
    expect(b.reinforceGroup([0, 2])).toBe(q.count);
    expect(c.stores).toBe(0);
    expect(freePlaces(c)).toBe(before - q.count);
    expect(validate(c)).toBe(true);
  });
});

it('gives level 11 companies stronger base stats before spending any points', () => {
  const c = newMarch(11);
  const first = new Battle(c);
  const base = companyFigures(first, first.squads[0]);
  c.companies[0].past = milestones[10];
  const b = new Battle(c);
  const veteran = companyFigures(b, b.squads[0]);
  expect(progress(c.companies[0], b.squads[0].merit)).toMatchObject({ level: 11, stats: 10 });
  for (const key of ['health', 'damage', 'melee'] as const)
    expect(veteran[key]).toBeCloseTo(base[key] * 1.05);
});
