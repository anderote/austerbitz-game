import { describe, expect, it } from 'vitest';
import { Battle, STEP } from './battle';
import { Navigation, Reservations } from './navigation';
import { garrison, local, parapet, pointAt } from './engineering';
import { grandOffset } from './road';
import { obstruction } from './geography';
import { build, newCampaign, recruit, oldForts } from './regiment';
import { dist2, initialOrders, slot, arena, water, randomStream } from './world';

describe('Group orders', () => {
  it('reserves exactly the same spaces as an exhaustive scan across cell boundaries', () => {
    const nav = new Navigation([]),
      grid = new Reservations(),
      points = [];
    const rng = randomStream(413);
    for (let i = 0; i < 400; i++) {
      const p = { x: -14 + rng() * 30, z: -14 + rng() * 19 };
      const a = nav.space(p, points),
        b = nav.space(p, grid);
      expect(b).toEqual(a);
      grid.push(b);
      points.push(a);
    }
    const taken = new Reservations();
    taken.push({ x: -2.02, z: 1.88 });
    for (const q of [
      { x: -1.52, z: 2.38 },
      { x: -2.52, z: 1.28 },
      { x: -2.02, z: 1.88 + Math.sqrt(0.52) },
    ])
      expect(taken.free(q)).toBe(dist2(q, { x: -2.02, z: 1.88 }) > 0.52);
  });
  it('keeps a delayed company in place even if an earlier one was sent to its destination', () => {
    const b = new Battle(newCampaign(8));
    b.begin();
    const [a, s] = b.squads;
    const target = { ...s.order, z: s.order.z + 3 };
    expect(b.move(s.id, target)).toBe(true);
    const previous = s.men.map((p) => p.goal);
    expect(
      b.moveGroup(
        [
          { id: a.id, to: target },
          { id: s.id, to: a.order },
        ],
        true,
      ),
    ).toBe(2);
    expect(s.queue).toHaveLength(1);
    expect(s.men.map((p) => p.goal)).toEqual(previous);
    for (const p of a.men) expect(previous.every((q) => dist2(p.goal, q) > 0.52)).toBe(true);
  });
  it('replans a swap if a later company cannot get out, without losing its queue', () => {
    const b = new Battle(newCampaign(8));
    b.begin();
    const [a, s] = b.squads;
    const previous = s.men.map((p) => p.goal),
      swap = [
        { id: a.id, to: s.order },
        { id: s.id, to: a.order },
      ];
    s.queue.push({ ...a.order });
    const path = b['nav'].formationRoute.bind(b['nav']);
    b['nav'].formationRoute = (p, goal, paths) => (p === s.men[5] ? undefined : path(p, goal, paths));
    expect(b.moveGroup(swap)).toBe(1);
    expect(s.queue).toHaveLength(1);
    expect(s.men.map((p) => p.goal)).toEqual(previous);
    for (const p of a.men) expect(previous.every((q) => dist2(p.goal, q) > 0.52)).toBe(true);
    b['nav'].formationRoute = path;
    expect(b.moveGroup(swap)).toBe(2);
    expect(s.queue).toHaveLength(0);
    expect(a.order).toEqual(swap[0].to);
    expect(s.order).toEqual(swap[1].to);
  });
});

describe('Routes through the works', () => {
  it('keeps evacuation routes clear around village blocks, fort corners and river banks', () => {
    const rng = randomStream(814);
    let detours = 0;
    for (const day of [1, 10, 15, 22, 37, 38, 42, 78, 105, 132]) {
      const map = grandOffset + day - 1,
        bounds = arena(map),
        nav = new Navigation(oldForts(map), map);
      for (let i = 0; i < 80; i++) {
        const pt = nav.space({
          x: (rng() - 0.5) * Math.min(bounds.right * 2 - 10, 215),
          z: -91 + rng() * 123,
        });
        for (const north of [false, true]) {
          const path = nav.flee(pt, north)!;
          expect(path?.length).toBeGreaterThan(0);
          if (path.length > 1) detours++;
          expect(north ? path.at(-1)!.z < bounds.front : path.at(-1)!.z > bounds.rear).toBe(true);
          let a = pt;
          for (const b of path) {
            if (!nav.clear(a, b)) throw new Error('Evacuation crosses a blocked tile on field ' + day);
            const count = Math.ceil(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) * 2);
            for (let j = 1; j < count; j++) {
              const x = a.x + ((b.x - a.x) * j) / count,
                z = a.z + ((b.z - a.z) * j) / count;
              if (water(x, z, map) || obstruction(x, z, map, 0.01))
                throw new Error('Evacuation cuts across a river or landmark on field ' + day);
            }
            a = b;
          }
        }
      }
    }
    expect(detours).toBeGreaterThan(100);
  });

  it.each([0, 0.18, -0.61, Math.PI / 2, 2.33])('uses the open gate with a fort rotated by %f', (angle) => {
    const fort = { ...newCampaign(1).works[0], angle, x: 0, z: -10 };
    const nav = new Navigation([fort]);
    const start = pointAt(fort, -8, -9);
    for (let i = 0; i < 32; i++) {
      const goal = slot(garrison(fort), i, 32);
      const via = nav.via(start, goal);
      expect(via?.length).toBeGreaterThan(0);
      const path = [start, ...via!, goal];
      let gate = false,
        wall = false;
      for (let k = 1; k < path.length; k++) {
        const a = path[k - 1],
          b = path[k];
        const n = Math.ceil(Math.sqrt(dist2(a, b)) * 10);
        for (let j = 0; j < n; j++) {
          const point = { x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n };
          if (parapet(fort, point)) wall = true;
          const q = local(fort, point);
          if (Math.abs(q.x) < 2.96 && Math.abs(q.z - 3.8) < 0.17) gate = true;
        }
      }
      expect(wall).toBe(false);
      expect(gate).toBe(true);
    }
  });
  it('reserves distinct places for overlapping companies, including after a camp reload', () => {
    const c = newCampaign(73);
    const b = new Battle(c);
    const other = b.squads[2];
    expect(b.move(1, other.order)).toBe(true);
    const places = (battle: Battle) => battle.squads.flatMap((s) => s.men.map((p) => p.goal));
    const layout = places(b);
    expect(layout).toEqual(places(new Battle(structuredClone(c))));
    const minSpace = (points: typeof layout) =>
      Math.min(...points.flatMap((pt, i) => points.slice(i + 1).map((q) => dist2(pt, q))));
    expect(minSpace(layout)).toBeGreaterThan(0.52);
    b.begin();
    expect(b.move(3, other.order)).toBe(true);
    expect(minSpace(places(b))).toBeGreaterThan(0.52);
  });
  it('restores a direct route after a breach and refuses a completely enclosed order', () => {
    const c = newCampaign(231);
    expect(build(c, { x: 0, z: -6, angle: 0.26 }, 'rampart')).toBe(true);
    const start = { x: 1, z: 4 },
      goal = { x: -1, z: -16 };
    const n = new Navigation(c.works);
    expect(n.via(start, goal)?.length).toBeGreaterThan(0);
    c.works.at(-1)!.life = 0;
    expect(new Navigation(c.works).via(start, goal)).toEqual([]);
    const gate = c.works[0];
    const sealed = new Navigation([gate, { ...gate, ...pointAt(gate, 0, 4.4), kind: 'barricade' }]);
    expect(sealed.via(start, gate)).toBeUndefined();
  });
  it('marches 32 men through a courtyard, reforms and honours the queued return', () => {
    const c = newCampaign(109);
    for (let i = 0; i < 4; i++) recruit(c, 3, 3);
    const b = new Battle(c);
    b.plan.waveCounts[0] = 0;
    const start = { ...initialOrders[3], x: 12, z: -20, files: 8 };
    const fort = c.works[0];
    b.move(3, start);
    b.begin();
    b.countdown = 100;
    const s = b.squads[3];
    expect(s.men).toHaveLength(52);
    expect(b.move(3, garrison(fort))).toBe(true);
    expect(s.men.every((p) => p.path.length)).toBe(true);
    expect(b.move(3, initialOrders[3], true)).toBe(true);
    let sawGate = false,
      collides = false,
      sheltered = false;
    for (let i = 0; i < 30 / STEP; i++) {
      b.step(STEP);
      for (const man of s.men) {
        const q = local(fort, man);
        if (q.z > 3.5 && q.z < 3.8 && Math.abs(q.x) < 3) sawGate = true;
        if (parapet(fort, man)) collides = true;
      }
      sheltered ||= !!s.sheltered;
    }
    expect(sawGate).toBe(true);
    expect(collides).toBe(false);
    expect(sheltered).toBe(true);
    expect(s.queue).toHaveLength(0);
    expect(s.order).toEqual(initialOrders[3]);
    expect(s.men.every((p) => dist2(p, p.goal) < 0.02)).toBe(true);
  });
});

describe('Gatehouses', () => {
  it.each([0, 0.47, -0.3])(
    'lifts before the march enters, then shuts after the last man at angle %f',
    (angle) => {
      const c = newCampaign(39);
      const gate = { x: 0, z: -6, angle };
      expect(build(c, gate, 'gate')).toBe(true);
      const work = c.works.at(-1)!;
      for (const side of [-1, 1])
        expect(build(c, { ...pointAt(gate, side * 7.2), angle }, 'barricade')).toBe(true);
      const b = new Battle(c);
      const s = b.squads[1];
      b.plan.waveCounts[0] = 0;
      expect(b.move(s.id, { ...pointAt(gate, 0, 8), angle, files: 5 })).toBe(true);
      b.begin();
      b.countdown = 60;
      const state = b.gates.get(work)!;
      expect(state.lift).toBe(0);
      expect(b.move(s.id, { ...pointAt(gate, 0, -8), angle, files: 5 })).toBe(true);
      const crossed = new Set<number>();
      for (let tick = 0; tick < 10 / STEP; tick++) {
        b.step(STEP);
        for (const p of s.men) {
          const q = local(gate, p);
          if (Math.abs(q.z) < 0.55 && Math.abs(q.x) < 10) {
            expect(Math.abs(q.x)).toBeLessThan(2.19);
            expect(state.lift).toBeGreaterThan(0.73);
            crossed.add(p.man.id);
          }
        }
      }
      expect(crossed.size).toBe(40);
      expect(s.men.every((p) => dist2(p, p.goal) < 0.02)).toBe(true);
      expect(state.lift).toBe(0);
      expect(c.works.at(-3)).not.toHaveProperty('lift');
    },
  );
  it('keeps the threshold free when a formation is ordered onto the gate', () => {
    const c = newCampaign(9);
    const gate = { x: 0, z: -6, angle: 0.25 };
    expect(build(c, gate, 'gate')).toBe(true);
    const b = new Battle(c);
    expect(b.move(2, { ...gate, files: 5 })).toBe(true);
    for (const p of b.squads[2].men) {
      const q = local(gate, p);
      if (Math.abs(q.x) < 2.19) expect(Math.abs(q.z)).toBeGreaterThan(1.03);
    }
  });
  it('stops a horde while closed, admits stragglers while open, and stays open until the threshold clears', () => {
    const c = newCampaign(221);
    expect(build(c, { x: 0, z: -6 }, 'gate')).toBe(true);
    const work = c.works.at(-1)!;
    const b = new Battle(c);
    for (const s of b.squads) b.setFire(s.id, 'hold');
    b.begin();
    b.step(1);
    const gate = b.gates.get(work)!;
    const mob = b.mobs[0];
    Object.assign(mob, { x: 0, z: -7.01, speed: 2.05, goalX: 0 });
    b.step(0.24);
    expect(work.life).toBeLessThan(work.max);
    expect(mob.z).toBeCloseTo(-7.01);
    const left = work.life;
    gate.lift = 1;
    gate.linger = 0.4;
    b.step(0.56);
    expect(gate.lift).toBe(1);
    expect(Math.abs(mob.z - work.z)).toBeLessThan(0.55);
    expect(work.life).toBe(left);
    for (let i = 0; i < 2 / STEP && mob.z <= work.z + 1.13; i++) {
      b.step(STEP);
      expect(gate.lift).toBe(1);
    }
    expect(mob.z).toBeGreaterThan(work.z + 1.13);
    b.step(0.6);
    expect(gate.lift).toBe(0);
    expect(work.life).toBe(left);
    // The piers can still be attacked with the gate open.
    Object.assign(mob, { x: -2.96, z: -6 });
    gate.lift = 1;
    gate.linger = 0.3;
    b.step(0.18);
    expect(work.life).toBeLessThan(left);
    expect(mob.contact).toBe(true);
  });
});
