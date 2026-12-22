import { describe, expect, it } from 'vitest';
import { Battle, STEP } from './battle';
import { build, newGrand, validate, nextDay } from './regiment';
import { carePlan, details, detailMarks, issuePlan, packDetail, purchase, funded } from './baggage';
import { practiceField } from './scenarios';
import { service } from './growth';
import { continental } from './itinerary';
import { historicalOrders } from './orders-book';

function gather(b: Battle, company: number, index = 0) {
  const s = b.squads[company],
    { x, z } = b.orders!.marks[index];
  s.at = { x, z };
  for (const p of s.men) Object.assign(p, { x, z, goal: { x, z } });
}
describe('Support crews', () => {
  it('moves a marching company faster with guides and reduces wear only with pioneers', () => {
    const simulate = (crew?: 'guides' | 'pioneers') => {
      const c = newGrand(41);
      if (crew) {
        expect(purchase(c, crew)).toBe(true);
        expect(packDetail(c, crew)).toBe(true);
      }
      expect(build(c, { x: 0, z: -8 }, 'barricade')).toBe(true);
      const b = new Battle(c),
        s = b.squads[0],
        w = c.works.at(-1)!;
      b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
      b.begin();
      b.countdown = 400;
      const before = s.at.z;
      expect(b.move(s.id, { ...s.order, z: s.at.z - 30 })).toBe(true);
      b.step(2);
      b['spawn']({ x: w.x, z: w.z, goal: w.x, time: 0, kind: 'lost' });
      Object.assign(b.mobs[0], { x: w.x, z: w.z });
      const life = w.life;
      expect(b['stop'](b.mobs[0], w, 0.1)).toBe(true);
      return { wear: life - w.life, distance: before - s.at.z };
    };
    const plain = simulate(),
      guides = simulate('guides'),
      pioneers = simulate('pioneers');
    expect(guides.distance).toBeGreaterThan(plain.distance);
    expect(pioneers.distance).toBeCloseTo(plain.distance);
    expect(pioneers.wear).toBeCloseTo(plain.wear * 0.8);
    expect(guides.wear).toBeCloseTo(plain.wear);
  });
  it('drops an unaffordable crew after packing and never gives service for a defeat', () => {
    const c = newGrand(33),
      t = c.baggage!;
    purchase(c, 'guides');
    expect(packDetail(c, 'guides')).toBe(true);
    t.supplies = issuePlan(c).cost;
    const b = new Battle(c);
    b.begin();
    expect(b.issue.detail).toBeUndefined();
    expect(t.supplies).toBe(0);
    b['finish'](true);
    expect(detailMarks(c, 'guides')).toBe(0);
    nextDay(c);
    expect(packDetail(c, 'guides')).toBe(true);
    const lost = new Battle(c);
    lost.begin();
    lost['finish'](false);
    expect(lost.report?.supply?.detail).toBe('guides');
    expect(detailMarks(c, 'guides')).toBe(0);
  });
  it('loads a previous train, rejects invalid crews and reserves a single fee after attachments and rations', () => {
    const c = newGrand(29),
      t = c.baggage!;
    const old = JSON.parse(JSON.stringify(c));
    for (const k of details) delete old.baggage.rank[k];
    expect(validate(old)).toBe(true);
    new Battle(old);
    expect(old.baggage.rank.guides).toBe(0);
    old.baggage.detail = 'guard';
    expect(validate(old)).toBe(false);
    old.baggage.detail = 'guides';
    expect(validate(old)).toBe(false);
    t.supplies = 100;
    expect(packDetail(c, 'guides')).toBe(false);
    expect(purchase(c, 'guides')).toBe(true);
    expect(purchase(c, 'pioneers')).toBe(true);
    const before = t.supplies,
      plan = issuePlan(c, 6);
    expect(packDetail(c, 'guides', 6)).toBe(true);
    expect(packDetail(c, 'pioneers', 6)).toBe(true);
    expect(issuePlan(c, 6)).toMatchObject({ issued: plan.issued + 14, detail: 'pioneers' });
    expect(t.supplies).toBe(before);
    expect(validate(structuredClone(c))).toBe(true);
    expect(packDetail(c, 'pioneers')).toBe(true);
    expect(t.detail).toBeUndefined();
    expect(packDetail(c, 'guides')).toBe(true);
    t.supplies = plan.issued + 9;
    expect(issuePlan(c, 6)).toMatchObject({ issued: plan.issued, detail: undefined, detailCost: 0 });
    expect(packDetail(c, 'pioneers', 6)).toBe(false);
    t.condition.billets = 0;
    expect(issuePlan(c).detail).toBeUndefined();
  });
  it('uses the paid infirmary for one battle then needs a fresh allocation and field service to upgrade', () => {
    const c = newGrand(31),
      t = c.baggage!;
    t.supplies = 115;
    expect(purchase(c, 'ambulances')).toBe(true);
    expect(funded(c, 'ambulances')).toBe(false);
    const basic = carePlan(c);
    for (let i = 1; i <= 2; i++) {
      expect(packDetail(c, 'ambulances')).toBe(true);
      const b = new Battle(c),
        before = t.supplies;
      expect(b.hospital!.plan).toEqual(basic);
      expect(b.begin()).toBe(true);
      expect(b.begin()).toBe(false);
      expect(t.supplies).toBe(before - b.issue.need - 16);
      expect(packDetail(c, 'ambulances')).toBe(false);
      expect(b.hospital!.plan).toMatchObject({ bearers: basic.bearers + 4, beds: basic.beds + 8 });
      b['finish'](true);
      expect(t.detail).toBeUndefined();
      expect(b.report?.supply?.detail).toBe('ambulances');
      expect(detailMarks(c, 'ambulances')).toBe(i);
      expect(detailMarks(c, 'guides')).toBe(0);
      expect(nextDay(c)).toBe(true);
      expect(validate(structuredClone(c))).toBe(true);
      expect(new Battle(c).hospital!.plan).toEqual(basic);
    }
    expect(purchase(c, 'ambulances')).toBe(true);
    expect(purchase(c, 'ambulances')).toBe(false);
  });
  it('rewards completed orders with two service marks and company XP without inventing kills', () => {
    const c = newGrand(57);
    expect(purchase(c, 'guides')).toBe(true);
    expect(packDetail(c, 'guides')).toBe(true);
    const b = new Battle(c),
      o = b.orders!;
    b.begin();
    b.wave = b.plan.waveCounts.length;
    for (let i = 0; i < o.count; i++) {
      gather(b, 0);
      o.update(25);
    }
    expect(o.complete).toBe(true);
    b['finish'](true);
    expect(detailMarks(c, 'guides')).toBe(2);
    expect(b.report?.supply?.research).toBe(3);
    expect(b.report?.kills).toBe(0);
    expect(b.report?.companies?.[0]).toMatchObject({ orderXP: 12, slain: 0 });
    expect(service(c, 0)).toBe(12);
    expect(service(c, 1)).toBe(0);
    expect(validate(structuredClone(c))).toBe(true);
  });
});

describe('Campaign pacing', () => {
  it('breaks up the defensive runs throughout all chapters', () => {
    let run = 0,
      decisive = 0;
    for (const f of continental.fields) {
      if (historicalOrders[f.mapId].engagement) {
        run = 0;
        decisive++;
      } else run++;
      expect(run, f.name).toBeLessThanOrEqual(3);
    }
    expect(decisive).toBeGreaterThanOrEqual(94);
  });
  it.each([0, 1])('locks in road %i and demands a sustained rally before victory', (side) => {
    const b = new Battle(practiceField('#battle-bailen')!),
      o = b.orders!;
    b.begin();
    gather(b, 0, side);
    o.update(6);
    expect(o.index).toBe(1);
    expect(o.marks[0]).toMatchObject(o.sites[side ? 'east' : 'west']);
    gather(b, 0);
    gather(b, 1);
    o.update(10);
    expect(o.summary).toContain('2/3 companies');
    expect(o.time).toBe(0);
    gather(b, 2);
    o.update(6);
    expect(o.time).toBe(6);
    b.squads[2].routing = 10;
    o.update(2);
    expect(o.time).toBe(0);
    b.squads[2].routing = 0;
    o.update(8);
    b.step(STEP);
    expect(b.victorySeconds).toBe(0);
    expect(b.canExtract).toBe(true);
    expect(b.conclude()).toBe(true);
    expect(b.report?.won).toBe(true);
    expect(b.report?.companies?.filter((co) => co.orderXP)).toHaveLength(3);
    expect(b.report?.orders?.decisive).toBe(true);
  });
  it('counts surviving companies, including a routed company that can still return', () => {
    const b = new Battle(practiceField('#battle-bailen')!),
      o = b.orders!;
    b.begin();
    gather(b, 0);
    o.update(6);
    for (const s of b.squads.slice(3)) s.men.length = 0;
    b.squads[2].routing = 5;
    expect(o.musterSize).toBe(3);
    b.squads[2].fleeing = true;
    expect(o.musterSize).toBe(2);
    gather(b, 0);
    gather(b, 1);
    o.update(9);
    expect(o.canExtract).toBe(true);
  });
});
