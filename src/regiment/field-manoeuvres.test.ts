import { describe, it, expect } from 'vitest';
import { Battle, type Appearance } from './battle';
import { newGrand, validate } from './regiment';
import { practiceField } from './scenarios';
import { formColumns, gunSections } from './columns';
import { EnemyLine, type Contact } from './enemy-drill';
import { Reconnaissance } from './reconnaissance';
import { Manoeuvres } from './field-manoeuvres';
import { arena } from './world';

function rehearsal() {
  const b = new Battle(newGrand(1978));
  b.begin();
  b['spawns'].length = 0;
  b.countdown = 300;
  b.mobs.length = 0;
  return b;
}
function line(b: Battle, x: number, z: number) {
  const q = new EnemyLine(formColumns(b.map, 1, 1, 1, 90)[0].troop.unit);
  q.alive = q.unit.size = 90;
  Object.assign(q.at, { x, z });
  return q;
}
function contact(x: number, z: number, id = 0): Contact {
  return { x, z, id, assigned: 0, routing: false, guns: false, weight: 90 };
}
describe('An opposing army with incomplete information', () => {
  it('retains an old sighting behind smoke, hears a rough direction and loses contact', () => {
    const b = rehearsal(),
      scouts = new Reconnaissance(),
      s = b.squads[0],
      f = line(b, 0, -55);
    const find = () => scouts.contacts.find((q) => q.id === s.id);
    s.at = { x: 1, z: -49 };
    scouts.observe(b, [f]);
    expect(find()).toMatchObject({ x: 1, z: -49, observed: 0 });
    // The patrol retired before the smoke cut it off from the front.
    f.at.z = -70;
    Object.assign(s.at, { x: 2, z: 3 });
    const air = b.duty!.air;
    for (let z = -36; z <= -10; z += 1) air.cloud({ x: 1, z }, true);
    air.pulse(0.25);
    b.time = 3;
    scouts.observe(b, [f]);
    expect(find()).toMatchObject({ x: 1, z: -49, estimate: true });
    s.shots++;
    b.time = 5;
    scouts.observe(b, [f]);
    expect(find()).toMatchObject({ x: 0, z: 0, estimate: true, observed: 5 });
    b.time = 24;
    scouts.observe(b, []);
    expect(find()).toBeUndefined();
    b.time = 27;
    Object.assign(f.at, { x: 4, z: 4 });
    scouts.observe(b, [f]);
    expect(find()).toMatchObject({ x: 2, z: 3, observed: 27 });
  });
  it('starts a night raid without a survey of unseen companies', () => {
    const b = new Battle(practiceField('#battle-yelnya')!);
    b.begin();
    expect(b.command!.scouts.contacts).toHaveLength(0);
    expect(b.orders!.movements!.sleeping).toBe(true);
  });
  it('waits on artillery, releases the screen after two shots and lends a rear guard', () => {
    const b = rehearsal(),
      staff = new Manoeuvres('siege'),
      foot = line(b, 10, -50),
      gun = line(b, 7, -65);
    gun.battery = true;
    const troops = [foot, gun],
      targets = [contact(4, 4)];
    staff.apply(b, troops, targets);
    expect(foot.position?.task).toBe('Await bombardment');
    gun.discharged = 2;
    b.time = 6;
    staff.apply(b, troops, targets);
    expect(foot.position).toBeUndefined();
    staff.cover(b, gun, troops);
    expect(foot.position?.task).toBe('Rear guard');
    expect(b.command!.report.screens).toBe(1);
    b.time = 21;
    staff.prune(b);
    expect(foot.position).toBeUndefined();
  });
  it('turns a demonstration around only on a real response', () => {
    const b = rehearsal(),
      staff = new Manoeuvres('feint'),
      f = line(b, 4, -60);
    f.unit.approach =
      (b.currentFront === 1 ? ((b.map + b.wave) % 2 === 0 ? 1 : -1) : b.currentFront - 1) * 36;
    const targets = [contact(0, -41), contact(9, -38, 2)];
    staff.apply(
      b,
      [f],
      targets.map((p) => ({ ...p, estimate: true })),
    );
    expect(f.position).toBeUndefined();
    staff.apply(b, [f], targets);
    expect(f.position?.task).toBe('Feigned retreat');
    expect(f.position!.z).toBeLessThan(f.at.z);
  });
  it('requires a depleted unit, pressure on both sides and no nearby relief', () => {
    const b = rehearsal(),
      staff = b.command!.manoeuvres,
      f = line(b, 0, -16);
    const others = [contact(-11, -16), contact(11, -16, 1)];
    expect(staff.trapped(f, others, [f])).toBe(false);
    f.unit.lost = 50;
    f.alive = 40;
    expect(staff.trapped(f, others, [f])).toBe(true);
    expect(staff.trapped(f, others, [f, line(b, 11, -27)])).toBe(false);
    expect(staff.trapped(f, [others[0], contact(-13, -17, 2)], [f])).toBe(false);
    others[1].estimate = true;
    expect(staff.trapped(f, others, [f])).toBe(false);
  });
  it('takes a surrounded gun section alive, leaves its pieces and grants no kill credit', () => {
    const b = rehearsal();
    const entries: Appearance[] = gunSections(b.map, 1, 3, 44).map((d, i) => ({
      ...d,
      x: i - 1,
      z: -8,
      kind: 'lost',
    }));
    b.command!.army.muster(entries);
    for (const a of entries) b['spawn'](a);
    b.squads[0].at = { x: -12, z: -8 };
    b.squads[1].at = { x: 12, z: -8 };
    b.command!.army.update(b, 0.1);
    const r = b.command!.report;
    expect(r.prisoners).toBe(3);
    expect(r.gunsLost).toBe(3);
    expect(b.guns.pieces.filter((q) => !q.spiked)).toHaveLength(3);
    expect(b.kills).toBe(0);
    b.step(0.5);
    expect(b.mobs).toHaveLength(0);
    expect(b.routed).toBe(3);
    expect(b.guns.pieces).toHaveLength(3);
    expect(b.command!.manoeuvres.whiteFlags).toHaveLength(1);
    b['finish'](true);
    expect(validate(b.c)).toBe(true);
    b.report!.command!.prisoners = -5;
    expect(validate(b.c)).toBe(false);
  });
  it('saves a withdrawing gun at the edge and abandons a threatened gun exactly once', () => {
    const b = rehearsal();
    const q = gunSections(b.map, 1, 2, 20);
    for (const [i, d] of q.entries()) {
      d.troop.unit.retreat = true;
      b['spawn']({ ...d, kind: 'lost', x: 0, z: i ? -10 : arena(b.map).front - 2 });
    }
    Object.assign(b.squads[0].men[0], { x: 1, z: -9 });
    b.step(0.2);
    expect(b.command!.report).toMatchObject({ gunsLost: 1, gunsSaved: 1 });
    expect(b.guns.pieces).toHaveLength(1);
    expect(b.mobs[0].troop?.role).toBe('line');
    b.command!.leaveGun(b.mobs[0]);
    expect(b.guns.pieces).toHaveLength(1);
  });
});
