import { describe, expect, it } from 'vitest';
import { newGrand, newCampaign, learn, build, validate, workCap } from './regiment';
import { Battle, movement, recovery } from './battle';
import { carePlan, carrying, convoyReturn, issuePlan, projectCost } from './baggage';
import { schools, traditions, known, canResearch, researchCost, validTraditions } from './traditions';
import { upgradeCost, isPost } from './defences';

function full() {
  const c = newGrand(212);
  c.glory = 5000;
  for (let n = 1; n <= 2; n++)
    for (const s of schools)
      for (const k of s.nodes) {
        const cost = researchCost(c, k),
          before = c.glory;
        expect(learn(c, k)).toBe(true);
        expect(known(c, k)).toBe(n);
        expect(c.glory).toBe(before - cost);
      }
  return c;
}
describe('A regimental education', () => {
  it('covers each tradition once and requires both arms of the tree at each rank', () => {
    const c = newGrand(20);
    c.glory = 900;
    const keys = schools.flatMap((s) => s.nodes);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.sort()).toEqual(Object.keys(traditions).sort());
    for (const {
      nodes: [root, a, b, d, e, last],
    } of schools) {
      const before = c.glory;
      expect(learn(c, last)).toBe(false);
      expect(learn(c, b)).toBe(false);
      expect(c.glory).toBe(before);
      for (const k of [root, a, d, b]) expect(learn(c, k)).toBe(true);
      expect(learn(c, last)).toBe(false);
      expect(learn(c, e)).toBe(true);
      expect(learn(c, last)).toBe(true);
      expect(learn(c, last)).toBe(false);
      expect(learn(c, d)).toBe(false);
    }
    expect(validate(c)).toBe(true);
  });
  it('restores older roots, rejects missing prerequisites and never overspends renown', () => {
    const c = newCampaign(9);
    c.glory = 0;
    expect(learn(c, 'train')).toBe(false);
    expect(canResearch(c)).toBe(false);
    c.glory = 1;
    expect(learn(c, 'fellowship')).toBe(true);
    expect(c.glory).toBe(0);
    expect(validTraditions({ ...c.tech, heralds: 2 })).toBe(false);
    expect(validTraditions({ ...c.tech, heralds: 1 })).toBe(true);
    expect(validTraditions({ ...c.tech, heralds: 1.3 })).toBe(false);
    expect(validTraditions({ ...c.tech, heralds: 3 })).toBe(false);
    expect(learn(c, 'constructor' as never)).toBe(false);
    const restore = JSON.parse(JSON.stringify(c));
    delete restore.tech.maintenance;
    expect(validate(restore)).toBe(true);
    expect(learn(restore, 'maintenance')).toBe(false);
  });
  it('applies medical, logistics, works, training and rally benefits to a restored company', () => {
    const c = full();
    expect(canResearch(c)).toBe(false);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    const empty = newGrand(212);
    const before = carePlan(empty),
      after = carePlan(c);
    expect(after.beds).toBe(before.beds + 4); // Ambulance corps. Convalescents earns renown.
    expect(after.seconds).toBe(before.seconds - 4);
    expect(after.bearers).toBe(before.bearers + 4);
    expect(after.pace).toBeGreaterThan(before.pace);
    expect(carrying(c)).toBe(carrying(empty) + 50);
    expect(convoyReturn(c)).toBe(convoyReturn(empty) + 12);
    expect(issuePlan(c).need).toBeLessThan(issuePlan(empty).need);
    expect(projectCost(c, 'ward')!).toBeLessThan(projectCost(empty, 'ward')!);
    expect(workCap(c)).toBe(workCap(empty) + 6);
    expect(build(c, { x: -45, z: -9 }, 'redoubt')).toBe(true);
    const w = c.works.at(-1)!;
    if (!isPost(w)) throw Error('position missing');
    expect(upgradeCost(w, c)).toBeLessThan(upgradeCost(w));
    const b = new Battle(c),
      first = new Battle(empty);
    for (const s of b.squads) {
      expect(movement(c, s)).toBeGreaterThan(movement(empty, first.squads[s.id]));
      expect(s.reach).toBeGreaterThanOrEqual(first.squads[s.id].reach);
    }
    expect(recovery(c, b.squads[1])).toBeGreaterThan(recovery(empty, first.squads[1]));
    b.begin();
    expect(b.soundRally()).toBe(true);
    expect(b.rally).toBe(26);
    expect(b.repairDelay(w)).toBe(6);
  });
});
