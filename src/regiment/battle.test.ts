import { describe, it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import { assign, orders } from './formation';
import {
  available,
  build,
  commission,
  expedition,
  learn,
  newCampaign,
  nextDay,
  recruit,
  strength,
  validate,
} from './regiment';
import { bounds, mapIndex, order, slot, initialOrders } from './world';
import { HOLD_SECONDS, request } from './objectives';

function fight(b: Battle, delta = 1 / 6) {
  expect(b.begin()).toBe(true);
  while (b.state === 'fight' && b.time < 240) {
    b.step(delta);
    b.effects.length = 0;
  }
  expect(b.state).toBe('over');
  return b.report!;
}

describe('Formation orders', () => {
  it('assigns displaced men to the nearest free slots when turning a frontage', () => {
    const form = order({ x: 0, z: 0 }, initialOrders[0], { x: 10, z: 2 });
    const points = Array.from({ length: 20 }, (_, i) => slot(form, i, 20)).reverse();
    expect(assign(points, form)).toEqual(points);
    expect(new Set(assign(points, form).map((p) => p.x + ',' + p.z)).size).toBe(20);
    expect(assign([], form)).toEqual([]);
  });
  it('spreads a reversed drag across a group, preserves the left and right companies and clamps orders to the field', () => {
    const group = new Battle(newCampaign(1)).squads.slice(0, 3);
    const moves = orders(group, { x: 18, z: -4 }, { x: -18, z: -4 });
    expect(moves.map((m) => m.id)).toEqual([2, 1, 0]);
    const corner = slot(moves[0].to, 0, group[2].men.length);
    expect(corner.x).toBeCloseTo(18);
    expect(corner.z).toBeCloseTo(-4);
    expect(moves[1].to.x).toBeCloseTo(0);
    expect(moves[2].to.x).toBeCloseTo(-moves[0].to.x);
    const moved = orders(group, { x: 500, z: 500 });
    expect(moved[2].to.x - moved[0].to.x).toBeCloseTo(group[2].order.x - group[0].order.x);
    for (const { to } of moved) {
      expect(to.x).toBeLessThan(bounds.right);
      expect(to.z).toBeLessThan(17);
    }
  });
  it('keeps deployment separate from night manoeuvres, queues orders and enforces cooldowns', () => {
    const c = newCampaign(5);
    const b = new Battle(c);
    const s = b.squads[1];
    const start = order({ x: 0, z: 4 }, s.order);
    b.move(1, start);
    expect(c.companies[1].order).toEqual(start);
    expect(b.soundRally()).toBe(false);
    expect(b.focus(1)).toBe(false);
    expect(b.begin()).toBe(true);
    expect(b.begin()).toBe(false);
    b.move(1, { ...start, x: 4 });
    b.move(1, { ...start, x: 7 }, true);
    expect(s.queue).toHaveLength(1);
    expect(b.focus(1)).toBe(true);
    expect(b.focus(1)).toBe(false);
    s.routing = 2;
    s.morale = 20;
    expect(b.move(1, start)).toBe(false);
    expect(b.soundRally()).toBe(true);
    expect(s.routing).toBe(0);
    expect(s.morale).toBeGreaterThan(20);
    expect(b.soundRally()).toBe(false);
    b.step(3);
    expect(s.queue).toHaveLength(0);
    // A rally cancels the old march, including its queued destination.
    expect(s.order.x).not.toBe(7);
    expect(s.order.x).not.toBe(4);
    expect(c.companies[1].order).toEqual(start);
    expect(s.focus).toBeCloseTo(20);
  });
});
describe('The night watch', () => {
  it('replays the same night at different frame rates and awards XP only to soldiers who served', () => {
    const c = newCampaign(132);
    const absent = c.roster[1];
    absent.returnDay = 3;
    const copy = structuredClone(c);
    const b = new Battle(c);
    const result = fight(b, STEP);
    const other = fight(new Battle(copy), STEP * 5);
    expect(result).toEqual(other);
    expect(result.won).toBe(true);
    expect(b.plan.total).toBe(368);
    // A final isolated straggler can disperse without a kill or a convoy breach.
    expect(result.routed).toBe(b.routed);
    expect(result.risen).toBe(b.risen);
    // Local risers may survive a victory without blocking the last wave.
    expect(b.risen).toBeGreaterThan(0);
    const survivors = b.mobs.filter(m => m.health > 0);
    expect(survivors.every(m => m.fromPile)).toBe(true);
    expect(result.kills + b.escaped + b.routed + b.repeatLosses + survivors.length)
      .toBe(b.plan.total + b.risen);
    expect(c).toEqual(copy);
    expect(absent.xp).toBe(0);
    expect(absent.served).toBe(0);
    expect(c.roster.reduce((sum, m) => sum + m.kills, 0)).toBe(result.kills);
    for (const m of c.roster.filter((m) => m !== absent)) {
      expect(m.served).toBe(1);
      expect(m.xp).toBe(2 * m.kills + (m.fallen ? 0 : 4));
    }
    const returns = result.companies!;
    expect(returns.reduce((n, t) => n + t.fielded, 0)).toBe(239);
    expect(returns.reduce((n, t) => n + t.xp, 0)).toBe(c.roster.reduce((n, m) => n + m.xp, 0));
    expect(returns.reduce((n, t) => n + t.fallen, 0)).toBe(result.lost.length);
    expect(returns.reduce((n, t) => n + t.hurt, 0)).toBe(result.hurt.length);
    b.step(55);
    expect(c.history.length).toBe(1);
    expect(validate(c)).toBe(true);
    expect(nextDay(c)).toBe(true);
    const regular = available(c).find((m) => m.xp >= 10 && m.role === 'private')!;
    expect(commission(c, regular, 'sergeant')).toBe(true);
    expect(validate(c)).toBe(true);
  });
  it('secures the courier with a detachment, records its honour, and pays once at dawn', () => {
    const c = newCampaign(123);
    const b = new Battle(c);
    const dest = order(request(1), b.squads[0].order);
    b.move(0, dest);
    expect(b.begin()).toBe(true);
    b.step(HOLD_SECONDS - STEP);
    expect(b.objective).toBe('open');
    b.step(STEP);
    expect(b.objective).toBe('held');
    expect(b.heldBy).toBe(0);
    expect(c.stores).toBe(82 + b.bounty);
    b.move(0, initialOrders[0]);
    b.step(190);
    expect(b.report?.won).toBe(true);
    expect(b.report?.stores).toBe(58 + Math.round(b.kills * 0.072) + 18);
    expect(b.report?.detachment).toBe(0);
    expect(c.companies[0].honours).toContain('The stranded courier • Night 1');
    expect(c.stores).toBe(82 + b.bounty + b.report!.stores);
  });
  it('requires a continuous hold by five men from the same company', () => {
    const b = new Battle(newCampaign(2));
    b.move(0, order(request(1), initialOrders[0]));
    b.begin();
    b.step(2);
    expect(b.held).toBeCloseTo(2);
    b.move(0, initialOrders[0]);
    b.step(3);
    expect(b.held).toBe(0);
    expect(b.objective).toBe('open');
  });
  it('closes an unclaimed objective before wave three and records losses through the next dawn', () => {
    const c = newCampaign(1);
    const b = new Battle(c);
    fight(b);
    expect(b.objective).toBe('closed');
    expect(nextDay(c)).toBe(true);
    const second = new Battle(c);
    second.begin();
    let warning = false;
    while (second.state === 'fight' && second.time < 200) {
      second.step(0.25);
      warning ||= !!second.breachSite;
    }
    // The stronger mounds can push the end of the 30 s loot window past
    // 200 s. The fighting itself must still be won within the original limit.
    if (second.victorySeconds) second.step(second.victorySeconds);
    expect(second.report?.won).toBe(true);
    expect(warning).toBe(true);
    expect(second.lost.length).toBeGreaterThan(0);
    expect(second.hurt.length).toBeGreaterThan(0);
    expect(validate(c)).toBe(true);
    expect(nextDay(c)).toBe(true);
    const returning = new Set(available(c).map((m) => m.id));
    for (const id of [...second.lost, ...second.hurt]) expect(returning.has(id)).toBe(false);
    for (const id of second.hurt) {
      const m = c.roster.find((o) => o.id === id)!;
      expect(m.wounds).toBeGreaterThan(0);
      expect(m.returnDay).toBeGreaterThan(3);
    }
    for (const id of second.lost) expect(c.roster.find((o) => o.id === id)?.fallen).toBe(2);
  });
  it('ends when overrun, never pays a victory reward, and can restart from a clean dusk snapshot', () => {
    const c = newCampaign(7, 'guard');
    c.roster = c.roster.slice(0, 5);
    const dusk = structuredClone(c);
    const result = fight(new Battle(c));
    expect(result.won).toBe(false);
    expect(result.glory + result.stores).toBe(0);
    expect(c.status).toBe('defeat');
    expect(nextDay(c)).toBe(false);
    expect(validate(c)).toBe(true);
    expect(validate(dusk)).toBe(true);
    expect(fight(new Battle(dusk))).toEqual(result);
  });
  it('survives a seven-night march with active command, faces the Marshal and starts endless mode', () => {
    const c = newCampaign(2);
    let marshal = false,
      nights = 0;
    for (let n = 1; n <= 7; n++) {
      const before = structuredClone(c);
      expect(validate(before)).toBe(true);
      expect(mapIndex(n)).toBe([0, 0, 1, 1, 2, 2, 2][n - 1]);
      expedition(c, n <= 2 ? 1 : 0);
      for (const t of ['drill', 'watch', 'hospital', 'train', 'fellowship'] as const) learn(c, t);
      for (const x of [-18, -9, 0, 9, 18])
        if (c.stores > 28) build(c, { x, z: -4 }, n % 2 ? 'barricade' : 'wire');
      while (c.stores >= 3) {
        const sizes = c.companies.map((_, i) => strength(c, i));
        if (!recruit(c, sizes.indexOf(Math.min(...sizes)), 3)) break;
      }
      const b = new Battle(c);
      expect(b.begin()).toBe(true);
      while (b.state === 'fight' && b.time < 300) {
        if (b.victorySeconds) {
          expect(b.conclude()).toBe(true);
          break;
        }
        if (b.mobs.some((m) => m.kind === 'marshal')) marshal = true;
        if (b.mobs.some((m) => m.z > -8) && !b.rally) b.soundRally();
        for (const s of b.squads)
          if (!s.focus && b.mobs.some((m) => Math.abs(m.x - s.at.x) < 8 && m.z > -12)) b.focus(s.id);
        for (const s of b.squads)
          if (s.merit) b.trainCompany(s.id, 'rank') || b.trainCompany(s.id, 'accuracy');
        b.step(4 * STEP);
        b.effects.length = 0;
      }
      expect(b.report?.won).toBe(true);
      expect(b.remaining).toBe(0);
      expect(validate(c)).toBe(true);
      expect(c.status).toBe(n === 7 ? 'victory' : 'dawn');
      expect(nextDay(c)).toBe(true);
      nights++;
    }
    expect(marshal).toBe(true);
    expect(nights).toBe(7);
    expect(c.history).toHaveLength(7);
    expect(c.night).toBe(8);
    expect(c.roster.some((m) => m.fallen)).toBe(true);
    expect(new Battle(c).plan.total).toBeGreaterThan(1187);
    expect(validate(c)).toBe(true);
  }, 60000);
});
