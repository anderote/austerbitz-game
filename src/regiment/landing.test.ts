import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { practiceField } from './scenarios';
import { grandOffset } from './road';
import { country } from './geography';
import { water, dist2, type Point } from './world';
import { studyOf } from './battlefields';
import { continental } from './itinerary';
import { Landing } from './landing';

function fight(name: string) {
  return new Battle(practiceField('#battle-' + name)!);
}

describe('The expedition by sea', () => {
  it.each(['marsaxlokk', 'alexandria'])('carries the selected companies all the way ashore at %s', (name) => {
    const b = fight(name),
      r = b.orders!.relief!,
      l = r.landing!;
    const men = new Set(b.men);
    expect(r.choose(0, 6)).toBe(false); // horse
    expect(r.choose(1, 8)).toBe(false); // battery
    expect(r.choose(0, 1)).toBe(true);
    expect(r.choose(1, 0)).toBe(true);
    expect(b.begin()).toBe(true);
    expect(r.choose(1, 3)).toBe(false);
    expect(r.waves.map((w) => w.due)).toEqual([25, 55]);
    for (const wave of [...r.waves]) {
      const squad = b.squads[wave.id],
        boat = wave.boats!,
        people = wave.men!;
      expect(people.every((p) => men.has(p) && !b.men.includes(p))).toBe(true);
      expect(squad.men).toHaveLength(0);
      expect(boat.cutters.reduce((n, c) => n + c.count, 0)).toBe(people.length);
      b.time = wave.due - 0.02;
      r.update();
      expect(r.waiting(wave.id)).toBe(true);
      const feet = people.map((_, i) => l.passenger(boat, i, b.time));
      expect(feet.every((p) => p.onLand === 1)).toBe(true);
      b.time = wave.due;
      r.update();
      expect(r.waiting(wave.id)).toBe(false);
      expect(squad.men.length).toBe(people.length);
      expect(
        people.every((p, i) => p === squad.men[i] && !b.roads.solid(p) && dist2(p, feet[i]) < 0.0001),
      ).toBe(true);
      expect(country(b.map).coast!.distance(squad.order.x, squad.order.z)).toBeGreaterThan(10);
    }
    expect(b.men.length).toBe(men.size);
    expect(new Set(b.men).size).toBe(men.size);
    expect(b.men.every((m) => men.has(m))).toBe(true);
  });
  it.each(['marsaxlokk', 'alexandria'])(
    'leaves space for a full fourteen boats at both beaches at %s',
    (name) => {
      const b = fight(name),
        l = new Landing(b.orders!.relief!.landing!.shore);
      for (const t of [25, 55]) {
        const w = l.launch(1, t, 264);
        expect(w.cutters).toHaveLength(14);
        for (const c of w.cutters) {
          expect(water(c.x, c.z, b.map)).toBe(true);
          expect(l.course(c, 160)).toBe(c.berth);
          expect(l.course(c, 0)).toBe(0);
          for (const [z, off, size] of l.shore.bay.ships ?? []) {
            const dx = l.shore.width(z) + off - Math.abs(c.x) - c.berth;
            expect(Math.hypot(Math.max(0, dx - 5), z - c.z)).toBeGreaterThan(14 * size);
          }
        }
        const points = Array.from({ length: 264 }, (_, i) => l.position(w, i));
        expect(points.every((p) => !b.roads.solid(p))).toBe(true);
        expect(points.every((p, i) => points.slice(0, i).every((q) => dist2(p, q) > 0.52))).toBe(true);
      }
    },
  );
  it('keeps the landing open until the last boat, even when both rings are held early', () => {
    const b = fight('alexandria'),
      o = b.orders!;
    b.begin();
    function occupy(i: number, m: Point) {
      const s = b.squads[i];
      Object.assign(s.at, { x: m.x, z: m.z });
      for (const p of s.men) {
        p.x = m.x;
        p.z = m.z;
      }
    }
    function take(n: number) {
      for (let i = 0; i < n; i++) occupy(i, o.marks[i]);
      o.update(24);
    }
    take(1);
    take(1);
    take(2);
    expect(o.index).toBe(2);
    expect(o.summary).toContain('last boats');
    b.time = 54.9;
    o.update(0.1);
    expect(o.complete).toBe(false);
    b.time = 55;
    o.update(0.1);
    expect(o.complete).toBe(true);
  });
  it.each([
    ['marsaxlokk', 2],
    ['alexandria', 2],
    ['aboukir', 3],
  ] as const)('covers distinct artillery positions at %s with the published guns', (name, count) => {
    const b = fight(name);
    b.begin();
    const guns = b['spawns'].filter((q) => q.troop?.role === 'crew');
    expect(guns).toHaveLength(b.plan.guns[0]);
    expect(new Set(guns.map((q) => q.troop!.unit.post?.x)).size).toBe(count);
    expect(guns.every((q) => !water(q.x, q.z, b.map))).toBe(true);
    expect(b.pending + b.mobs.length).toBe(b.waveSize);
  });
  it('delays reserves if the signal gun is taken', () => {
    const b = fight('marsaxlokk'),
      o = b.orders!;
    b.begin();
    b.time = 71;
    o.index = 1;
    o.actionPlan!.taken!(o.marks[0]);
    expect(o.actionPlan!.replyAfter).toBe(98);
    expect(o.actionPlan!.contact).toContain('Signal gun silent');
  });
  it('draws ships beyond the same bank used to place lots and route infantry', () => {
    for (const f of continental.fields) {
      if (!studyOf(f)?.bays) continue;
      const map = grandOffset + f.mapId,
        g = country(map),
        coast = g.coast!;
      expect(
        g.features.filter((p) => p.finish !== 'frigate' && coast.distance(p.x, p.z) <= 0),
        f.name,
      ).toHaveLength(0);
      for (const s of coast.shores) {
        for (const [z, d] of [...(s.bay.ships ?? []), ...(s.bay.boats ?? [])])
          expect(water(s.at(z, d), z, map), f.name).toBe(true);
        for (let z = s.from; z <= s.to; z += 3) {
          expect(water(s.at(z, 0.48), z, map), f.name).toBe(true);
          expect(coast.distance(s.at(z, -1), z)).toBeCloseTo(1);
        }
      }
    }
  });
});
