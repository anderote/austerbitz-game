import { describe, it, expect } from 'vitest';
import { newExpedition, nextDay, validate, arrivalPreview, type Campaign } from './regiment';
import { Battle, STEP, squadStats } from './battle';
import { setStudyOrder, conductResearch, researchIncome, studyCost, issuePlan } from './baggage';
import { researchBook, branches, studied } from './studies';
import { prediction, standardMarch, rolls, fieldMorale } from './column';
import { scoutNotes } from './staff-duty';

const all = (c: Campaign) => {
  const r = researchBook(c);
  r.points = branches.flatMap(b => b.nodes).reduce((sum, node) => sum + node.cost, 0);
  for (const tree of branches) for (const n of tree.nodes) expect(conductResearch(c, n.key)).toBe(true);
};
const win = (c: Campaign) => {
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  b['finish'](true);
  return b;
};
describe('Research in the field', () => {
  it('preserves paid older finals and unspent RP once and rejects invalid orders', () => {
    const c = newExpedition(4);
    c.baggage!.research = {
      learned: [
        'ledger',
        'packing',
        'carpentry',
        'contracts',
        'signals',
        'survey',
        'drill',
        'instructors',
        'nursing',
        'relays',
        'rounds',
        'triage',
      ],
      points: 17,
    };
    expect(validate(c)).toBe(true);
    new Battle(c);
    new Battle(c);
    const r = researchBook(c);
    expect(r.points).toBe(17);
    expect(r.learned).toHaveLength(18);
    expect(studied(c, 'rotation')).toBe(1);
    expect(validate(c)).toBe(true);
    expect(setStudyOrder(c, 'search', 1)).toBe(false);
    expect(setStudyOrder(c, 'ledger', 3)).toBe(false);
    r.orders = { rally: 10000 };
    expect(validate(c)).toBe(false);
    r.orders = { search: 1 };
    expect(validate(c)).toBe(false);
  });
  it('limits the staff college bonus to the first European win per theatre and reduces standalone costs', () => {
    const c = newExpedition(22, 'regular', true, 'europe');
    c.baggage!.rank.academy = 3;
    expect(researchIncome(c)).toBe(3);
    win(c);
    nextDay(c);
    expect(researchIncome(c)).toBe(2);
    const r = newExpedition(1);
    expect(branches[5].nodes.reduce((v, n) => v + studyCost(r, n), 0)).toBe(25);
  });
  it('dispatches selected companies, verifies both fronts, applies deputies and releases manual reserves', () => {
    const c = newExpedition(1, 'regular', true, 'europe');
    all(c);
    setStudyOrder(c, 'signals', 1);
    setStudyOrder(c, 'survey', 2);
    setStudyOrder(c, 'rotation', 3);
    setStudyOrder(c, 'instructors', 4);
    setStudyOrder(c, 'forward', 1);
    setStudyOrder(c, 'contracts', 1);
    c.baggage!.supplies = 18;
    c.baggage!.ration = 'hearty';
    setStudyOrder(c, 'ledger', 2);
    expect(issuePlan(c).protectedStores).toBeGreaterThan(0);
    const b = new Battle(c);
    const notes = scoutNotes(b);
    expect(notes.filter((n) => n.kind === 'wave').map((n) => n.text)).toHaveLength(2);
    expect(notes.filter((n) => n.kind === 'road')).toHaveLength(2);
    expect(b.begin()).toBe(true);
    expect(b.duty?.depots).toHaveLength(2);
    expect(b.squads[0].order.x).toBeCloseTo(b.orders!.marks[0].x);
    expect(b.squads[1].kit.reserve).toBe(true);
    expect(b.squads[2].kit.reserve).toBe(true);
    expect(b.move(1, { ...b.squads[1].order })).toBe(true);
    expect(b.squads[1].kit.reserve).toBe(false);
    expect(setStudyOrder(c, 'ledger', 0)).toBe(false);
    const s = b.squads[0];
    for (const m of s.men) m.man.role = 'private';
    s.men[0].man.role = 'sergeant';
    squadStats(c, s, 'Clear', b.squads);
    expect(s.officer).toBe(true);
  });
  it('forecasts the actual winter roll without touching the cache, charges once, and protects patients', () => {
    const c = newExpedition(14);
    all(c);
    win(c);
    expect(nextDay(c, { ...standardMarch(), cache: true })).toBe(true);
    expect(c.column!.cached).toBe(true);
    for (let n = 2; n < 7; n++) {
      win(c);
      expect(nextDay(c)).toBe(true);
    }
    win(c);
    const o = {
      ...standardMarch(),
      cache: true,
      shelter: true,
      surveyors: true,
      sledges: true,
      warmth: 1,
      leave: true,
    };
    const p = prediction(c, o),
      plain = prediction(c),
      cash = c.baggage!.supplies;
    expect(p.exposureLosses).toBeLessThan(plain.exposureLosses);
    expect(p.abandoned).toBe(0);
    expect(p.left).toBeLessThan(plain.left);
    const arrival = arrivalPreview(c, o)!;
    expect(c.column!.cached).toBe(true);
    expect(c.baggage!.supplies).toBe(cash);
    expect(nextDay(c, o)).toBe(true);
    expect(c.baggage!.supplies).toBe(cash + p.supplies);
    expect(c.column!.cached).toBeUndefined();
    expect(rolls(c)).toMatchObject({ ready: arrival.ready, survivors: arrival.survivors });
    expect(c.roster.some((m) => m.company === 0 && m.struck === 'exposure' && m.fallen === 8)).toBe(false);
    expect(validate(c)).toBe(true);
    win(c);
    const quarters = { ...standardMarch(), pace: 'rest' as const, quarters: true };
    expect(prediction(c, quarters).exposureLosses).toBe(0);
    expect(nextDay(c, quarters)).toBe(true);
    const morale = fieldMorale(c);
    delete c.history.at(-1)!.column!.next!.quarters;
    expect(fieldMorale(c) - morale).toBe(10);
  });
  it('recovers missing privates only after time is spent, keeps their XP and leaves fatalities alone', () => {
    const c = newExpedition(16, 'regular', true, 'europe');
    all(c);
    setStudyOrder(c, 'search', 2);
    setStudyOrder(c, 'rollcall', 1);
    win(c);
    nextDay(c);
    const people = c.roster.filter((m) => m.role === 'private' && !m.fallen).slice(0, 3);
    for (const [i, m] of people.entries()) {
      m.fallen = 1;
      m.returnDay = 0;
      delete m.ailing;
      m.struck = i === 0 ? 'disease' : 'desertion';
      m.xp = 18;
    }
    const b = new Battle(c);
    b.begin();
    b['secureField']();
    for (let i = 0; i < 19 * 24; i++) b.duty!.collect(STEP);
    expect(b.duty!.search.escorted).toBe(0);
    for (let i = 0; i < 11 * 24; i++) b.duty!.collect(STEP);
    expect(b.duty!.search.escorted).toBe(2);
    expect(b.duty!.search.found!.xp).toBe(18);
    expect(people[0].fallen).toBe(1);
    b.conclude();
    expect(b.report?.duty?.escorted).toBe(2);
    expect(validate(c)).toBe(true);
  });
  it('cannot bypass study requirements by submitting an unlearned march order', () => {
    const c = newExpedition(2);
    win(c);
    expect(nextDay(c, { ...standardMarch(), surveyors: true })).toBe(false);
    expect(nextDay(c, { ...standardMarch(), warmth: 1 })).toBe(false);
    expect(nextDay(c)).toBe(true);
  });
});
