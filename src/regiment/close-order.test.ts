import { describe, it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import { newGrand } from './regiment';
import { windUp, touchesFoe, secondContact, meetsCharge, stance, runUp } from './close-order';
import { actionFrame } from './orchard/field';
import { alternateStart, clash, poseTable, footfall } from './orchard/poses';
import { Joint } from './orchard/figures';

function exercise() {
  const b = new Battle(newGrand(31));
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 400;
  const s = b.squads[1];
  const p = s.men.find((m) => m.ranged)!;
  function mob(x: number, z: number) {
    b['spawn']({ x, z, time: 0, goal: x, kind: 'lost' });
    const m = b.mobs.at(-1)!;
    m.health = 80;
    return m;
  }
  return { s, p, b, mob };
}
describe('Close orders', () => {
  it('charges on a formation path, makes contact, then restores fire orders without a second rush', () => {
    const { s, b, mob } = exercise();
    const m = mob(s.at.x, s.at.z - 18);
    const mode = s.fireMode;
    expect(b.orderSteel([s.id, 6], 'charge')).toBe(1);
    expect(s.marked).toBe(m);
    expect(stance(s, b.time)).toBe('Charging');
    b.step(0.9);
    expect(s.men.some((p) => p.impetus! > 0.18)).toBe(true);
    expect(s.shots).toBe(0);
    for (let i = 0; i < 150 && s.steel?.mode === 'charge'; i++) b.step();
    expect(s.steel?.mode).toBe('clash');
    expect(s.men.every((p) => !p.moving)).toBe(true);
    b.step(0.6);
    expect(m.health).toBeLessThan(80);
    expect(s.shots).toBe(0);
    b.step(2.5);
    expect(s.steel).toBeUndefined();
    expect(s.fireMode).toBe(mode);
    expect(b.orderSteel([s.id], 'charge')).toBe(0);
  });
  it('bracing is directional until in square, suspends fire and cancels on movement', () => {
    const { s, b, mob, p } = exercise();
    const m = mob(p.x, p.z - 12);
    s.order.angle = 0;
    s.formation = 'line';
    b.setFire(s.id, 'free');
    expect(b.orderSteel([s.id], 'brace')).toBe(1);
    b.step(0.75);
    expect(meetsCharge(s, p, m, b.time)).toBe(false);
    b.step(1);
    expect(stance(s, b.time)).toBe('Braced');
    expect(meetsCharge(s, p, m, b.time)).toBe(true);
    m.z = p.z + 4;
    expect(meetsCharge(s, p, m, b.time)).toBe(false);
    s.formation = 'square';
    expect(meetsCharge(s, p, m, b.time)).toBe(true);
    expect(s.shots).toBe(0);
    expect(b.move(s.id, { ...s.order, z: s.at.z + 4 })).toBe(true);
    expect(s.steel).toBeUndefined();
    expect(s.fireMode).toBe('free');
  });
  it('checks contact again at impact, allows only one aligned extra hit and cancels a rout', () => {
    const { s, b, mob, p } = exercise();
    s.order.angle = 0;
    const m = mob(p.x, p.z - 1.6),
      side = mob(p.x + 1, p.z - 2.2),
      second = mob(p.x, p.z - 2.3);
    expect(b.orderSteel([s.id], 'charge')).toBe(1);
    s.order.angle = 0;
    runUp(p, s, 0, -8, STEP);
    windUp(p, s, m, b.time);
    const t = p.thrust!;
    expect(t.momentum).toBeGreaterThan(0.68);
    expect(touchesFoe(b, p, t)).toBe(true);
    expect(secondContact(b, p, t, [side, m, second])).toBe(second);
    expect(secondContact(b, p, t, [side])).toBeUndefined();
    m.z -= 4;
    expect(touchesFoe(b, p, t)).toBe(false);
    s.routing = 8;
    b.step(STEP);
    expect(s.steel).toBeUndefined();
    expect(p.thrust).toBeUndefined();
    expect(m.health).toBe(80);
  });
  it('uses different 3D guards for charge and brace and extends the prop during contact', () => {
    const { p } = exercise();
    const f = 'fusilier';
    expect(actionFrame(p, 0, f, 0, true, 'charge')).toBe(clash);
    expect(actionFrame(p, 0, f, 0, true, 'brace')).toBe(alternateStart(f));
    const { data } = poseTable(f);
    for (const start of [clash, alternateStart(f)]) {
      const pos = (i: number) => data[((start + i) * Joint.Count + Joint.Prop) * 16 + 14];
      expect(pos(8)).toBeLessThan(pos(0) - 0.26);
      expect(pos(footfall - 1)).toBeCloseTo(pos(0));
    }
  });
});

it.each(['free', 'volley'] as const)('keeps %s fire and targeting when fixing bayonets', (mode) => {
  const { s, b, mob, p } = exercise();
  const m = mob(s.at.x, s.at.z - 12);
  b.setFire(s.id, mode);
  expect(b.mark(s.id, m)).toBe(true);
  const order = s.order;
  expect(b.toggleMelee([s.id, 6])).toBe(true);
  expect(b.squads[6].melee).toBeFalsy();
  expect(s.marked).toBe(m);
  expect(b.mark(s.id, m)).toBe(true);
  b.step(2);
  expect(s.order).toBe(order);
  expect(s.shots).toBeGreaterThan(0);
  b.setFire(s.id, 'hold');
  expect(s.melee).toBe(true);
  p.recovery = 3;
  b.step();
  expect(p.recovery).toBeCloseTo(3 - STEP / 1.2, 6);
  expect(b.toggleMelee([s.id])).toBe(false);
  b.step();
  expect(p.recovery).toBeCloseTo(3 - STEP / 1.2 - STEP, 6);
  expect(s.fireMode).toBe('hold');
});
