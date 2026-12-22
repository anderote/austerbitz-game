import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { deployLine } from './deployment';
import { newMarch, oldForts } from './regiment';
import { continental } from './itinerary';
import { arena, dist2, fieldIndex, pace, type Point } from './world';
import { obstruction } from './geography';
import { alternateDuty, orderBook } from './orders-book';
import { carriageRoute } from './carriageways';

function start(name: string, alternate = false) {
  const c = newMarch(177, 'regular', true, 'europe');
  c.night = continental.fields.findIndex((f) => f.name === name) + 1;
  if (alternate) c.route!.alternate = c.night;
  c.works = oldForts(fieldIndex(c));
  expect(deployLine(c)).toBe(true);
  const b = new Battle(c);
  b.begin();
  const o = b.orders!;
  const tick = (count: number) => {
    for (let i = 0; i < count; i++) {
      b.time += 0.1;
      o.update(0.1);
    }
  };
  return { b, o, tick };
}

function edge(map: number, p: Point) {
  const r = arena(map);
  return Math.min(p.x - r.left, r.right - p.x, p.z - r.front, r.rear - p.z);
}

describe('Road transport', () => {
  it('brings the train in before the escort order and queues each team separately', () => {
    const { o, tick, b } = start('Mondovì');
    expect(o.step?.action).toBe('stand');
    const wagons = o.traffic;
    expect(wagons).toHaveLength(3);
    expect(wagons.filter((p) => p.present)).toHaveLength(1);
    for (const p of wagons) expect(edge(b.map, p)).toBeCloseTo(0);
    tick(38);
    expect(wagons.filter((p) => p.present)).toHaveLength(2);
    expect(dist2(wagons[0], wagons[1])).toBeGreaterThan(6.3 ** 2);
    for (let i = 0; i < 820; i++) {
      const prev = wagons.map(({ x, z }) => ({ x, z }));
      tick(1);
      for (const [j, p] of wagons.entries()) {
        expect(dist2(prev[j], p)).toBeLessThanOrEqual(0.367 ** 2);
        if (p.present) expect(obstruction(p.x, p.z, b.map)).toBeUndefined();
      }
    }
    expect(wagons.every((p) => p.present && !p.approaching && !p.released)).toBe(true);
    expect(Math.min(...wagons.slice(1).map((p) => dist2(wagons[0], p)))).toBeGreaterThan(9);
  });
  it('keeps the very same lead wagon on capture and lets the followers escape', () => {
    const { b, o, tick } = start('Jemappes', true);
    const [lead, second, third] = o.parties;
    expect(edge(b.map, lead)).toBeCloseTo(0);
    tick(110);
    expect(third.present).toBe(true);
    const s = b.squads[0];
    for (const q of [s.at, ...s.men]) {
      q.x = lead.x;
      q.z = lead.z;
    }
    const before = { x: lead.x, z: lead.z };
    for (let i = 0; i < 90 && o.index === 0; i++) tick(1);
    expect(o.step?.action).toBe('escort');
    expect(o.parties).toHaveLength(1);
    expect(o.parties[0]).toBe(lead);
    expect(dist2(before, lead)).toBeLessThan(0.5);
    expect(o.traffic).toEqual([lead, second, third]);
    const distance = second.distance;
    tick(50);
    expect(second.distance).toBeGreaterThan(distance + 6);
    expect(lead.distance).toBeGreaterThan(25);
  });
  it('keeps every interception between road gates with no impassable shortcuts', () => {
    const c = newMarch(24, 'regular', true, 'europe');
    let count = 0;
    for (const [i, f] of continental.fields.entries()) {
      c.night = i + 1;
      for (const alternate of [false, true]) {
        if ((alternate ? alternateDuty(c) : orderBook(c))?.path[0].action !== 'intercept') continue;
        const { b, o } = start(f.name, alternate);
        const lead = o.parties[0],
          destination = lead.stops[0];
        expect(edge(b.map, lead)).toBeCloseTo(0);
        expect(edge(b.map, destination)).toBeCloseTo(0);
        expect(lead.x * destination.x).toBeLessThan(0);
        let prev: Point = lead;
        let samples = 0,
          on = 0;
        const route = carriageRoute(b.roads, lead, destination);
        expect(route?.length).toBeGreaterThan(20);
        for (const p of [...route!, destination]) {
          const steps = Math.ceil(Math.sqrt(dist2(p, prev)));
          for (let j = 0; j < steps; j++) {
            const x = prev.x + ((p.x - prev.x) * j) / steps,
              z = prev.z + ((p.z - prev.z) * j) / steps;
            if (pace(x, z, b.map) > 1) on++;
            expect(obstruction(x, z, b.map), f.name).toBeUndefined();
            samples++;
          }
          prev = p;
        }
        expect(on / samples, f.name).toBeGreaterThan(0.98);
        count++;
      }
    }
    expect(count).toBeGreaterThanOrEqual(14);
  });
  it('approaches Landshut from the near bank and withdraws at Nijmegen from the far bank', () => {
    const out = start('Landshut').o.sites,
      home = start('Nijmegen').o.sites;
    expect(out.line.z).toBeGreaterThan(out.span.z);
    expect(out.span.z).toBeGreaterThan(out.far.z);
    expect(home.far.z).toBeLessThan(home.bridge.z);
    expect(home.bridge.z).toBeLessThan(home.road.z);
  });
  it('feeds the Berezina crossing from two separate entrances on the far edge', () => {
    const { o, b } = start('Berezina');
    expect(o.traffic.length).toBe(88);
    expect(o.traffic.every((p) => p.start.z === arena(b.map).front)).toBe(true);
    expect(new Set(o.traffic.map((p) => p.start.x)).size).toBe(2);
    expect(o.traffic.filter((p) => p.present)).toHaveLength(2);
  });
});
