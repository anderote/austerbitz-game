import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { newMarch, oldForts } from './regiment';
import { fieldIndex, dist2, brook } from './world';
import { deployLine } from './deployment';
import { landmarks, obstruction } from './geography';
import { Sculpt } from './mesh';
import { drawRepairs } from './field-repairs-art';
import { WaterChain } from './water-chain';
import { berezina } from './scenarios';

function fight(day: number) {
  const c = newMarch(6);
  c.night = day;
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  b['spawns'].length = 0;
  b.countdown = 300;
  return b;
}
describe('Physical changes in the field', () => {
  it('opens the gate with actual 12-pounder shots and restores line of sight', () => {
    const b = fight(1),
      gate = b.engineering.gate!,
      s = b.squads[8];
    const before = { x: 0, z: -81 },
      after = { x: 0, z: -94 };
    expect(b.roads.solid(gate)).toBe(true);
    expect(b.cover.clear(before, after)).toBe(false);
    const line = { x: 0, z: -52, angle: 0, files: 3 };
    Object.assign(s.order, line);
    s.at = line;
    for (const [i, p] of s.men.entries()) {
      p.x = (i - 1) * 3;
      p.z = line.z;
      p.goal = { x: p.x, z: p.z };
      p.path = [];
    }
    expect(b.attackGround(8, gate)).toBe(true);
    b.step(6);
    expect(gate.remaining).toBeGreaterThan(0);
    expect(gate.remaining).toBeLessThan(1);
    b.step(29);
    expect(gate.remaining).toBe(0);
    expect(b.roads.clear(before, after)).toBe(true);
    expect(b.cover.clear(before, after)).toBe(true);
    const o = b.orders!;
    o['finishStep']();
    o.update(0.1);
    expect(o.step?.name).toBe('Hold Cathedral Hill');
    expect(fight(1).engineering.gate?.remaining).toBe(1);
  });
  it('puts a damaged house in ruins and opens the ground for both armies', () => {
    const b = fight(2),
      house = landmarks(b.map).find((f) => f.kind === 'house')!;
    expect(b.roads.solid(house)).toBe(true);
    b.engineering.bombard(house, 3, 9);
    expect(b.engineering.hits.has(house)).toBe(true);
    expect(b.ruins.has(house)).toBe(false);
    expect(b.engineering.felled(house)).toBe(true);
    for (let i = 0; i < 16; i++) b.engineering.bombard(house, 3, 9);
    expect(b.ruins.has(house)).toBe(true);
    expect(b.roads.solid(house)).toBe(false);
    expect(obstruction(house.x, house.z, b.map, 0.1, b.ruins)).toBeUndefined();
    expect(b.effects.filter((e) => e.kind === 'break' && e.x === house.x)).toHaveLength(1);
  });
  it('builds the two trestles at different rates and makes the tools count', () => {
    const b = new Battle(berezina()),
      e = b.engineering;
    b.begin();
    const foot = e.trestle(0)!,
      train = e.trestle(1)!;
    expect(e.closed).toBe(2);
    expect(b.roads.solid(foot)).toBe(true);
    expect(e.crossing(foot.x)).toBe(-1);
    expect(b.pyres.frozenPosts.every((p) => dist2(p, foot) > 100 && dist2(p, train) > 100)).toBe(true);
    const geometry = () => {
      const a = new Sculpt();
      drawRepairs(a, b);
      return a.vertexCount;
    };
    const first = geometry();
    e.work(0, 9, true);
    e.work(1, 9, true);
    expect(b.roads.solid(foot)).toBe(false);
    expect(b.roads.solid(train)).toBe(true);
    expect(geometry()).not.toBe(first);
    e.work(1, 5, true);
    expect(e.closed).toBe(0);
    expect(geometry()).toBe(0);
    const slower = new Battle(berezina());
    slower.engineering.work(0, 9, false);
    slower.engineering.work(1, 14, false);
    expect(slower.engineering.closed).toBe(2);
  });
  it('uses the right bridge once and only once, including saves with the old east redoubt', () => {
    for (const b of [fight(12), new Battle(berezina())]) {
      if (b.state === 'deploy') b.begin();
      for (const lane of [0, 1]) b.engineering.work(lane, 30, true);
      for (let k = 0; k < 6; k++) {
        const lake = b.ice!.sheets[k % 2];
        b.crackAt({ x: lake.x + Math.floor(k / 2) * 3.4 - 3.4, z: lake.z + 1.6 * (k % 2) - 0.7 }, 3.1);
      }
      const q = b.orders!.crossing!;
      q.lit = true;
      q.clock = 68;
      for (const p of q.parties.filter((p) => !p.delay)) {
        const deck = b.engineering.trestle(p.lane)!;
        p.released = true;
        expect(q.status).not.toContain('68/68');
        let count = 0;
        for (let tick = 0; !p.done && tick < 600; tick++) {
          const before = p.z;
          p.advance(b.roads, 0.25);
          if (Math.abs(p.z - deck.z) < 1) expect(Math.abs(p.x - deck.x)).toBeLessThan(deck.width / 2);
          if (before < deck.z && p.z >= deck.z) count++;
        }
        expect(count).toBe(1);
        expect(p.done).toBe(true);
        expect(p.distance).toBeLessThan(402);
      }
    }
  });
  it('feeds the two roads at intervals while the trestles are under construction', () => {
    const b = new Battle(berezina());
    b.begin();
    const q = b.orders!.crossing!;
    q.lit = true;
    for (let i = 0; i < 72; i++) {
      b.time += 0.125;
      q.update(b.orders!, 0.125);
    }
    for (const lane of [0, 1]) {
      const column = q.parties.filter((p) => p.lane === lane && p.present);
      expect(column.length).toBeGreaterThanOrEqual(3);
      expect(column[0].z).toBeGreaterThan(b.roads.bounds.front + 25);
      for (let i = 1; i < column.length; i++) {
        expect(Math.sqrt(dist2(column[i], column[i - 1]))).toBeGreaterThan(lane ? 6 : 10);
      }
    }
    expect(b.engineering.closed).toBeGreaterThan(0);
  });
  it('leaves a diversion around a shattered span and reopens it with covering troops', () => {
    const b = fight(7),
      e = b.engineering;
    const x = 3,
      road = { x, z: brook(x, b.map) };
    expect(b.roads.solid(road)).toBe(true);
    const s = b.squads[0];
    s.at = { x, z: road.z + 10 };
    for (let j = 0; j < 34; j++) {
      b.time += 0.4;
      e.update(0.4);
    }
    expect(b.roads.solid(road)).toBe(false);
    for (let i = 0; i < 6; i++) e.bombard(road, 2, 15);
    expect(b.roads.solid(road)).toBe(true);
    expect(e.crossing(road.x)).toBe(-47);
    expect(b.roads.via(s.at, { x: 3, z: road.z - 7 })?.some((v) => v.x < -40 || v.x > 60)).toBe(true);
    for (let j = 0; j < 48; j++) {
      b.time += 0.4;
      e.update(0.4);
    }
    expect(b.roads.solid(road)).toBe(false);
  });
  it('uses the selected depot, quenches nearby roofs and leaves the other block burning', () => {
    for (const side of [0, 1]) {
      const b = fight(6),
        o = b.orders!;
      if (side) {
        // Choose a new posting before the bell.
        const c = b.c;
        c.route!.posting = 1;
        const second = new Battle(c);
        expect(second.begin()).toBe(true);
        expect(second.orders!.post).not.toBe(o.post);
        expect(second.orders!.chain).toBeInstanceOf(WaterChain);
        const site = second.orders!.sites.seat;
        expect([...second.pyres.buildings.burning.keys()].some((p) => dist2(p, site) < 18 ** 2)).toBe(true);
      }
      const fire = b.pyres.buildings;
      const inReach = o.sites.seat;
      const original = fire.burning.size;
      expect(original).toBeGreaterThanOrEqual(3);
      o['finishStep']();
      b.time = 14;
      o.chain!.update();
      expect(fire.burning.size).toBeGreaterThan(original);
      o.chain!.pour(0.25);
      o.chain!.pour(0.25);
      expect(o.chain!.standing).toBe(1);
      o.chain!.pour(1);
      expect(o.chain!.alight).toBe(0);
      expect(fire.burning.size).toBeGreaterThan(0);
      expect([...fire.cooled].every((t) => dist2(t, inReach) < 42 ** 2)).toBe(true);
      b.time = 100;
      fire.update(b, 0.1);
      expect([...fire.cooled].every((t) => !b.ruins.has(t))).toBe(true);
      expect(b.ruins.size).toBeGreaterThan(0);
    }
  });
});
