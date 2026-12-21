import { describe, it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import { Ice, lakeLevel, breakLimit } from './ice';
import { country } from './geography';
import { allStages, grandOffset } from './road';
import { newMarch, oldForts, plan } from './regiment';
import { deployLine } from './deployment';
import { fieldIndex, ground, onLake, signalHills, pace } from './world';
import { Navigation } from './navigation';

const aim = { x: 0, z: -23 };
function krasny() {
  const c = newMarch(59);
  c.night = 10;
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  const b = new Battle(c);
  b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
  b.begin();
  b.countdown = 300;
  const gun = b.squads.find((s) => c.companies[s.id].arm === 'twelve')!;
  for (const s of b.squads) b.setFire(s.id, 'hold');
  return { b, c, gun, ice: b.ice! };
}
describe('Ice crossings', () => {
  it('places every atlas ice sheet on a flat bed away from strongpoints and dispatches', () => {
    let count = 0;
    for (const [j, stage] of allStages.entries()) {
      const map = j + 3;
      const lakes = country(map).lakes;
      if (map >= grandOffset) expect(!!lakes).toBe(stage.field!.layout.some((row) => row.includes('i')));
      if (!lakes) continue;
      count++;
      for (const l of lakes) {
        expect(ground(l.x, l.z, map)).toBeCloseTo(lakeLevel);
        expect(ground(l.x + l.w * 0.66, l.z, map)).toBeCloseTo(lakeLevel);
        expect(ground(l.x, l.z + l.d * 0.8, map)).toBeCloseTo(lakeLevel);
        expect(pace(l.x, l.z, map)).toBeGreaterThan(0);
        expect(pace(l.x, l.z, map)).toBeLessThan(1);
      }
      for (const h of signalHills[map]) expect(onLake(h.x, h.z, map)).toBe(false);
      expect(onLake(stage.dispatch[0], stage.dispatch[1], map)).toBe(false);
    }
    expect(count).toBe(18);
  });
  it('keeps a shell from breaking ice beneath its own ranks', () => {
    const { b, ice } = krasny();
    Object.assign(b.squads[0].men[0], aim);
    expect(b['fracture'](aim, 4, true)).toBeUndefined();
    expect(ice.cuts).toHaveLength(0);
    expect(b['fracture'](aim, 4, false)).toBeDefined();
  });
  it('rounds a new opening during a 120-man order and reforms on the far shore', () => {
    const { b, gun, ice, c } = krasny();
    const s = b.squads[1];
    expect(plan(c, [{ ...aim, kind: 'barricade' }], [], true).reason).toMatch(/Thin ice/);
    expect(b.move(s.id, { ...s.order, x: 0, z: -40, files: 18 })).toBe(true);
    expect(b.breakIce(gun.id, aim)).toBe(true);
    for (let j = 0; j < 670; j++) {
      b.step(STEP);
      if (s.men.some((p) => ice.open(p.x, p.z))) throw Error('Man in open water');
    }
    expect(gun.shots).toBe(1);
    expect(ice.holes).toHaveLength(1);
    expect(s.men).toHaveLength(120);
    expect(s.men.every((p) => p.z < -33)).toBe(true);
    expect(s.marching).toBe(0);
  });
  it('prevents running fire, cancels on hold, rejects other weapons, dry ground and out-of-range ice', () => {
    const { b, gun } = krasny();
    expect(b.breakIce(0, aim)).toBe(false);
    expect(b.breakIce(gun.id, { x: 0, z: -6 })).toBe(false);
    // The extended campaign band reaches the far sheet now.
    expect(b.breakIce(gun.id, { x: 71, z: -25 })).toBe(true);
    b.setFire(gun.id, 'hold');
    const reach = gun.reach;
    gun.reach = 24;
    expect(b.breakIce(gun.id, { x: 71, z: -25 })).toBe(false);
    gun.reach = reach;
    expect(b.breakIce(gun.id, aim)).toBe(true);
    b.step(0.16);
    expect(gun.groundTarget?.crew.aim).toBeGreaterThan(0);
    b.setFire(gun.id, 'hold');
    expect(gun.groundTarget).toBeUndefined();
    expect(b.breakIce(gun.id, aim)).toBe(true);
    expect(b.move(gun.id, { ...gun.order, x: gun.order.x + 13 })).toBe(true);
    b.step(0.1);
    expect(gun.groundTarget).toBeUndefined();
    expect(b.breakIce(gun.id, aim)).toBe(false);
    b.step(1.6);
    expect(gun.shots).toBe(0);
  });
  it('removes those on the broken ice, leaves no body wall in the water and diverts incoming ranks', () => {
    const { b, gun, ice } = krasny();
    const spawn = (x: number, z: number) => b['spawn']({ kind: 'runner', time: 0, x, z, goal: 0 });
    spawn(0, -23);
    spawn(0.3, -23.2);
    spawn(-0.1, -23.2);
    const body = { ...aim, angle: 0, time: -1, id: 44, kind: 'man' as const, ci: 0 };
    b.surface.archive(body);
    b.restless.push({ from: { ...body, id: 45, stirring: true }, due: b.time + 0.4 });
    const hole = ice.fracture(0, -23, 4)!;
    expect(b['splitIce'](hole, gun.men[0])).toBe(3);
    expect(b.surface.remains).not.toContain(body);
    expect(b.restless).toHaveLength(0);
    expect(b.kills).toBe(3);
    expect(b.surface.pile(aim.x, aim.z)).toBe(0);
    expect(b.corpses).toHaveLength(0);
    expect(b.breakIce(gun.id, aim)).toBe(false);
    for (let i = 0; i < 60; i++) spawn((i % 10) * 0.94 - 4, -34 - Math.floor(i / 10) * 1.5);
    let passed = 0;
    for (let j = 0; j < 230; j++) {
      b.step(STEP);
      if (b.mobs.some((m) => ice.open(m.x, m.z))) throw Error('Runner in open water');
      passed = Math.max(passed, b.mobs.filter((m) => m.z > -18.5).length);
    }
    expect(passed).toBeGreaterThan(20);
  });
  it('uses the same footing at the edge of a fresh break as on the next step', () => {
    const { b, ice, gun } = krasny();
    const hole = ice.fracture(0, -25, 4)!;
    for (const dx of [0.05, 0.32])
      b['spawn']({ kind: 'lost', time: 0, x: hole.radius + dx, z: -25, goal: 6 });
    expect(b['splitIce'](hole, gun.men[0])).toBe(1);
    expect(b.corpses).toHaveLength(0);
    b.step(7);
    expect(b.mobs).toHaveLength(1);
    expect(b.mobs[0].z).toBeGreaterThan(-21);
    expect(b.kills).toBe(1);
  });
  it('takes a clear diagonal out of a notch when each axis alone would cut a rim', () => {
    const { b, ice } = krasny();
    b['spawn']({ kind: 'captain', x: 0, z: -25, time: 0, goal: 0 });
    for (const [x, z, r] of [
      [2.222, -25.643, 2.115],
      [-0.694, -22.493, 2.3945],
    ]) {
      expect(b['splitIce'](ice.fracture(x, z, r / 0.88)!)).toBe(0);
    }
    const m = b.mobs[0];
    b.step(STEP);
    expect(m.x).toBeLessThan(0);
    expect(m.z).toBeLessThan(-25);
    expect(ice.open(m.x, -25, 0.19)).toBe(true);
    expect(ice.open(0, m.z, 0.19)).toBe(true);
    expect(ice.open(m.x, m.z, 0.19)).toBe(false);
    b.step(6);
    expect(m.health).toBeGreaterThan(0);
    expect(m.z).toBeGreaterThan(-18);
    expect(b.crossfire).toBe(0);
  });
  it('resolves an isolated floe without leaving a stranded wave', () => {
    const { b, ice, gun } = krasny();
    const centre = { x: -1, z: -25 };
    b['spawn']({ kind: 'lost', time: 0, ...centre, goal: 0 });
    for (const [dx, dz] of [
      [0, 5.1],
      [5.1, 0],
      [0, -5.1],
      [-5.1, 0],
    ]) {
      const hole = ice.fracture(centre.x + dx, centre.z + dz, 4)!;
      expect(hole.radius).toBeCloseTo(3.52);
      expect(b['splitIce'](hole, gun.men[0])).toBe(0);
    }
    b.step(1.6);
    expect(b.mobs).toHaveLength(1);
    for (let i = 0; i < 120; i++) {
      b.step(STEP);
      if (b.mobs.some((m) => ice.open(m.x, m.z))) throw Error('Walked on open water');
    }
    expect(b.mobs).toHaveLength(0);
    expect(b.crossfire).toBe(1);
    expect(b.kills).toBe(0);
    expect(b.escaped).toBe(0);
    expect(b.corpses).toHaveLength(0);
    expect(b.restless).toHaveLength(0);
  });
  it('invalidates cached escape paths in both directions, including after works are rebuilt', () => {
    const { b, ice } = krasny();
    const north = { x: 0, z: -30 },
      south = { x: 0, z: -12 };
    const nav = b['nav'];
    expect(nav.clear(south, north)).toBe(true);
    nav.flee(south, true);
    nav.flee(north, false);
    nav.cut(ice.fracture(0, -23, 4)!);
    for (const grid of [nav, new Navigation(b.c.works, b.map, ice.holes)]) {
      expect(grid.clear(south, north)).toBe(false);
      for (const [from, dir] of [
        [south, true],
        [north, false],
      ] as const) {
        let p = from;
        const path = grid.flee(from, dir)!;
        expect(path.length).toBeGreaterThan(1);
        for (const next of path) {
          expect(grid.clear(p, next)).toBe(true);
          p = next;
        }
      }
    }
  });
  it('keeps a compact, per-battle index and clips impacts at the bank', () => {
    const ice = new Ice([{ x: 0, z: 0, w: 250, d: 180 }]);
    expect(ice.fracture(250, 0, 4)).toBeUndefined();
    expect(ice.fracture(0, 0, 0.4)).toBeUndefined();
    for (let j = 0; j < 200; j++) ice.fracture((j % 20) * 9 - 90, Math.floor(j / 20) * 9 - 45, 5);
    expect(ice.holes).toHaveLength(breakLimit);
    for (const l of ice.holes) expect(ice.open(l.x, l.z)).toBe(true);
    expect(new Ice(ice.sheets).open(0, 0)).toBe(false);
  });
});

it('accepts a fresh march away when the middle of the regiment falls through', () => {
  const { b, ice } = krasny();
  const s = b.squads[1];
  expect(b.move(s.id, { ...s.order, ...aim, files: 15 })).toBe(true);
  b.step(25);
  const count = s.men.length;
  b.crackAt(aim, 4);
  b.step(0.5);
  expect(s.men.length).toBeLessThan(count);
  expect(s.men.length).toBeGreaterThan(20);
  expect(b.move(s.id, { ...s.order, x: 18, z: -7 })).toBe(true);
  for (let i = 0; i < 480; i++) {
    b.step(STEP);
    if (s.men.some(p => ice.open(p.x, p.z))) throw Error('Walked over open water');
  }
  expect(s.men.every(p => p.x > 7)).toBe(true);
});

it('collapses thin ice between nearby impacts for movement as well as rendering', () => {
  const { b, ice } = krasny();
  b.crackAt({ x: -4.2, z: -25 }, 4);
  expect(ice.intact(0, -25)).toBe(true);
  b.crackAt({ x: 4.2, z: -25 }, 4);
  expect(ice.open(0, -25)).toBe(true);
  expect(ice.holes).toHaveLength(2);
  expect(ice.cuts.length).toBeGreaterThan(2);
  expect(b.roads.solid({ x: 0, z: -25 })).toBe(true);
  expect(new Navigation([], b.map, ice.holes).solid({ x: 0, z: -25 })).toBe(true);
});

it('does not let one soldier on an isolated floe stop the rest from marching', () => {
  const { b } = krasny();
  const s = b.squads[1];
  const isolated = s.men[0];
  Object.assign(isolated, aim, {goal: aim});
  for (const [x, z] of [[0, 5.1], [5.1, 0], [0, -5.1], [-5.1, 0]])
    b.crackAt({ x, z: aim.z + z }, 4);
  expect(b.move(s.id, { ...s.order, x: 22, z: -7 })).toBe(true);
  expect(isolated.goal).toMatchObject(aim);
  b.step(24);
  expect(s.men.filter(p => p !== isolated).every(p => p.x > 7)).toBe(true);
});
