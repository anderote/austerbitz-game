import { describe, it, expect } from 'vitest';
import { newExpedition, nextDay, validate } from './regiment';
import { Battle } from './battle';
import { selectDuty } from './deployment';
import { alternateDuty, orderBook, ordersBrief, docket, historicalOrders } from './orders-book';
import { continental } from './itinerary';
import { surveyOf } from './survey';
import { fieldIndex } from './world';
import { oldForts } from './regiment';

describe('Marching between campaign battles', () => {
  it.each([true, false])('saves just one march, including the chosen orders (grand=%s)', (grand) => {
    const c = newExpedition(44, 'regular', grand, grand ? 'europe' : undefined);
    const first = new Battle(c);
    expect(first.begin()).toBe(true);
    first['finish'](true);
    expect(selectDuty(c, true)).toBe(false);
    expect(nextDay(c)).toBe(true);
    expect(nextDay(c)).toBe(false);
    const firstOrders = orderBook(c);
    const after = structuredClone({
      roster: c.roster,
      history: c.history,
      stores: c.stores,
      train: c.baggage,
    });
    expect(selectDuty(c, true)).toBe(true);
    expect(orderBook(c)?.engagement).toBe('ambush');
    expect(selectDuty(c, false)).toBe(true);
    expect(orderBook(c)).toBe(firstOrders);
    expect(selectDuty(c, true)).toBe(true);
    expect({ roster: c.roster, history: c.history, stores: c.stores, train: c.baggage }).toEqual(after);
    const saved = JSON.parse(JSON.stringify(c));
    expect(validate(saved)).toBe(true);
    expect(ordersBrief(docket(saved), saved)).toContain('Column ambush');
    const b = new Battle(saved);
    expect(b.orders?.script.engagement).toBe('ambush');
    expect(b.begin()).toBe(true);
    expect(b.orders?.step?.action).toBe('intercept');
    b['finish'](true);
    expect(nextDay(saved)).toBe(true);
    expect(saved.night).toBe(3);
    expect(saved.route.alternate).toBeUndefined();
    expect(validate(saved)).toBe(true);
  });
  it('opens each alternative at the same historical stop and uses it for the survey and the field', () => {
    let total = 0;
    const c = newExpedition(83, 'regular', true, 'europe');
    for (const [i, f] of continental.fields.entries()) {
      c.night = i + 1;
      const other = alternateDuty(c);
      if (!other) continue;
      total++;
      const map = fieldIndex(c);
      c.works = oldForts(map);
      const primary = orderBook(c);
      expect(selectDuty(c, true), f.name).toBe(true);
      const b = new Battle(c);
      expect(b.map).toBe(map);
      expect(b.orders?.script).toBe(other);
      const survey = surveyOf(c, c.night, b.plan);
      expect(survey.posts.some((s) => s.detail === other.path[0].name)).toBe(true);
      expect(b.begin(), f.name).toBe(true);
      expect(b.orders?.active).toBe(true);
      expect(selectDuty(c, false), f.name).toBe(true);
      expect(orderBook(c)).toBe(primary);
    }
    expect(total).toBe(17);
  });
  it('keeps replay and single-country numbering independent', () => {
    const c = newExpedition(46, 'regular', true, 'italy');
    c.night = 3;
    expect(selectDuty(c, true)).toBe(true);
    expect(orderBook(c)?.engagement).toBe('wings');
    c.route!.replay = { day: 1, trial: 'standard' };
    expect(alternateDuty(c)).toBeUndefined();
    expect(selectDuty(c, false)).toBe(false);
    expect(orderBook(c)).toBe(historicalOrders[docket(c)]);
    expect(orderBook(c)?.path[0].name).toMatch(/ravine/i);
  });
});
