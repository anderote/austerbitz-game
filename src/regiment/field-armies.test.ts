import { displayField } from './orchard/field';
import { describe, expect, it } from 'vitest';
import { Battle, STEP, batteryBonus, corpseLimit, smallArmsExposure, type Corpse } from './battle';
import { Cover } from './cover';
import { advance, type Flight } from './flight';
import { formColumns, loseTrooper } from './columns';
import { Surface, moundLimit, restingLimit } from './surface';
import { newGrand, newMarch, build, enlist } from './regiment';
import { arena, battlePlan, fieldIndex, ground, randomStream } from './world';
import { Spatial, Vicinity } from './spatial';
describe('Hollow Guard', () => {
  function largeArmy() {
    const c = newGrand(422);
    c.stores = 100000;
    for (let i = 0; i < 8; i++) build(c, { x: -120 + i * 8, z: 37 }, 'barracks');
    for (let i = 9; i < 24; i++) expect(enlist(c, 'line')).toBe(i);
    return c;
  }
  it('keeps the historical opening, the first rising, small armies and Cadet free of the Guard', () => {
    const c = largeArmy();
    for (const n of [1, 40, 80, 104, 105]) {
      c.night = n;
      expect(battlePlan(c).hollow.some(Boolean)).toBe(false);
    }
    c.night = 110;
    const ordinary = newGrand(91);
    ordinary.night = 110;
    expect(battlePlan(ordinary).hollow.some(Boolean)).toBe(false);
    expect(battlePlan({ ...c, difficulty: 'story' }).hollow.some(Boolean)).toBe(false);
    const winter = newMarch(77);
    winter.night = 12;
    expect(battlePlan(winter).hollow.some(Boolean)).toBe(false);
    expect(battlePlan(c).hollow.every((n) => n > 0)).toBe(true);
  });
  it('counts every guard and officer inside the forecast and leaves the Marshal in the last wave', () => {
    const c = largeArmy();
    c.night = 144;
    const b = new Battle(c);
    b.begin();
    for (const [i, total] of b.plan.waveCounts.entries()) {
      if (i) b['sendWave']();
      const wave = b['spawns'];
      const column = wave.filter((m) => m.guard);
      expect(column.length).toBeGreaterThanOrEqual(40);
      expect(column.length).toBe(b.plan.hollow[i]);
      expect(column.filter((m) => m.kind === 'captain').length * 20).toBe(column.length);
      expect(wave).toHaveLength(total);
      expect(wave.filter((m) => m.troop)).toHaveLength(b.plan.regiments[i]);
      expect(column.every((m) => m.z < arena(b.map).front && Math.abs(m.x) < arena(b.map).right)).toBe(true);
      expect(new Set(column.map((m) => [m.x, m.z, m.time].join(','))).size).toBe(column.length);
    }
    expect(b['spawns'].filter((m) => m.kind === 'marshal')).toHaveLength(1);
  });
  it('keeps the army and field scale in endless mode without rewriting the historical stages', () => {
    const c = largeArmy();
    c.night = 145;
    const march = battlePlan(c),
      smaller = battlePlan({ ...newGrand(34), night: 145 });
    expect(march.total).toBeGreaterThan(14000);
    expect(march.total).toBeGreaterThan(smaller.total);
    expect(march.regiments.every((n) => n === 0)).toBe(true);
    expect(march.hollow.every((n) => n > 0)).toBe(true);
    expect(march.waveCounts).toHaveLength(5);
    expect(march.fronts).toHaveLength(5);
    const replay = battlePlan({ ...c, route: { ...c.route!, replay: { day: 1, trial: 'standard' } } });
    expect(replay.regiments).toEqual(replay.waveCounts);
    expect(replay.hollow.some(Boolean)).toBe(false);
    const cadet = battlePlan({ ...c, difficulty: 'story' });
    expect(cadet.hollow.some(Boolean)).toBe(false);
    expect(cadet.total).toBeLessThan(smaller.total);
    for (let i = 145; i <= 432; i++) {
      const plan = battlePlan({ ...c, night: i });
      expect(plan.waveCounts).toHaveLength(5);
      expect(plan.waveCounts.every((n) => n > 0 && n <= 5800)).toBe(true);
      expect(plan.regiments.some(Boolean)).toBe(false);
      expect(plan.fronts.every((f) => [0, 1, 2].includes(f))).toBe(true);
    }
  });
  it('loses its speed and protection against small arms as soon as the officer falls', () => {
    const c = newMarch(473);
    const b = new Battle(c);
    b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
    b.begin();
    b.countdown = 200;
    const where = { time: 0, x: 5, z: -53, goal: 5, guard: true };
    b['spawn']({ ...where, kind: 'hollow' });
    b['spawn']({ ...where, x: 8, kind: 'captain' });
    const [guard, captain] = b.mobs;
    b.step(STEP);
    expect(guard.frenzy).toBe(true);
    expect(smallArmsExposure(guard)).toBe(0.5);
    expect(smallArmsExposure(captain)).toBe(1);
    const rush = guard.vz;
    captain.health = 0;
    b.step(STEP);
    expect(guard.frenzy).toBe(false);
    expect(smallArmsExposure(guard)).toBe(1);
    expect(guard.vz).toBeLessThan(rush);
  });
});

describe('The opposing order of battle', () => {
  it('maintains complete large regiments and separate mounted echelons with distinct places', () => {
    const map = fieldIndex(newGrand(3));
    const line = formColumns(map, 2, 4, 1, 1259);
    const units = Array.from(new Set(line.map((m) => m.troop.unit)));
    expect(line.length).toBe(1259);
    expect(units.filter((u) => !u.cavalry).every((u) => u.size >= 115 && u.size <= 144)).toBe(true);
    expect(units.some((u) => u.cavalry)).toBe(true);
    expect(
      Math.max(...units.map((u) => u.approach)) - Math.min(...units.map((u) => u.approach)),
    ).toBeGreaterThan(120);
    expect(
      line.every((m) => m.z < arena(map).front && m.x >= arena(map).left && m.x <= arena(map).right),
    ).toBe(true);
    expect(new Set(line.map((m) => [m.time, m.x, m.z].join(','))).size).toBe(line.length);
  });
  it('preserves early battery bonuses and keeps stacked upgrades valuable without unlimited gains', () => {
    expect(batteryBonus(0.12, 0.26, 0.36)).toBe(0.12);
    expect(batteryBonus(1.25, 1.25, 0.92)).toBe(1.25);
    for (const [threshold, room] of [
      [0.26, 0.36],
      [1.25, 0.92],
    ]) {
      let last = threshold;
      for (const lift of [0.01, 0.1, 0.2, 0.5, 0.8, 2, 8]) {
        const value = batteryBonus(threshold + lift, threshold, room);
        expect(value).toBeGreaterThan(last);
        expect(value).toBeLessThan(threshold + room);
        expect(value).toBeLessThan(threshold + lift);
        last = value;
      }
    }
  });
  it('spreads late columns across both flanks while keeping early attacks within the opening line', () => {
    const c = newGrand(142);
    expect(battlePlan(c).frontage).toBe(43);
    c.stores = 100000;
    for (let j = 0; j < 8; j++) build(c, { x: -120 + j * 8, z: 37 }, 'barracks');
    for (let i = 9; i < 24; i++) expect(enlist(c, 'line')).toBe(i);
    const b = new Battle(c);
    expect(b.plan.frontage).toBeGreaterThan(96);
    const count = 2304;
    for (const width of [43, b.plan.frontage]) {
      const wave = formColumns(b.map, 2, 3, 1, count, width);
      expect(wave).toHaveLength(count);
      const targets = wave.map((d) => d.goal);
      expect(targets.every((x) => Number.isFinite(x) && Math.abs(x) < arena(b.map).right)).toBe(true);
      if (width === 43) expect(targets.every((x) => Math.abs(x) < 56)).toBe(true);
      else {
        expect(targets.filter((x) => x < -78).length).toBeGreaterThan(160);
        expect(targets.filter((x) => x > 78).length).toBeGreaterThan(160);
      }
    }
  });
  it('makes a moving enemy regiment break earlier with identical losses and intact colours', () => {
    const map = fieldIndex(newGrand(32));
    for (const moving of [false, true]) {
      const files = formColumns(map, 1, 1, 1, 120).filter((m) => m.troop.role === 'line');
      for (const { troop } of files.slice(0, 76)) {
        troop.stood = moving ? 0 : 1;
        loseTrooper(troop);
      }
      const u = files[0].troop.unit;
      expect(u.lost).toBe(76);
      expect(u.colours).toBe(true);
      expect(u.retreat).toBe(moving);
    }
  });
  it('halts opposing files to shoot, reload at their post, then close for contact', () => {
    const c = newGrand(392);
    c.companies = c.companies.slice(0, 1);
    c.roster = c.roster.filter((m) => m.company === 0);
    c.works = [];
    c.companies[0].order = { x: 0, z: 20, files: 20, angle: 0 };
    const b = new Battle(c);
    b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
    b.begin();
    b.countdown = 100;
    b.setFire(0, 'hold');
    const h = formColumns(b.map, 1, 1, 1, 30).find((d) => d.troop.role === 'line')!;
    b['spawn']({ ...h, kind: 'lost', x: 0, z: 6 });
    const m = b.mobs[0],
      t = m.troop!;
    b.step(0.75);
    expect(t.target).toBeDefined();
    expect(t.salvos).toBe(0);
    const spot = [m.x, m.z];
    b.step(2);
    expect(t.salvos).toBe(1);
    expect([m.x, m.z]).toEqual(spot);
    b.step(2);
    expect(t.salvos).toBe(1);
    expect([m.x, m.z]).toEqual(spot);
    b.step(4);
    expect(t.salvos).toBe(1);
    b.step(5);
    expect(t.salvos).toBe(2);
    expect(m.z).toBeGreaterThan(spot[1] + 1);
    expect(t.stood).toBe(0);
  });
  it('turns on the newly risen mid-wave and resumes marching after the last one falls', () => {
    const c = newMarch(793);
    c.night = 4;
    const b = new Battle(c);
    b.begin();
    b['spawns'].length = 0;
    b.countdown = 200;
    // Exclude the three standing garrisons to isolate target selection.
    b.mobs.length = 0;
    // The French line now reaches this fight. Keep both participants
    // alive long enough to observe their independent target selection.
    for (const squad of b.squads) b.setFire(squad.id, 'hold');
    b.wings.length = b.allies.length = 0;
    const soldier = formColumns(b.map, 1, 4, 1, 120).find((d) => d.troop.role === 'line')!;
    b['spawn']({ ...soldier, kind: 'lost', x: 0, z: -51 });
    const guard = b.mobs[0];
    const file = guard.troop!;
    b.step(0.5);
    expect(file.target).toBeUndefined();
    b['spawn']({ kind: 'lost', x: 0, z: -41, time: 0, goal: 0 });
    const raised = b.mobs[1];
    b.step(0.5);
    expect(file.target).toBe(raised);
    expect(file.stood).toBeGreaterThan(0);
    b.step(2.1);
    expect(file.salvos).toBe(1);
    raised.health = 0;
    const z = guard.z;
    b.step(0.5);
    expect(b.mobs).toHaveLength(1);
    expect(file.target).toBeUndefined();
    expect(file.stood).toBe(0);
    expect(guard.z).toBeGreaterThan(z);
  });
  it('pauses an opposing reload when a lost target forces another march', () => {
    const c = newGrand(394);
    c.companies = c.companies.slice(0, 1);
    c.roster = c.roster.filter((m) => m.company === 0);
    c.works = [];
    c.companies[0].order = { x: 0, z: 20, files: 20, angle: 0 };
    const b = new Battle(c);
    b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
    b.begin();
    b.countdown = 100;
    b.setFire(0, 'hold');
    const h = formColumns(b.map, 1, 1, 1, 30).find((d) => d.troop.role === 'line')!;
    b['spawn']({ ...h, kind: 'lost', x: 0, z: 6 });
    const m = b.mobs[0],
      t = m.troop!;
    b.step(2.3);
    expect(t.salvos).toBe(1);
    expect(t.delay).toBeGreaterThan(2);
    const remaining = t.delay;
    m.z = -51;
    expect(b.roads.solid(m)).toBe(false);
    b.step(1);
    expect(m.z).toBeGreaterThan(-51);
    expect(t.stood).toBe(0);
    expect(t.delay).toBe(remaining);
    m.z = 6;
    b.step(1);
    expect(t.stood).toBeGreaterThan(0.5);
    expect(t.delay).toBeLessThan(remaining);
    expect(t.salvos).toBe(1);
    b.step(10);
    expect(t.salvos).toBe(2);
  });
  it('scales reserves up for a full army, keeps the campaign estimate and actual battle in sync', () => {
    const c = newGrand(654);
    c.stores = 100000;
    const initial = battlePlan(c).total;
    for (let i = 0; i < 8; i++) expect(build(c, { x: -120 + i * 8, z: 37 }, 'barracks')).toBe(true);
    for (let i = 9; i < 23; i++) expect(enlist(c, 'line')).toBe(i);
    const b = new Battle(c),
      before = b.plan.total;
    expect(b.hire(1, 'line')).toBe(23);
    expect(b.plan.total).toBeGreaterThan(before);
    expect(b.plan.total).toBeGreaterThan(2 * initial);
    expect(b.plan.total).toBe(battlePlan(c).total);
    const planned = b.plan.waveCounts.slice();
    b.begin();
    expect(b['spawns'].length).toBe(planned[0]);
    b.step(2.5);
    expect(b.mobs.length).toBeGreaterThan(620);
    expect(b.mobs.every((m) => m.troop && m.troop.unit.size > 100)).toBe(true);
    expect(b.plan.waveCounts).toEqual(planned);
  });
  it('starts the next approach while a remnant is still retreating', () => {
    const b = new Battle(newMarch(6));
    b.begin();
    b.step(1.8);
    b.mobs.splice(1);
    b['spawnIndex'] = b['spawns'].length;
    b['waveTime'] = 40;
    const last = b.mobs[0];
    b.step(STEP);
    expect(b.wave).toBe(2);
    expect(b.mobs).toContain(last);
    expect(b.pending).toBe(b.plan.waveCounts[1]);
  });
  it('visits overlapping works in build order and keeps officers in reach across cell edges', () => {
    const grid = new Vicinity<{ x: number; z: number }>();
    for (const [x, z] of [
      [-322, -412],
      [0, 0],
      [320, 92],
      [20, 40],
      [-20, -40],
    ]) {
      const a = { x: x - 15, z: z + 15 },
        b = { x: x + 15, z: z - 15 },
        leader = { x: x - 14, z };
      grid.add(a, 15);
      grid.add(b, 15);
      grid.add(leader, 15);
      leader.x += 2;
      expect(grid.at({ x, z })).toEqual([a, b, leader]);
      grid.clear();
      expect(grid.at({ x, z })).toEqual([]);
    }
  });
  it('reuses candidates without carrying stale figures into the next tick', () => {
    const grid = new Spatial<{ x: number; z: number; hp: number }>();
    const a = { x: 1, z: 1, hp: 3 },
      b = { x: 1.1, z: 1, hp: 2 };
    grid.update([a], [b]);
    expect(grid.near(a, 2)).toEqual([a, b]);
    a.hp = 0;
    expect(grid.near({ x: 300, z: 18 }, 1)).toEqual([]);
    expect(grid.near(b, 2)[0].hp).toBe(0);
    grid.update([b]);
    expect(grid.near(b, 2)).toEqual([b]);
  });
  it('queries every possible contact across the entire width and outside deployment boundaries', () => {
    const spatial = new Spatial<{ x: number; z: number }>();
    const r = randomStream(11);
    const points = Array.from({ length: 1200 }, () => ({ x: (r() - 0.5) * 652, z: r() * 510 - 420 }));
    spatial.update(points);
    for (const p of points.slice(0, 80)) {
      const radius = 3 + 80 * r(),
        near = spatial.near(p, radius);
      expect(
        points.filter((m) => Math.hypot(p.x - m.x, p.z - m.z) <= radius).every((m) => near.includes(m)),
      ).toBe(true);
    }
    spatial.update([]);
    expect(spatial.near(points[0], 100)).toEqual([]);
  });
});
function body(x = 0, z = 0): Corpse {
  return { x, z: z + 0.84, time: 0, id: 2, angle: 0, ci: -1, kind: 'lost' };
}
describe('Banks of fallen dead', () => {
  it('keeps the base of a tall heap visible after archiving it', () => {
    const b = new Battle(newMarch(14));
    const layers: number[] = [];
    for (let i = 0; i < 32; i++) {
      const m = body(0, -7);
      m.time = -4;
      b.surface.deposit(m, 1);
      if (i < 16) b.surface.archive(m);
      else b.corpses.push(m);
    }
    expect(b.surface.pile(0, -7)).toBeGreaterThan(2);
    displayField(
      {
        detail: 'near',
        begin() {},
        flush() {},
        inside: () => true,
        put(_, _x, y, _z, _angle, _frame, _size, fall) {
          if (fall && fall < -1) layers.push(y);
        },
      },
      b,
      true,
    );
    expect(layers).toHaveLength(32);
    expect(Math.min(...layers)).toBeCloseTo(ground(0, -7, b.map), 1);
  });
  it('blocks sight and shots below the surface, and slows uphill movement', () => {
    const surface = new Surface(3);
    const cover = new Cover(3, [], new Map(), surface);
    const p = { x: -3, z: 0 },
      q = { x: 3, z: 0 };
    expect(cover.clear(p, q)).toBe(true);
    const normal = surface.stride({ x: -0.75, z: 0 }, 1, 0);
    // At the same footprint a compacted wall takes more layers to fill.
    for (let i = 0; i < 45; i++) surface.deposit(body(), 1);
    expect(surface.peak).toBeCloseTo(moundLimit);
    expect(surface.pile(0, 0)).toBeGreaterThan(3);
    expect(surface.stride({ x: -0.75, z: 0 }, 1, 0)).toBeLessThan(normal);
    expect(cover.clear(p, q)).toBe(false);
    expect(cover.clear({ ...p, lift: 4 }, { ...q, lift: 4 })).toBe(true);
    const shot: Flight = {
      ...p,
      y: ground(-3, 0, 3) + 1.5,
      from: p,
      end: q,
      startY: ground(-3, 0, 3) + 1.5,
      endY: ground(3, 0, 3) + 1.3,
      t: 0,
      duration: 0.2,
      power: 1,
      target: 17,
    };
    advance(shot, 0.2, 3, [], cover);
    expect(shot.x).toBeLessThan(0);
    expect(shot.x).toBeGreaterThan(-2);
  });
  it('compacts loaded layers and unpacks the exact surviving weight in any order', () => {
    const s = new Surface(3),
      baseline = s.level(0, 0);
    const bodies = Array.from({ length: 50 }, () => body());
    const heights: number[] = [];
    for (const m of bodies) {
      s.deposit(m, 1);
      heights.push(s.pile(0, 0));
      expect(s.level(0, 0) - baseline).toBeCloseTo(s.pile(0, 0), 4);
    }
    expect(heights[0]).toBeCloseTo(0.36);
    expect(heights[7] - heights[6]).toBeLessThan(heights[1] - heights[0]);
    expect(heights[9]).toBeLessThan(2.3);
    expect(heights[49]).toBe(moundLimit);
    s.unearth(bodies[0]);
    expect(s.pile(0, 0)).toBe(moundLimit);
    for (const m of bodies.slice(1).reverse()) s.unearth(m);
    expect(s.pile(0, 0)).toBe(0);
    expect(s.level(0, 0)).toBeCloseTo(baseline, 5);
    expect(s['compressed'].size).toBe(0);
    for (let i = 0; i < 18; i++) s.deposit(body(), 1);
    s.submerge({ x: 0, z: 0 }, 5, true);
    s.deposit(body(), 1);
    expect(s.pile(0, 0)).toBe(heights[0]);
  });
  it('keeps one byte per metre for pile depth, and never rebuilds the grid on a crowded day', () => {
    const s = new Surface(3);
    expect(s['heaps']).toBeUndefined();
    const before = s.level(0, 0);
    s.deposit(body(), 1);
    const grid = s['heaps']!;
    expect(grid.byteLength).toBe(s['width'] * s['depth']);
    for (let i = 0; i < 1000; i++) s.deposit(body(), 1);
    expect(s['heaps']).toBe(grid);
    expect(s.level(0, 0) - before).toBeCloseTo(moundLimit, 4);
    expect(s.pile(0, 0)).toBe(moundLimit);
    expect(s.pile(5, 0)).toBe(0);
    const first = body(-15),
      last = body(15);
    s.archive(first);
    for (let i = 1; i < restingLimit; i++) s.archive(body());
    s.archive(last);
    const visible = () => Array.from(s.patches.values()).flatMap((p) => [...p.bodies]);
    expect(visible().includes(first)).toBe(false);
    expect(visible().includes(last)).toBe(true);
    expect(s.remains).toHaveLength(restingLimit);
    s.submerge(last, 1);
    expect(visible()).toHaveLength(restingLimit - 1);
    expect(visible().includes(last)).toBe(false);
    expect(new Surface(3).pile(0, 0)).toBe(0);
  });
  it('does not turn casualties who may rise or recover into solid ground', () => {
    const surface = new Surface(3);
    surface.deposit({ ...body(), kind: 'man' }, 1);
    surface.deposit({ ...body(), russian: true }, 1);
    expect(surface.peak).toBe(0);
  });
  it('keeps piles after the detailed corpse budget is exhausted and gives a crowd a way over low walls', () => {
    const c = newMarch(22),
      b = new Battle(c);
    b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
    b.begin();
    b.countdown = 300;
    for (let j = 0; j < corpseLimit + 50; j++) {
      b['spawn']({ x: j < 32 ? 0 : 30 + (j % 4), z: j < 32 ? -3 : -7, time: 0, goal: 0, kind: 'lost' });
      b['damageMob'](b.mobs.at(-1)!, 500);
    }
    b.step(STEP);
    expect(b.corpses.length).toBe(corpseLimit);
    expect(b.surface.remains.length).toBe(50);
    const h = b.surface.pile(0, -2.2);
    expect(h).toBeGreaterThan(1.32);
    b['spawn']({ x: 0, z: -2.2, time: 0, goal: 0, kind: 'lost' });
    b.step(STEP);
    const m = b.mobs.at(-1)!;
    expect(m.lift).toBeCloseTo(h);
    const wall = { ...c.works[0], x: 0, z: -2, kind: 'barricade' as const };
    expect(b['stop'](m, wall, STEP)).toBe(false);
    expect(m.climbing).toBe(wall);
    m.climbing = undefined;
    m.lift = 0;
    expect(b['stop'](m, wall, STEP)).toBe(true);
  });
});
