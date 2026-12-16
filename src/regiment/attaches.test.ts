import { it, describe, expect } from 'vitest';
import { specialists, prices, filled, deskCost, trained } from './attaches';
import { newExpedition, validate, nextDay } from './regiment';
import {
  carePlan,
  appoint,
  addDesk,
  convoyReturn,
  issuePlan,
  repairCost,
  projectCost,
  trainedSurgeons,
} from './baggage';
import { Battle } from './battle';

describe('Regimental attachés', () => {
  it('charges supplies only, checks both paths and preserves a paid appointment across a battle', () => {
    const c = newExpedition(24, 'regular', true, 'europe'),
      b = c.baggage!,
      initial = carePlan(c);
    const treasury = c.stores;
    expect(appoint(c, 2, 1)).toBe(false);
    expect(appoint(c, 2, 0)).toBe(true);
    expect(appoint(c, 2, 0)).toBe(false);
    expect(appoint(c, 2, 1)).toBe(true);
    expect(appoint(c, 2, 3)).toBe(false);
    expect(b.supplies).toBe(16);
    expect(c.stores).toBe(treasury);
    expect(carePlan(c).bearers).toBe(initial.bearers + 2);
    expect(trainedSurgeons(c)).toBeCloseTo(0.03);
    b.supplies = 120;
    expect(appoint(c, 2, 3)).toBe(true);
    expect(appoint(c, 2, 5)).toBe(false);
    expect(appoint(c, 2, 2)).toBe(true);
    expect(appoint(c, 2, 4)).toBe(true);
    expect(appoint(c, 2, 5)).toBe(false);
    b.supplies = 58;
    expect(appoint(c, 2, 5)).toBe(true);
    expect(b.supplies).toBe(0);
    expect(carePlan(c).beds).toBe(initial.beds + 8);
    expect(carePlan(c).discharge).toBe(initial.discharge + 6);
    expect(trainedSurgeons(c)).toBeCloseTo(0.06);
    b.supplies = 100;
    const fight = new Battle(c);
    expect(fight.begin()).toBe(true);
    expect(appoint(c, 1, 0)).toBe(false);
    fight['finish'](true);
    expect(appoint(c, 1, 0)).toBe(false);
    expect(nextDay(c)).toBe(true);
    const saved = JSON.parse(JSON.stringify(c));
    expect(validate(saved)).toBe(true);
    expect(trained(saved, 'faculty')).toBe(1);
    expect(filled(saved)).toBe(1);
  });
  it('unlocks desks, applies each appointment once and rejects corrupt books', () => {
    const c = newExpedition(12),
      t = c.baggage!,
      before = issuePlan(c),
      returning = convoyReturn(c);
    t.condition.guard = 0;
    const repair = repairCost(c, 'guard'),
      upgrade = projectCost(c, 'recovery')!;
    const original = new Battle(c);
    expect(addDesk(c)).toBe(false);
    for (const [i, person] of specialists.entries()) {
      if (i >= 2) {
        expect(appoint(c, i, 0)).toBe(false);
        const cost = deskCost(c);
        t.supplies = cost;
        expect(addDesk(c)).toBe(true);
        expect(t.supplies).toBe(0);
      }
      for (const [j] of person.skills.entries()) {
        t.supplies = prices[j];
        expect(appoint(c, i, j)).toBe(true);
        expect(t.supplies).toBe(0);
      }
    }
    t.supplies = 132;
    expect(addDesk(c)).toBe(false);
    expect(filled(c)).toBe(specialists.length);
    expect(validate(c)).toBe(true);
    expect(repairCost(c, 'guard')).toBeLessThan(repair);
    expect(projectCost(c, 'recovery')).toBeLessThan(upgrade);
    expect(convoyReturn(c)).toBe(returning + 8);
    expect(issuePlan(c).morale).toBe(before.morale + 5);
    expect(issuePlan(c).pace).toBeCloseTo(before.pace * 1.02);
    expect(issuePlan(c).need).toBe(before.need - 1);
    const trainedArmy = new Battle(c);
    trainedArmy.begin();
    expect(trainedArmy.duty!.teams).toBe(4);
    expect(trainedArmy.squads[0].reach).toBeCloseTo(original.squads[0].reach + 2);
    for (const forged of [
      { desks: 1, paid: [] },
      { desks: 2, paid: ['faculty'] },
      { desks: 2, paid: ['bogus'] },
      { desks: 2, paid: ['smith', 'smith'] },
      { desks: 2, paid: ['guide', 'band', 'surgeon'] },
    ]) {
      const copy = JSON.parse(JSON.stringify(c));
      copy.baggage.attaches = forged;
      expect(validate(copy)).toBe(false);
    }
  });
});
