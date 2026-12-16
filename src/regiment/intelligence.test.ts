import { formColumns } from './columns';
import { phase } from './road';
import { fieldIndex } from './world';
import { it, expect } from 'vitest';
import { intelligence } from './intelligence';
import { specialists } from './attaches';
import { appoint } from './baggage';
import { newExpedition, validate } from './regiment';
import { battlePlan, fronts } from './world';

it('reveals only purchased information and preserves it when the next field is drawn', () => {
  const c = newExpedition(38, 'regular', true, 'europe');
  const spy = specialists.findIndex((p) => p.role === 'Spy');
  const plan = battlePlan(c);
  const hire = (j: number) => {
    c.baggage!.supplies = 100;
    expect(appoint(c, spy, j)).toBe(true);
    return intelligence(c, plan)!;
  };
  expect(intelligence(c, plan)).toBeUndefined();
  const initial = hire(0);
  expect(initial.living + initial.dead).toBe(plan.total);
  expect(initial.waves[0].strength).toBeUndefined();
  expect(initial.waves[0].sector).toBeUndefined();
  const approach = hire(2);
  expect(approach.waves[0].sector).toBe(fronts[plan.fronts[0]]);
  expect(approach.waves[1].sector).toBeUndefined();
  const routes = hire(4);
  expect(routes.waves[1].sector).toBe(fronts[plan.fronts[1]]);
  expect(routes.waves[0].strength).toBeUndefined();
  const estimate = hire(1);
  expect(estimate.waves[0].strength).toMatch(/–|</);
  const full = hire(3);
  expect(full.waves[0].strength).toBe(plan.waveCounts[0].toLocaleString());
  expect(full.waves[0].detail).toBeUndefined();
  hire(5);
  const saved = JSON.parse(JSON.stringify(c));
  expect(validate(saved)).toBe(true);
  expect(battlePlan(saved)).toEqual(plan);
  for (const day of [1, 15, 80, 155, 180]) {
    saved.night = day;
    const next = battlePlan(saved);
    const intel = intelligence(saved, next)!;
    for (const [i, wave] of intel.waves.entries()) {
      expect(wave.strength).toBe(next.waveCounts[i].toLocaleString());
      expect(wave.sector).toBe(fronts[next.fronts[i]]);
      expect(wave.detail!.men + wave.detail!.dead).toBe(next.waveCounts[i]);
      expect(wave.detail!.guns).toBe(next.guns[i]);
      const main = wave.detail!.men - wave.detail!.guns - wave.detail!.flanks;
      const ranks = formColumns(
        fieldIndex(saved),
        i + 1,
        phase(saved),
        next.fronts[i],
        main,
        next.frontage,
        next.support === 'both',
      );
      expect(wave.detail!.horses).toBe(ranks.filter((m) => m.troop.role === 'horse').length);
      expect(wave.detail!.guard).toBe(next.hollow[i]);
      expect(wave.detail!.flanks).toBe(next.wings.length * next.flanks[i]);
    }
  }
});
