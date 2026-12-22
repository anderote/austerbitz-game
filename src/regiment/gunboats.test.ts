import { it, expect, describe } from 'vitest';
import { Battle, STEP } from './battle';
import { practiceField } from './scenarios';
import { dist2, water, pace } from './world';
import { country } from './geography';
import { Nile } from './nile';
import { GunboatView } from './gunboat-view';
import * as T from 'three';

function drill() {
  const b = new Battle(practiceField('#battle-shubra-khit')!);
  const o = b.orders!,
    n = o.actionPlan as Nile;
  return { b, o, n, f: n.fleet };
}
describe('Perrée on the Nile', () => {
  it('keeps the launches in the channel and the support wing inland', () => {
    const { b, f } = drill();
    expect(country(b.map)!.features.filter((p) => p.finish === 'lift' || p.finish === 'mosque')).toHaveLength(
      2,
    );
    expect(b.plan.wings.every((x) => x > 0)).toBe(true);
    expect(pace(-25, -72, b.map)).toBeLessThan(1);
    let margin = Infinity;
    let clear = true;
    for (let t = 0; t < 106; t += 0.0625) {
      for (const p of f.boats) p.sail(t);
      for (const p of f.boats) {
        if (p.passed) continue;
        if (!water(p.x, p.z, b.map, -6)) clear = false;
        for (const q of f.boats) if (q !== p && !q.passed) margin = Math.min(margin, dist2(p, q));
      }
    }
    expect(clear).toBe(true);
    expect(margin).toBeGreaterThan(13 ** 2);
    expect(f.return).toEqual({ saved: 2, total: 2 });
  });
  it('resolves a shell against the actual hull and allegiance, including between launches', () => {
    const { b, o, f } = drill();
    b.begin();
    b.time = 45;
    f.update();
    const [a, c, d] = f.boats;
    expect(f.hit(a, 3, 18, true)).toBe(false);
    expect(f.hit(d, 3, 10, false)).toBe(false);
    expect(f.hit({ x: (a.x + c.x) * 0.5, z: (a.z + c.z) * 0.5 }, 3.2, 18, false)).toBe(false);
    expect(f.hit(d, 3, 13, true)).toBe(true);
    expect(d.hull).toBeLessThan(100);
    expect(f.hit(a, 3, 90, false)).toBe(true);
    expect(a.hull).toBe(0);
    const x = a.x;
    b.time = 65;
    f.update();
    expect(a.x).toBe(x);
    expect(f.hit(c, 3, 90, false)).toBe(true);
    expect(f.hit(c, 3, 90, false)).toBe(false);
    o.update(0.5);
    expect(o.failed).toContain('Both launches lost');
    expect(o.canExtract).toBe(false);
    expect(o.result()?.boats).toEqual({ saved: 0, total: 2 });
  });
  it('keeps the landing in play until the last surviving launch clears the guns', () => {
    const { b, o, n, f } = drill();
    b.begin();
    o.index = 2;
    b.time = 99;
    f.update();
    expect(n.delay).toContain('6 s');
    expect(o.result()?.boats?.saved).toBe(1);
    b.time = 105;
    f.update();
    expect(n.delay).toBeUndefined();
    expect(o.result()?.boats?.saved).toBe(2);
  });
  it('fires actual shells on both sides and leaves no geometry after the battle', () => {
    const { b, f } = drill();
    b.begin();
    b.time = 42;
    f.update();
    expect(b.incoming.some((q) => q.picket)).toBe(true);
    expect(b.incoming.some((q) => !q.picket)).toBe(true);
    for (let j = 0; j < 120; j++) b['enemyShots'](STEP);
    expect(f.boats.some((h) => h.hull < 100)).toBe(true);
    const view = new GunboatView(),
      scene = new T.Scene(),
      material = new T.MeshBasicMaterial();
    view.update(scene, material, f, b.time);
    let freed = 0;
    for (const boat of scene.children) (boat as T.Mesh).geometry.addEventListener('dispose', () => freed++);
    view.update(scene, material, f, b.time + 1);
    expect(scene.children.length).toBe(3);
    view.update(scene, material, undefined, 0);
    expect(scene.children).toHaveLength(0);
    expect(freed).toBe(3);
    material.dispose();
  });
});

describe('Alexandria embarkation', () => {
  function port(post: number, accept: boolean) {
    const b = new Battle(practiceField('#battle-alexandria-evacuation')!);
    const o = b.orders!,
      f = o.actionPlan!.fleet!;
    o.pick(post);
    b.state = 'fight';
    b.wave = 1;
    o.begin();
    const halt = () => {
      const { x, z } = o.marks[0],
        s = b.squads[0];
      s.at = { x, z };
      s.order = { ...s.order, x, z };
      for (const p of s.men) Object.assign(p, { x, z, moving: false });
    };
    const tick = () => {
      b.time += 0.25;
      o.update(0.25);
    };
    expect(o.underFlag).toBe(true);
    const cart = o.traffic.find((p) => p.cargo === 'train')!;
    expect(cart.approaching).toBe(true);
    expect(cart.z).toBeCloseTo(b.roads.bounds.rear);
    halt();
    for (let i = 0; i < 27; i++) tick();
    expect(o.respond(accept)).toBe(true);
    expect(o.parties).toContain(cart);
    halt();
    return { b, o, f, tick };
  }
  it.each([0, 1, 2])('boards the chosen party first and counts only boats clear of the port %i', (post) => {
    const { b, o, f, tick } = port(post, true);
    expect(b.ceasefire).toBe(true);
    const first = o.parties[0];
    for (let t = 0; t < 400 && !first.aboard; t++) tick();
    expect(first.cargo).toBe(['wounded', 'flag', 'train'][post]);
    expect(first.aboard?.berth).toBe(first.cargo);
    expect(first.safe).toBe(false);
    expect(first.present).toBe(false);
    expect(f.boats.filter((h) => !!h.boarding)).toHaveLength(1);
    expect(f.hit(first.aboard!, 2, 120, false)).toBe(false);
    for (let t = 0; t < 640 && !o.complete; t++) {
      tick();
      for (const h of f.boats) if (!h.passed && !water(h.x, h.z, b.map)) throw Error('Ship ran aground');
    }
    expect(f.return).toEqual({ total: 3, saved: 3 });
    expect(o.escorts).toBe(3);
    expect(o.complete).toBe(true);
  });
  it('loses the standard when the carrying boat is sunk, even with two survivors', () => {
    const { o, f, tick } = port(1, false);
    const flag = o.parties[0];
    for (let t = 0; t < 400 && !flag.aboard; t++) tick();
    expect(f.hit(flag.aboard!, 3, 120, false)).toBe(true);
    tick();
    expect(flag.survivors).toBe(0);
    expect(flag.safe).toBe(false);
    for (let t = 0; t < 600 && !o.failed; t++) tick();
    expect(o.failed).toContain('lost');
    expect(f.return).toEqual({ total: 3, saved: 2 });
    expect(o.complete).toBe(false);
  });
});
