import { describe, it, expect } from 'vitest';
import { battery } from './units';
import { Battle } from './battle';
import { practiceField } from './scenarios';
import { country } from './geography';
import { water, type Point } from './world';

function drill(slug: string, post = 0) {
  const b = new Battle(practiceField('#battle-' + slug)!);
  expect(b.orders!.pick(post)).toBe(true);
  expect(b.begin()).toBe(true);
  return b;
}
function place(b: Battle, index: number, at: Point) {
  const s = b.squads[index];
  Object.assign(s.at, { x: at.x, z: at.z });
  Object.assign(s.order, { x: at.x, z: at.z });
  for (const p of s.men) {
    p.x = at.x;
    p.z = at.z;
    p.moving = false;
  }
}

describe('From the northern batteries to the Grand Harbour', () => {
  it.each([0, 1])('lets the council hand over the keys without a shot at gate %s', (post) => {
    const b = drill('mdina', post),
      o = b.orders!,
      initial = b.fit;
    const lots = country(b.map).features;
    expect(lots.filter((q) => q.finish === 'archLeft' || q.finish === 'archRight')).toHaveLength(4);
    expect(lots.filter((q) => q.finish === 'duomo')).toHaveLength(1);
    expect(b.plan.waveCounts).toHaveLength(1);
    for (const x of [-37, 16]) expect(b.roads.clear({ x, z: -65 }, { x, z: -79 })).toBe(true);
    expect(b.ceasefire).toBe(true);
    b.step(0.45);
    expect(b.mobs.length).toBeGreaterThan(6);
    expect(b.mark(0, b.mobs[0])).toBe(false);
    expect(b.pyres.orderAt(o.sites.gate, b.squads)).toContain('Hold fire');
    const gun = b.squads.find((s) => s.men.length && battery(b.c.companies[s.id].arm))!;
    expect(b.attackGround(gun.id, { x: gun.at.x, z: gun.at.z - 11 })).toBe(false);
    place(b, 0, o.sites.seat);
    o.update(6);
    expect(o.decision).toBe(true);
    expect(o.respond(true)).toBe(true);
    expect(o.respond(false)).toBe(false);
    expect(b.joined).toBe(0);
    expect(b.ceasefire).toBe(true);
    expect(b.mobs.every((m) => m.troop?.unit.retreat)).toBe(true);
    expect(b.canConclude).toBe(false);
    place(b, 1, o.sites.upper);
    o.update(12);
    expect(o.rearGuard?.party?.id).toBe(1);
    place(b, 0, o.sites.line);
    o.update(5);
    expect(o.complete).toBe(false);
    place(b, 1, o.sites.line);
    o.update(5);
    expect(b.fit).toBe(initial);
    expect(o.result()?.pact).toBe(true);
    expect(b.conclude()).toBe(true);
  });
  it('keeps both batteries in play if the guns are demanded', () => {
    const b = drill('mdina'),
      o = b.orders!;
    b.step(0.45);
    place(b, 1, o.sites.seat);
    o.update(6);
    expect(o.respond(false)).toBe(true);
    expect(b.ceasefire).toBe(false);
    expect(o.protectedCity).toBe(false);
    const guns = b.mobs.filter((m) => m.troop?.role === 'crew' && !m.troop.unit.retreat);
    expect(guns).toHaveLength(2);
    expect(guns.map((m) => m.troop!.unit.post?.x).sort((a, b) => a! - b!)).toEqual([-37, 16]);
    expect(o.index).toBe(1);
  });
  it('breaks the militia only if a living company cuts the road in time', () => {
    for (const cut of [true, false]) {
      const b = drill('madliena'),
        o = b.orders!;
      if (cut) place(b, 1, o.sites.east);
      place(b, 0, o.sites.west);
      o.update(8);
      expect(o.index).toBe(1);
      expect(!!o.actionPlan!.replyAfter).toBe(cut);
      expect(o.actionPlan!.contact).toContain(cut ? 'scattering' : 'Fresh militia');
    }
  });
  it('leaves a dry causeway between two creeks, with the Lazaretto outside the fort', () => {
    const b = drill('manoel'),
      f = country(b.map).features;
    expect(f.filter((x) => x.finish === 'bastion')).toHaveLength(4);
    expect(f.some((x) => x.finish === 'palace' && x.x > 40)).toBe(true);
    for (let z = -30; z >= -52; z -= 1) {
      expect(b.roads.solid({ x: 0, z })).toBe(false);
      for (const x of [-18, 18]) {
        expect(water(x, z, b.map)).toBe(true);
        expect(b.roads.solid({ x, z })).toBe(true);
      }
    }
  });
  it('gives the three captured standards to the company at the ridge', () => {
    const b = drill('st-pauls'),
      o = b.orders!;
    place(b, 0, o.sites.orchard);
    place(b, 1, o.sites.gate);
    o.update(8);
    place(b, 2, o.sites.crest);
    o.update(8);
    expect(o.rearGuard?.party?.id).toBe(2);
    b.squads[2].fleeing = true;
    o.update(0.1);
    expect(o.marks[0].name).toBe('Maltese standards');
    place(b, 1, o.marks[0]);
    o.update(3.2);
    expect(o.rearGuard?.party?.id).toBe(1);
    place(b, 1, o.marks[0]);
    o.update(6);
    expect(o.complete).toBe(true);
  });
});
