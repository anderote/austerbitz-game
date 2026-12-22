import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { validate, newMarch, nextDay, oldForts } from './regiment';
import { fieldIndex, arena } from './world';
import { deployLine } from './deployment';
import { russianOrders } from './russian-orders';
import { horseStrength } from './columns';
import { mounted } from './units';

function field(day: number, grand = false) {
  const c = grand ? newMarch(912, 'regular', true, 'europe') : newMarch(912);
  c.night = grand ? 137 + day : day;
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  return b;
}
describe('The Russian column', () => {
  it('shares a briefing and a counted first echelon on both routes, with no rising before Borodino', () => {
    for (const grand of [true, false])
      for (let day = 1; day <= 12; day++) {
        const b = field(day, grand),
          wave = b['spawns'];
        expect(b.orders?.script).toBe(russianOrders[day - 1]);
        expect(wave).toHaveLength(b.plan.waveCounts[0]);
        expect(wave.filter((a) => a.troop)).toHaveLength(b.plan.regiments[0]);
        expect(wave.filter((a) => a.troop?.role === 'crew')).toHaveLength(b.plan.guns[0]);
        if (day < 4) expect(b.plan.regiments).toEqual(b.plan.waveCounts);
        if (day === 4) {
          expect(b.plan.regiments[0]).toBe(b.plan.waveCounts[0]);
          expect(b.plan.regiments[1]).toBeLessThan(b.plan.waveCounts[1]);
        }
        if (day >= 7) {
          expect(b.plan.regiments[0]).toBeGreaterThan(0);
          expect(b.plan.regiments[0]).toBeLessThan(b.plan.waveCounts[0]);
        }
      }
    expect(russianOrders.filter((q) => q.path.some((s) => s.action === 'escort'))).toHaveLength(3);
  });
  it('uses the same riders for a visible screen and a two-sided ambush', () => {
    const b = field(8);
    const o = b.orders!;
    const riders = b['spawns'].filter((a) => a.troop?.unit.cavalry);
    expect(riders).toHaveLength(3 * horseStrength);
    expect(riders.filter((q) => q.time === 0)).toHaveLength(horseStrength);
    const flankers = riders.filter((q) => q.time > 50);
    expect(flankers).toHaveLength(2 * horseStrength);
    for (const side of [-1, 1])
      expect(flankers.filter((a) => a.x * side >= arena(b.map).right - 14)).toHaveLength(horseStrength);
    const scout = b.squads.find((s) => s.men.length && mounted(b.c.companies[s.id].arm));
    const lead = scout ?? b.squads.find((s) => s.men.length)!;
    lead.at = { ...o.sites.upper };
    b.time = 5;
    o.movements!.update();
    if (scout) {
      expect(o.revealed).toBe(true);
      expect(o.movements!.ambush).toBe(true);
      b.time += 11;
      o.movements!.update();
    }
    expect(o.movements!.ambush).toBe(false);
    expect(Math.max(...flankers.map((a) => a.time))).toBeLessThan(8);
    expect(b.pending).toBe(b.plan.waveCounts[0]);
  });
  it('keeps a quiet raid quiet until contact or a shot. A beacon draws real men down a road', () => {
    const b = field(9),
      o = b.orders!;
    expect(b.wings).toHaveLength(0);
    expect(b.squads.every((s) => s.fireMode === 'hold')).toBe(true);
    b.step(2);
    expect(o.movements!.sleeping).toBe(true);
    const total = b.mobs.length + b.pending;
    expect(b.pending).toBeGreaterThan(0);
    b.squads[0].shots++;
    b.step(0.5);
    expect(o.movements!.alarm).toBe(true);
    expect(b.mobs.length + b.pending).toBe(total);
    expect(b['spawns'].at(-1)!.time).toBeLessThan(16);
    o['finishStep']();
    o.time = o.step!.seconds;
    const strength = b.remaining;
    expect(o.respond(true)).toBe(true);
    expect(o.respond(true)).toBe(false);
    expect(b.allies).toHaveLength(36);
    expect(b.remaining).toBe(strength);
    expect(b.allies.every((a) => a.x > arena(b.map).right - 35)).toBe(true);
    const first = b.allies[0].x;
    b.step(1);
    expect(b.allies[0].x).toBeLessThan(first);
  });
  it('requires two living men in five for the escape, including companies beyond the lead', () => {
    const b = field(10),
      o = b.orders!;
    o['finishStep']();
    o['finishStep']();
    expect(o.step?.action).toBe('evacuate');
    expect(o.escapeTarget).toBe(Math.ceil(0.4 * b.fit));
    const mark = o.marks[0];
    for (const s of b.squads) {
      s.at = { ...mark };
      for (const p of s.men) {
        p.x = mark.x;
        p.z = mark.z + 60;
      }
    }
    const soldiers = b.squads.flatMap((s) => s.men);
    for (const p of soldiers.slice(0, o.escapeTarget - 1)) p.z = mark.z;
    for (let i = 0; i < 12; i++) o.update(0.5);
    expect(o.complete).toBe(false);
    soldiers[o.escapeTarget - 1].z = mark.z;
    for (let i = 0; i < 12; i++) o.update(0.5);
    expect(o.canExtract).toBe(true);
    expect(b.conclude()).toBe(true);
    expect(b.report?.orders?.survivors?.mustered).toBe(o.escapeTarget);
  });
  // Transit uses the real close, travel and save validator. The navigation
  // tests in orders.test.ts independently play out every step on the map.
  for (const first of [false, true])
    it(
      'carries each ' + (first ? 'first' : 'second') + ' choice across save and reload, for one posting only',
      () => {
        let c = newMarch(101);
        for (let day = 1; day <= 12; day++) {
          const b = new Battle(c);
          expect(b.begin()).toBe(true);
          const o = b.orders!;
          if (day === 4) {
            expect(o.revealed).toBe(!first);
            const times = b['spawns']
              .filter((a) => a.troop?.unit.cavalry && !a.troop.unit.flankGuard)
              .map((a) => a.time);
            expect(Math.min(...times)).toBe(first ? 18 : 43);
          } else if (day === 10) expect(o.revealed).toBe(!first);
          else if (day === 12) expect(o.crossing!.tools).toBe(first);
          else expect(o.previous).toBeUndefined();
          // Make the baggage full to check that surplus is recorded and sold.
          if (day === 3 || day === 11) c.baggage!.supplies = 120;
          for (let i = 0; !o.complete && i < 10; i++) {
            if (o.step?.prompt) {
              o.time = o.step.seconds;
              expect(o.respond(first)).toBe(true);
              expect(o.respond(!first)).toBe(false);
            } else o['finishStep']();
          }
          const crowns = c.stores;
          expect(b.conclude()).toBe(true);
          if (day === 3 || day === 11) {
            const amount = day === 3 ? (first ? 24 : 0) : first ? 0 : 36;
            expect(b.report?.supply?.surplus ?? 0).toBe(amount);
            expect(c.stores).toBe(crowns + b.report!.stores);
          }
          expect(validate(c)).toBe(true);
          if (day < 12) {
            expect(nextDay(c)).toBe(true);
            c = JSON.parse(JSON.stringify(c));
            expect(validate(c)).toBe(true);
          }
        }
      },
    );
});
