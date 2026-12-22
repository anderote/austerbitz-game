import { describe, expect, it, vi } from 'vitest';
import { Battle } from './battle';
import { deployLine } from './deployment';
import { continental } from './itinerary';
import { newMarch, oldForts } from './regiment';
import { bankWidth, brook, fieldIndex, water } from './world';

function fight(name: string) {
  const c = newMarch(177, 'regular', true, 'europe');
  c.night = continental.fields.findIndex((f) => f.name === name) + 1;
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  return b;
}
describe('The Adda', () => {
  it('requires a real bridge all the way to the far bank and counts the crews in the rear guard', () => {
    const b = fight('Lodi');
    expect(b.plan.waveCounts).toHaveLength(2);
    expect(b.plan.regiments).toEqual(b.plan.waveCounts);
    expect(b.pending + b.mobs.length).toBe(b.waveSize);
    const z = brook(0, b.map);
    expect(bankWidth[b.map]).toBeGreaterThan(12);
    for (let dz = -12; dz <= 12; dz += 0.5) {
      expect(water(0, z + dz, b.map)).toBe(false);
      expect(b.roads.solid({ x: 0, z: z + dz })).toBe(false);
      expect(water(8, z + dz, b.map)).toBe(true);
      expect(b.roads.solid({ x: 8, z: z + dz })).toBe(true);
    }
    expect(b.roads.clear({ x: 0, z: -10 }, { x: 0, z: -53 })).toBe(true);
    expect(b.roads.clear({ x: 8, z: -10 }, { x: 8, z: -53 })).toBe(false);
  });
  it('fires down the bridge, wheels the guns towards the ford and commits the reserve on the ground', () => {
    const b = fight('Lodi'),
      o = b.orders!;
    expect(b.move(0, { ...b.squads[0].order, x: -8, z: -11 })).toBe(true);
    expect(b.move(6, { ...b.squads[6].order, ...o.sites.ford })).toBe(true);
    b.step(4);
    const guns = b.mobs.filter((m) => m.troop?.role === 'crew');
    expect(guns).toHaveLength(4);
    const section = guns[0].troop!.unit;
    const relief = b.mobs.find((m) => m.troop?.unit.post?.z === -119)!.troop!.unit;
    expect(section.avenue).toEqual(o.sites.span);
    const old = guns.map((g) => g.x);
    b.step(10);
    expect(relief.drill!.at.z).toBeGreaterThan(-116);
    expect(relief.drill!.at.z).toBeLessThan(-87);
    b.step(7);
    expect(guns.some((m) => m.troop!.salvos > 0)).toBe(true);
    expect(section.avenue).toBeUndefined();
    expect(guns.some((g, i) => g.x < old[i] - 3)).toBe(true);
    expect(o.index).toBe(1);
    expect(o.sites.seat).toEqual(o.sites.ford);
    expect(relief.post).toEqual(o.sites.far);
    expect(relief.drill!.at.z).toBeGreaterThan(-80);
  });
});

describe('Zaragoza', () => {
  it('uses real defenders from the garrison and lets bombardment clear the wall and the windows', () => {
    const b = fight('Zaragoza');
    const gate = b.engineering.gate!;
    expect(b.roads.solid(gate)).toBe(true);
    b.step(0.75);
    const houses = b.orders!.actionPlan!.houses!;
    expect(houses).toHaveLength(6);
    const screens = b.mobs.filter((m) => m.troop?.loophole);
    expect(screens.length).toBeGreaterThan(60);
    expect(b.mobs.length + b.pending).toBe(b.waveSize);
    const m = screens.find((m) => m.troop!.loophole!.lift > 1)!;
    const f = m.troop!.loophole!.house;
    expect(m.lift).toBeGreaterThan(1);
    expect(b.roads.solid(f)).toBe(true);
    b.engineering.bombard(f, 1.25, 200);
    b.engineering.bombard(f, 1.25, 200);
    expect(b.ruins.has(f)).toBe(true);
    b.step(0.15);
    expect(b.roads.solid(f)).toBe(false);
    expect(m.troop!.loophole).toBeUndefined();
    expect(m.lift).toBe(0);
    expect(b.orders!.index).toBe(0);
    b.engineering.bombard(gate, 1.5, 64);
    b.engineering.bombard(gate, 1.5, 64);
    b.step(0.25);
    expect(b.orders!.index).toBe(1);
    expect(b.roads.solid(gate)).toBe(false);
  });
  it.each([0, 1])('requires a halt on the chosen route (%i) and moves the front along the Coso', (east) => {
    const b = fight('Zaragoza'),
      o = b.orders!;
    b.step(0.5);
    const garrison = b.mobs.find((m) => m.troop?.unit.post?.x === 62)!.troop!.unit;
    b.mobs.length = 0;
    b.wave = b.plan.waveCounts.length;
    b.engineering.breach();
    o.update(0.25);
    const s = b.squads[0];
    const m = o.marks[east];
    s.at = { x: m.x, z: m.z };
    for (const man of s.men) Object.assign(man, { x: m.x, z: m.z, moving: false });
    o.update(10);
    expect(o.index).toBe(1);
    Object.assign(s.order, s.at);
    o.update(8.1);
    expect(o.index).toBe(2);
    expect(o.marks[0].x).toBe(east ? 68 : -11);
    expect(garrison.retreat).toBe(!!east);
    expect(b.ruins.size).toBe(east ? 0 : 1);
  });
});

describe('Austerlitz', () => {
  it('moves the Allied columns in the mist and keeps the Russian Guard on the reverse slope until called', () => {
    const b = fight('Austerlitz'),
      o = b.orders!;
    const lines = Array.from(new Set(b['spawns'].map((a) => a.troop?.unit))).filter((u) => u?.post);
    const foot = lines.find((u) => u!.post!.x === 18)!;
    const guard = lines.find((u) => u!.post!.z === -172)!;
    expect(lines.find((u) => u!.post === o.sites.gate)?.rival).toBe('Austrian');
    expect(guard.guard).toBe(true);
    expect(guard.rival).toBe('Russian');
    b.step(1);
    expect(foot.drill!.at.z).toBeLessThan(-116);
    expect(guard.drill!.at.z).toBeLessThan(-166);
    b.time = 27;
    o.actionPlan!.update();
    expect(foot.post!.x).toBeGreaterThan(95);
    expect(guard.post!.z).toBe(-172);
    b.step(1.7);
    expect(foot.drill!.at.x).toBeGreaterThan(20);
    expect(guard.drill!.at.z).toBeLessThan(-166);
    b.time = 61;
    b.weather.mist = 0.32;
    o.actionPlan!.update();
    expect(guard.post).toBe(o.sites.upper);
    expect(guard.drill!.at.z).toBeLessThan(-166);
    b.step(2.6);
    expect(guard.drill!.at.z).toBeGreaterThan(-168);
    expect(b.wave).toBe(1);
  });
  it('only commits to one crossing, even when two detachments arrive together', () => {
    const b = fight('Austerlitz'),
      o = b.orders!;
    for (const [i, site] of [o.sites.east, o.sites.gate, o.sites.upper].entries()) {
      const s = b.squads[i];
      Object.assign(s.at, site);
      Object.assign(s.order, site);
      for (const man of s.men) Object.assign(man, { ...site, moving: false });
    }
    o.update(7.2);
    expect(o.sites.seat).toEqual(o.sites.east);
    expect(o.index).toBe(1);
    o.update(8.1);
    expect(o.index).toBe(2);
    expect(o.marks.map((p) => p.x)).toEqual([o.sites.crest.x, o.sites.east.x]);
    for (const man of b.squads[0].men) man.z = 4;
    o.update(44);
    expect(o.complete).toBe(false);
    for (const man of b.squads[0].men) man.z = o.sites.east.z;
    o.update(40.1);
    expect(o.complete).toBe(true);
  });
});

describe('Waterloo', () => {
  it('musters the farm garrisons, a cavalry counterattack and two eastern echelons from the opening rolls', () => {
    const b = fight('Waterloo'),
      o = b.orders!;
    const queue = b['spawns'];
    expect(b.pending + b.mobs.length).toBe(b.waveSize);
    expect(o.actionPlan!.houses).toHaveLength(6);
    expect(queue.filter((a) => a.troop?.loophole).length).toBeGreaterThanOrEqual(36);
    const eastern = queue.filter((a) => a.troop?.unit.rival === 'Prussian');
    const horse = eastern.filter((a) => a.troop!.unit.cavalry);
    const infantry = eastern.filter((a) => !a.troop!.unit.cavalry);
    expect(horse).toHaveLength(48);
    expect(infantry.length).toBeGreaterThan(200);
    expect(eastern.every((a) => a.x > 370 && a.z < -40)).toBe(true);
    expect(horse.at(-1)!.time).toBeLessThan(infantry[0].time);
    const british = queue.filter((a) => a.troop?.unit.rival === 'British' && !a.troop.unit.flankGuard && a.troop.unit.cavalry);
    expect(british).toHaveLength(96);
    expect(british.every((a) => a.z <= -134 && a.time === 0)).toBe(true);
    const cavalry = british[0].troop!.unit;
    const at = { ...cavalry.post! };
    o.actionPlan!.update();
    expect(cavalry.post).toEqual(at);
    const scouts = b.command!.scouts;
    const report = vi
      .spyOn(scouts, 'contacts', 'get')
      .mockReturnValue([{ x: 9, z: -79, routing: false, id: 2, weight: 100, assigned: 0, guns: false }]);
    o.actionPlan!.update();
    expect(cavalry.post).toEqual({ x: 9, z: -79 });
    expect(british[0].z).toBeLessThan(-130);
    report.mockRestore();
    expect(b.pending + b.mobs.length).toBe(b.waveSize);
    expect(o.sites.gate.x).toBeGreaterThan(125);
    expect(o.sites.road.z).toBeLessThan(-108);
  });
});
