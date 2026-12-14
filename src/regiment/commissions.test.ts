import { it, describe, expect } from 'vitest';
import { Battle } from './battle';
import { chapters } from './career';
import {
  newExpedition,
  type Campaign,
  validate,
  workCap,
  expenses,
  nextDay,
  arrivalPreview,
} from './regiment';
import {
  allowance,
  commissionTerms,
  fundService,
  treatmentLeft,
  standardMarch,
  prediction,
  fieldPace,
  fieldMorale,
} from './column';
import { commissioned, localOffices, services } from './commissions';
import { carePlan, convoyReturn, issuePlan } from './baggage';
function army(chapter?: string) {
  const c = newExpedition(1812, 'regular', !!chapter);
  c.glory = 100;
  c.stores = 30000;
  if (chapter) c.night = 1 + chapters.find((ch) => ch.key === chapter)!.fields[0].id;
  return c;
}
function won(c: Campaign) {
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  b['finish'](true);
}
describe('Local services', () => {
  it('offers a distinct pair of services in each of the 18 postings and quotes the remaining battles only', () => {
    const pairs = new Set<string>();
    for (const ch of chapters) {
      const c = army(ch.key),
        q = commissionTerms(c)!;
      expect(q.days).toBe(ch.fields.length);
      const pair = localOffices[ch.key];
      pairs.add(pair.slice().sort().join(','));
      for (const k of pair) expect(services[k]).toBeDefined();
      c.night += q.days - 1;
      const last = commissionTerms(c)!;
      expect(q.cost).toBe(last.cost * q.days);
      expect(last.days).toBe(1);
    }
    expect(pairs.size).toBe(18);
  });
  it('only charges a valid purchase, caps it at three ranks and keeps Russia closed', () => {
    const c = army();
    const q = commissionTerms(c)!;
    expect(q.days).toBe(12);
    expect(fundService(c, 'school')).toBe(false);
    c.stores = q.cost - 1;
    expect(fundService(c, 'escort')).toBe(false);
    c.glory = 0;
    c.stores = q.cost;
    expect(fundService(c, 'escort')).toBe(false);
    c.glory = q.glory;
    expect(fundService(c, 'escort')).toBe(true);
    expect([c.stores, c.glory]).toEqual([0, 0]);
    c.glory = 20;
    c.stores = 5000;
    expect(fundService(c, 'ambulance')).toBe(false);
    expect(fundService(c, 'escort')).toBe(true);
    expect(fundService(c, 'escort')).toBe(true);
    expect(fundService(c, 'escort')).toBe(false);
    expect(allowance(c)).toBe(0);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    c.night = 10;
    const warm = prediction(c);
    delete c.column!.commission;
    const plain = prediction(c);
    expect(warm.left).toBeLessThan(plain.left);
    expect(warm.lost).toBeLessThan(plain.lost);
    expect(warm.ill).toBeLessThan(plain.ill);
  });
  it('applies hospital ranks to the beds, the camp and the same forecast used by the return', () => {
    const c = army();
    const before = carePlan(c),
      care = treatmentLeft(c);
    expect(fundService(c, 'ambulance')).toBe(true);
    expect(carePlan(c).beds - before.beds).toBe(3);
    expect(treatmentLeft(c) - care).toBe(8);
    expect(carePlan(c).discharge - before.discharge).toBe(8);
    c.baggage!.condition.ward = 0;
    expect(treatmentLeft(c)).toBe(0);
    expect(carePlan(c).discharge).toBe(0);
    c.baggage!.condition.ward = 100;
    for (const m of c.roster.slice(80, 275)) m.returnDay = 4;
    won(c);
    const expected = arrivalPreview(c, standardMarch());
    expect(expected!.recovered).toBe(before.discharge + 8);
    expect(nextDay(c)).toBe(true);
    expect(c.history[0].column!.next).toEqual(expected);
    expect(commissioned(c, 'ambulance')).toBe(1);
    expect(validate(c)).toBe(true);
  });
  it('funds regional projects, transport, rations, campaign speed and veteran experience', () => {
    const c = army('north');
    const base = expenses(c, 'rampart'),
      cap = workCap(c);
    expect(fundService(c, 'pioneers')).toBe(true);
    expect(expenses(c, 'rampart')).toBe(base - 2);
    expect(workCap(c)).toBe(cap + 2);
    const f = army('north');
    expect(fundService(f, 'school')).toBe(true);
    won(f);
    expect(f.roster[0].xp).toBe(5);
    expect(f.history[0].column?.commission?.key).toBe('school');
    expect(fundService(f, 'school')).toBe(false);
    const g = army('egypt'),
      need = issuePlan(g).need;
    expect(fundService(g, 'kitchens')).toBe(true);
    expect(issuePlan(g).need).toBe(need - 2);
    const a = army('italy'),
      pace = fieldPace(a),
      morale = fieldMorale(a);
    expect(fundService(a, 'guides')).toBe(true);
    expect(fieldPace(a)).toBeCloseTo(pace * 1.03);
    expect(fieldMorale(a)).toBe(morale + 1);
    const m = army('france'),
      reward = convoyReturn(m);
    expect(fundService(m, 'market')).toBe(true);
    expect(convoyReturn(m)).toBe(reward + 6);
    const d = army('rhine'),
      normal = new Battle(structuredClone(d));
    expect(normal.begin()).toBe(true);
    expect(fundService(d, 'drivers')).toBe(true);
    const battle = new Battle(d);
    expect(battle.begin()).toBe(true);
    expect(battle.duty!.loads).toBe(normal.duty!.loads + 4);
    expect(fundService(d, 'drivers')).toBe(false);
  });
  it('ends at the chapter border, restores a local choice, and carries half of the reputation difference', () => {
    const c = army('north');
    c.night = chapters[0].fields.length;
    c.column!.respect = 86;
    expect(fundService(c, 'school')).toBe(true);
    won(c);
    expect(c.column!.respect).toBe(86);
    expect(nextDay(c)).toBe(true);
    expect(c.column!.respect).toBe(68);
    expect(c.column!.commission).toBeUndefined();
    expect(fundService(c, 'market')).toBe(true);
    expect(c.history.at(-1)?.column?.commission?.key).toBe('school');
  });
  it('disables local funding on replays and rejects wrong postings or fabricated ranks', () => {
    const c = army();
    fundService(c, 'escort');
    c.route!.replay = { day: 1, trial: 'standard' };
    expect(commissioned(c, 'escort')).toBe(0);
    expect(fundService(c, 'escort')).toBe(false);
    delete c.route!.replay;
    c.column!.commission!.key = 'pioneers';
    expect(validate(c)).toBe(false);
    c.column!.commission = { key: 'ambulance', rank: 4 };
    expect(validate(c)).toBe(false);
  });
});
