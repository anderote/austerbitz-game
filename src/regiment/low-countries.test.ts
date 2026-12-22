import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { practiceField } from './scenarios';
import { country, obstruction } from './geography';
import { bridgeKind, onLake } from './world';
import { continental } from './itinerary';
import { newExpedition } from './regiment';
import { deployLine } from './deployment';

function drill(name: string, posting = 0) {
  const b = new Battle(practiceField('#battle-' + name)!);
  expect(b.orders!.pick(posting)).toBe(true);
  expect(b.begin()).toBe(true);
  return b;
}
describe('Winter in the Netherlands', () => {
  it('gives both sea gates room to open and keeps the crews aboard', () => {
    const b = drill('den-helder');
    const land = country(b.map);
    const hulls = land.features.filter((f) => f.finish === 'frigate');
    expect(hulls).toHaveLength(5);
    for (const f of hulls) {
      expect(onLake(f.x, f.z, b.map)).toBe(true);
      expect(obstruction(f.x, f.z, b.map)).toBe(f);
      expect(b.roads.solid(f)).toBe(true);
    }
    expect(land.features.filter((f) => f.finish === 'sluice')).toHaveLength(2);
    expect(land.features.some((f) => f.finish === 'derrick')).toBe(true);
    expect(b.roads.clear(b.orders!.sites.line, b.orders!.sites.rear)).toBe(true);
    expect(b['spawns'].every((q) => q.x < -86 && !onLake(q.x, q.z, b.map))).toBe(true);
    expect(b.support).toBe('detached');
    expect(b.orders!.approaches.front).toBe(false);
    const road = b.orders!.approaches.sides[0];
    expect(road.side).toBe(-1);
    b['sendWave']();
    expect(b['spawns']).toHaveLength(b.plan.waveCounts[1]);
    for (const q of b['spawns']) {
      expect(Math.abs(q.x - road.x)).toBeLessThan(18);
      expect(Math.abs(q.z - road.z)).toBeLessThan(18);
    }
  });
  it.each(['den-helder', 'waal'])('returns the papers or recovers them from a lost company at %s', (name) => {
    const b = drill(name, 1),
      o = b.orders!;
    const moveIntoMark = (k: number) => {
      const s = b.squads[k],
        m = o.marks[0];
      s.at = { x: m.x, z: m.z };
      Object.assign(s.order, s.at);
      for (const p of s.men) Object.assign(p, { ...s.at, moving: false });
    };
    moveIntoMark(0);
    o.update(8);
    expect(o.index).toBe(1);
    moveIntoMark(0);
    o.update(9);
    expect(o.index).toBe(2);
    expect(o.rearGuard?.party).toBe(b.squads[0]);
    const exit = o.marks[0].name;
    moveIntoMark(1);
    o.update(10);
    expect(o.complete).toBe(false);
    b.squads[0].fleeing = true;
    o.update(0.13);
    expect(o.rearGuard!.recovering).toBe(true);
    expect(o.marks[0].name).toBe(name === 'waal' ? 'Survey book' : 'Port register');
    moveIntoMark(1);
    o.update(3.1);
    expect(o.rearGuard!.party).toBe(b.squads[1]);
    expect(o.marks[0].name).toBe(exit);
    moveIntoMark(1);
    o.update(7);
    expect(o.complete).toBe(true);
    expect(b.conclude()).toBe(true);
  });
  it('separates the two channels with a dry shelf, with the guns on dry land', () => {
    for (const post of [0, 1]) {
      const b = drill('waal', post),
        p = b.orders!.sites.seat;
      expect(onLake(p.x, p.z, b.map)).toBe(false);
      expect(onLake(p.x, -59, b.map)).toBe(true);
      expect(onLake(p.x, -115, b.map)).toBe(true);
      const guns = b['spawns'].filter((a) => a.troop?.role === 'crew');
      expect(guns).toHaveLength(4);
      expect(new Set(guns.map((g) => g.troop!.unit.post?.x))).toEqual(new Set([-25, 42]));
      expect(guns.every((a) => !onLake(a.x, a.z, b.map))).toBe(true);
    }
  });
  it('gives the Nijmegen boat bridges destructible supports', () => {
    const c = newExpedition(1812, 'regular', true, 'europe');
    c.night = continental.fields.findIndex((f) => f.name === 'Nijmegen') + 1;
    deployLine(c);
    const b = new Battle(c);
    for (const x of [2, 44]) {
      expect(bridgeKind(b.map, x)).toBe('pontoon');
      expect(b.engineering.spans.has(x)).toBe(true);
    }
  });
});
