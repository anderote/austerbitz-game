import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { practiceField } from './scenarios';
import { foldTitle } from './practice-roll';
import { lakeLevel } from './ice';
import { seaLevel } from './coast';
import { ground } from './world';
import { country, obstruction } from './geography';
import { bridgeKind, brook, decks, road, fork, water, dist2 } from './world';
import { Sculpt } from './mesh';
import { moorings } from './shore-art';

function open(slug: string) {
  const b = new Battle(practiceField('#battle-' + slug)!);
  expect(b.begin()).toBe(true);
  b.step(0.125);
  return b;
}

describe('Poland and East Prussia', () => {
  it('retains both spellings of the exercise and reveals the ridge on the side actually approached', () => {
    expect(foldTitle('Pułtusk')).toBe('pultusk');
    for (const [i, slug] of ['pu-tusk', 'pultusk'].entries()) {
      const b = open(slug),
        o = b.orders!;
      expect(o.number).toBe(58);
      expect(o.revealed).toBe(false);
      o.actionPlan!.taken!(o.marks[i]);
      expect(o.revealed).toBe(true);
      expect(o.actionPlan!.contact).toContain(i ? 'Baggovut' : 'Barclay');
      expect(b.mobs.some((m) => m.troop?.unit.post === o.sites.crest)).toBe(true);
    }
  });
  it('keeps the ambulance teams on the southern road and draws horsemen round the opposite ward', () => {
    const b = open('warsaw-outskirts'),
      o = b.orders!,
      p = o.sites;
    const land = country(b.map);
    expect(land.features.filter((f) => f.finish === 'palace')).toHaveLength(3);
    expect(water(119, -91, b.map)).toBe(true);
    const carts = o.traffic.filter((t) => t.cargo === 'train');
    expect(carts).toHaveLength(2);
    expect(carts.every((t) => t.approaching && t.z >= b.roads.bounds.rear - 2)).toBe(true);
    expect(carts[1].departure).toBeGreaterThan(carts[0].departure);
    o.actionPlan!.taken!(o.marks[0]);
    expect(b.mobs.some((m) => m.troop?.unit.cavalry && m.troop.unit.post === p.east)).toBe(true);
  });
  it('brings the raiders in from the west after the convoy has started on the eastern road', () => {
    const b = open('winter-quarters'),
      o = b.orders!;
    const horse = b['spawns'].filter((a) => a.troop?.unit.cavalry && a.troop.unit.post === o.sites.rear);
    expect(horse.length).toBeGreaterThan(20);
    expect(horse.every((a) => a.time >= 30 && a.x < b.roads.bounds.left + 12)).toBe(true);
    expect(o.parties[0].x).toBeGreaterThan(b.roads.bounds.right - 4);
  });
  it.each(['winter-quarters', 'guttstadt', 'friedland'])(
    'matches the inland waterline to the live path grid and keeps buildings dry at %s',
    (slug) => {
      const b = open(slug),
        map = b.map,
        land = country(map),
        coast = land.coast!;
      const art = new Sculpt();
      moorings(art, coast, land.season === 'winter');
      const geo = art.geometry();
      expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true);
      geo.dispose();
      for (const pond of coast.ponds) {
        expect(pond.rear).toBeGreaterThan(pond.front);
        expect(land.features.some((f) => pond.touches(f.x, f.z, f.w, f.d))).toBe(false);
        for (let z = pond.front; z <= pond.rear; z += 2) {
          const x = (pond.at(z, 0) + pond.at(z, 1)) / 2;
          expect(water(x, z, map)).toBe(true);
          expect(b.roads.solid({ x, z })).toBe(true);
          for (const u of [road(z, map), fork(z, map, -1), fork(z, map, 1)])
            expect(water(u, z, map)).toBe(false);
        }
      }
    },
  );
  it('lays frozen sheets flat beside an open lake without flattening the village', () => {
    const { map } = open('winter-quarters'),
      { coast, lakes } = country(map);
    expect(lakes!.length).toBeGreaterThan(0);
    for (const l of lakes!) {
      expect(ground(l.x, l.z, map)).toBeCloseTo(lakeLevel);
      expect(water(l.x, l.z, map)).toBe(false);
    }
    expect(ground(-102, -25, map)).toBeCloseTo(seaLevel);
    expect(water(-102, -25, map)).toBe(true);
    expect(coast!.nearBank(0, -110)).toBe(false);
  });
  it('deploys the outposts beyond the Passarge then counts survivors on the home bank', () => {
    const b = open('guttstadt'),
      o = b.orders!;
    expect(b.squads.filter((s) => s.men.length).every((s) => s.at.z < brook(s.at.x, b.map))).toBe(true);
    expect(o.escapeTarget).toBe(Math.ceil(b.fit * 0.4));
    expect(o.sites.rear.z - 31).toBeGreaterThan(brook(o.sites.rear.x, b.map));
    expect(o.sites.gate.z).toBeLessThan(brook(o.sites.gate.x, b.map));
    expect(o.sites.line.z).toBeLessThan(-125);
  });
  it.each([0, 1])('commits the Heilsberg reserve only after a work is captured (%i)', (index) => {
    const b = open('heilsberg'),
      o = b.orders!;
    const h = b.mobs.find((m) => m.troop?.unit.cavalry)!.troop!.unit;
    const pos = o.marks[index];
    expect(h.post).not.toEqual(pos);
    o.actionPlan!.taken!(pos);
    expect(h.post).toBe(pos);
    expect(o.script.path[1].special).toBe('square');
  });
  it('forces a detour around the mill pond and opens three pontoons beside the town bridge', () => {
    const b = open('friedland'),
      map = b.map;
    const start = { x: -62, z: -133 },
      end = b.roads.space({ x: 30, z: -133 });
    const path = b.roads.via(start, end)!;
    expect(path.some((p) => p.z < -171 || p.z > -62)).toBe(true);
    expect(decks[map].map((x) => bridgeKind(map, x))).toEqual(['pontoon', 'timber', 'pontoon', 'pontoon']);
    for (const x of decks[map]) {
      const z = brook(x, map);
      expect(b.roads.clear({ x, z: z + 17 }, { x, z: z - 17 })).toBe(true);
      expect(obstruction(x, z, map, 0.6)).toBeUndefined();
      expect(water(x + 6, z, map)).toBe(true);
    }
  });
  it('keeps the delayed companies on their 25 and 55 second schedule and honours a new artillery order', () => {
    const b = open('friedland'),
      o = b.orders!,
      a = o.actionPlan!;
    expect(o.relief!.waves.map((w) => w.due)).toEqual([25, 55]);
    b.time = 19;
    a.update();
    const company = b.squads[8],
      n = b.allies.length;
    const first = a.command!(1)!;
    expect(dist2(company.order, first)).toBe(0);
    expect(b.allies).toHaveLength(n);
    expect(b.wings.some((w) => w.station.z === -111 && w.men.some((m) => dist2(m, m.goal) > 75 ** 2))).toBe(
      true,
    );
    expect(a.command!(0)).toBeUndefined();
    expect(b.move(8, { ...company.order, x: 14, z: -20 })).toBe(true);
    a.update();
    expect(company.order.z).toBe(-20);
    expect(a).toHaveProperty('bound', undefined);
    o.index = 1;
    a.taken!({ ...o.marks[0], index: 0 });
    expect(a.replyAfter).toBeGreaterThan(b.time);
    const firstDelay = a.replyAfter!;
    b.time = 57;
    a.secured!(1);
    expect(a.replyAfter).toBeGreaterThan(firstDelay);
  });
});
