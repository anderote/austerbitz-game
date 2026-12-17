import { it, describe, expect } from 'vitest';
import { Battle, STEP, type Strain } from './battle';
import { build, newCampaign } from './regiment';
import { Horde } from './horde';
import { Navigation } from './navigation';
import { dist2 } from './world';

function field(wall = false) {
  const c = newCampaign(221);
  if (wall) expect(build(c, { x: 0, z: -6 }, 'barricade')).toBe(true);
  const b = new Battle(c);
  for (const s of b.squads) b.setFire(s.id, 'hold');
  b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 200;
  function add(x: number, z: number, kind: Strain = 'lost') {
    b['spawn']({ x, z, kind, goal: x, time: 0 });
    const m = b.mobs.at(-1)!;
    Object.assign(m, { x, z, bridge: undefined, drift: 0, attack: 0 });
    return m;
  }
  return { b, add, work: c.works.at(-1)! };
}

describe('Horde response', () => {
  it('turns nearby stragglers towards a fight without tracking a moving soldier forever', () => {
    const { b, add } = field();
    const p = b.squads[0].men[5];
    p.x = 0;
    p.z = -6;
    p.goal = { x: 0, z: -6 };
    const a = add(0, -7);
    const flank = add(10, -8);
    b.step(0.35);
    expect(a.contact).toBe(true);
    expect(flank.call).toMatchObject({ x: 0, z: -6 });
    expect(flank.vx).toBeLessThan(-1);
    p.x = -35;
    p.goal = { x: -35, z: -6 };
    b.step(0.25);
    expect(flank.call?.x).toBe(0);
    b.step(3);
    expect(flank.call).toBeUndefined();
  });
  it('draws pile zombies to close gunfire and stops them after the sound fades', () => {
    const { b, add } = field();
    const s = b.squads[0], p = s.men.find(q => q.ranged)!;
    Object.assign(p, { x: 0, z: -10, goal: { x: 0, z: -10 } });
    const close = add(7, -10), far = add(10, -10);
    close.fromPile = far.fromPile = true;
    b['fire'](s, p, { x: 0, z: -20 }, false);
    p.x = p.goal.x = -35;
    b.step(0.5);
    expect(close.call).toMatchObject({ x: 0, z: -10 });
    expect(close.vx).toBeLessThan(0);
    expect(far.idle).toBe(true);
    b.step(3);
    expect(close).toMatchObject({ idle: true, vx: 0, vz: 0 });
  });
  it('allows pile zombies to hear nearby melee but ignore breaches and distant fights', () => {
    const { b, add } = field();
    const m = add(0, -10, 'runner');
    m.fromPile = true;
    const horde = new Horde();
    horde.signal({ x: 0, z: -7 }, 0, true);
    horde.signal({ x: 9, z: -10 }, 0);
    horde.update(0.1);
    expect(horde.listen(m, b.roads, 0.1)).toBeUndefined();
    horde.signal({ x: 7, z: -10 }, 0);
    horde.update(0.2);
    expect(horde.listen(m, b.roads, 0.2)?.x).toBe(7);
  });
  it('respects walls, call lifetime and longer runner hearing', () => {
    const { b, add, work } = field(true),
      signal = new Horde();
    const m = add(0, -10);
    signal.signal({ x: 0, z: -3 }, 0);
    signal.update(0.1);
    expect(signal.listen(m, b['nav'], 0.1)).toBeUndefined();
    const open = new Navigation([], b.map);
    expect(signal.listen(m, open, 0.1)).toBeDefined();
    expect(signal.listen(m, open, 3)).toBeUndefined();
    signal.signal({ x: 15, z: -10 }, 3);
    signal.update(3);
    expect(signal.listen(m, open, 3)).toBeUndefined();
    expect(signal.listen(add(0, -10, 'runner'), open, 3)).toBeDefined();
    expect(work.life).toBe(work.max);
  });
  it('packs against a barricade, then converges on the open breach', () => {
    const { b, add, work } = field(true);
    const lead = add(0, -6.92);
    for (let i = 0; i < 6; i++) add((i - 2.5) * 0.36, -7.95);
    const trailing = add(6, -12, 'runner');
    b.step(STEP);
    expect(lead.pressure).toBeCloseTo(0.36);
    expect(lead.z).toBe(-6.92);
    expect(work.max - work.life).toBeCloseTo(8.2 * STEP * 1.36 * b['damage']);
    work.life = 0.01;
    b.step(0.4);
    expect(work.life).toBe(0);
    expect(trailing.call?.breach).toBe(true);
    expect(trailing.vx).toBeLessThan(-0.5);
  });
  it('splits a stack and lets runners bend round slow ranks', () => {
    const { b, add } = field();
    const a = add(0, -6),
      other = add(0, -6);
    const runner = add(0.24, -7, 'runner');
    b.step(STEP);
    expect(dist2(a, other)).toBeGreaterThan(0.001);
    expect(runner.dodge).toBeGreaterThan(0);
    b.step(0.4);
    expect(runner.x).toBeGreaterThan(0.7);
  });
});
