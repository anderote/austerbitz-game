import { describe, it, expect } from 'vitest';
import { newGrand, validate, nextDay } from './regiment';
import { Battle } from './battle';
import {
  purchase,
  carrying,
  carePlan,
  conductResearch,
  convoyReturn,
  issuePlan,
  mobiliseTrain,
  projectCost,
  repairCost,
  settleTrain,
  researchIncome,
  improvements,
} from './baggage';
import { branches, researchPoints, researchBook, studied } from './studies';
describe('Regimental research', () => {
  it('allows a first choice, then checks both paths and the balance before spending', () => {
    const c = newGrand(1),
      t = c.baggage!,
      gold = c.stores,
      supplies = t.supplies;
    expect(researchPoints(c)).toBe(3);
    expect(conductResearch(c, 'carpentry')).toBe(false);
    expect(conductResearch(c, 'ledger')).toBe(true);
    expect(conductResearch(c, 'ledger')).toBe(false);
    expect(conductResearch(c, 'nursing')).toBe(false);
    expect(researchPoints(c)).toBe(0);
    researchBook(c).points = 87;
    expect(conductResearch(c, 'packing')).toBe(true);
    expect(conductResearch(c, 'contracts')).toBe(false);
    expect(conductResearch(c, 'carpentry')).toBe(true);
    expect(conductResearch(c, 'spares')).toBe(true);
    expect(conductResearch(c, 'contracts')).toBe(false);
    expect(conductResearch(c, 'forward')).toBe(true);
    expect(conductResearch(c, 'contracts')).toBe(true);
    expect([researchPoints(c), t.supplies, c.stores]).toEqual([0, supplies, gold]);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
  });
  it('records income in the report and credits old campaigns just once', () => {
    const c = newGrand(21);
    expect(purchase(c, 'academy')).toBe(true);
    const b = new Battle(c);
    b.begin();
    expect(conductResearch(c, 'nursing')).toBe(false);
    b['finish'](true);
    expect(b.report?.supply?.research).toBe(3);
    expect(researchPoints(c)).toBe(6);
    expect(validate(c)).toBe(true);
    nextDay(c);
    const legacy = JSON.parse(JSON.stringify(c));
    for (const k of ['market', 'academy', 'recovery']) delete legacy.baggage.rank[k];
    delete legacy.baggage.research;
    delete legacy.history[0].supply.research;
    expect(validate(legacy)).toBe(true);
    new Battle(legacy);
    expect(researchPoints(legacy)).toBe(5);
    expect(conductResearch(legacy, 'nursing')).toBe(true);
    new Battle(legacy);
    expect(researchPoints(legacy)).toBe(2);
    expect(legacy.baggage.rank.academy).toBe(0);
    expect(validate(legacy)).toBe(true);
  });
  it('does not farm points through replays, defeats or repeated settlement', () => {
    const c = newGrand(1);
    mobiliseTrain(c);
    settleTrain(c, false, false, 0, 0);
    c.route!.replay = { day: 1, trial: 'standard' };
    mobiliseTrain(c);
    settleTrain(c, true, false, 0, 0);
    expect(researchPoints(c)).toBe(3);
    expect(conductResearch(c, 'ledger')).toBe(false);
    delete c.route!.replay;
    mobiliseTrain(c);
    for (let i = 0; i < 2; i++) settleTrain(c, true, false, 0, 0, 0, true);
    expect(researchPoints(c)).toBe(6);
  });
  it('combines all research branches with buildings and disables damaged facilities', () => {
    const c = newGrand(3),
      t = c.baggage!,
      base = carePlan(c),
      returning = convoyReturn(c),
      issue = issuePlan(c);
    researchBook(c).points = branches.flatMap(b => b.nodes).reduce((sum, node) => sum + node.cost, 0);
    for (const tree of branches)
      for (const node of tree.nodes) expect(conductResearch(c, node.key)).toBe(true);
    expect(researchPoints(c)).toBe(0);
    expect(issuePlan(c).pace).toBeCloseTo(issue.pace * 1.04);
    expect(issuePlan(c).morale).toBe(issue.morale + 3);
    expect(studied(c, 'drill')).toBe(1);
    expect(carrying(c)).toBe(150);
    expect(projectCost(c, 'academy')).toBe(30);
    for (const k of ['academy', 'market', 'recovery'] as const) {
      for (const _ of improvements[k].cost) {
        t.supplies = 320;
        expect(purchase(c, k)).toBe(true);
      }
      expect(projectCost(c, k)).toBeUndefined();
    }
    t.supplies = 30;
    expect(researchIncome(c)).toBe(17);
    expect(convoyReturn(c)).toBe(returning + 53);
    expect(carePlan(c)).toMatchObject({
      beds: base.beds, // Field nursing opens a stretcher post. Beds come from camp.
      bearers: base.bearers + 3,
      seconds: base.seconds - 2,
      discharge: base.discharge + 36,
    });
    expect(validate(c)).toBe(true);
    t.condition.billets = t.condition.ward = t.condition.wagons = 0;
    expect(researchIncome(c)).toBe(2);
    expect(carePlan(c).discharge).toBe(0);
    expect(repairCost(c, 'ward')).toBe(12);
    expect(convoyReturn(c)).toBeLessThan(returning);
  });
  it('rejects negative balances, duplicates, unknown studies and missing prerequisites', () => {
    const c = newGrand(3),
      copy = JSON.parse(JSON.stringify(c));
    for (const learned of [['contracts'], ['unknown'], ['ledger', 'ledger'], null]) {
      copy.baggage.research = { points: 3, learned };
      expect(validate(copy)).toBe(false);
    }
    copy.baggage.research = { points: -1, learned: [] };
    expect(validate(copy)).toBe(false);
  });
});
