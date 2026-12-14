import { isPost } from './defences';
import { purchase } from './baggage';
import { describe, it, expect } from 'vitest';
import { Battle, STEP, movement, protection, recovery } from './battle';
import { strength, freePlaces, newMarch, validate } from './regiment';
import { branches } from './growth';
function deplete() {
  const c = newMarch(12),
    b = new Battle(c),
    s = b.squads[0];
  b.begin();
  for (const p of s.men.slice(4)) b['hurtMan'](p, 10000);
  b.step(STEP);
  s.morale = 80;
  s.routing = 0;
  return { c, b, s };
}
describe('Field replacement and refit', () => {
  it('frees only the dead’s places immediately, even before the dispatch', () => {
    const { c, b, s } = deplete();
    expect(s.men).toHaveLength(4);
    expect(b.hurt.length + b.lost.length).toBe(116);
    expect(strength(c, 0)).toBe(4 + b.hurt.length);
    expect(freePlaces(c)).toBe(177 + b.lost.length);
    const money = c.stores;
    expect(b.hire(0, 'reinforce')).toBe(0);
    expect(s.men).toHaveLength(16);
    expect(c.stores).toBe(money - 12);
  });
  it('a four-man detachment returns to the tent, heals, and receives only its vacancies without double billing', () => {
    const { c, b, s } = deplete();
    b['spawns'].length = 0;
    b['spawnIndex'] = 0;
    b.mobs.length = 0;
    b.countdown = 300;
    const money = c.stores;
    const p = s.men[0];
    p.hp = p.max / 3;
    expect(b.refit(0)).toBe(true);
    b.step(1);
    expect(b.reserves).toBe(120);
    let arrived = false;
    for (let i = 0; i < 45 && s.refit; i++) {
      b.step(0.96);
      arrived ||= b.resting(s);
    }
    expect(arrived).toBe(true);
    expect(s.order).toEqual(c.companies[0].order);
    expect(s.refit).toBeUndefined();
    expect(s.men.length).toBeGreaterThanOrEqual(40);
    expect(p.hp).toBeCloseTo(p.max);
    expect(s.men.filter((m) => m.man.xp === 0).length).toBeGreaterThan(32);
    expect(b.reserves + s.men.length).toBe(124);
    expect(c.stores).toBe(money + b.bounty);
    expect(b.spent).toBe(0);
    expect(strength(c, 0)).toBeLessThanOrEqual(120);
    expect(validate(c)).toBe(true);
  });
  it('combines the strengthened heroics with the three full branches', () => {
    const c = newMarch(29);
    c.roster[0].kills = 2000;
    const b = new Battle(c),
      s = b.squads[0];
    const prev = movement(c, s),
      before = s.reach,
      saved = recovery(c, s),
      taken = protection(c, s);
    for (const v of branches) for (const key of v.nodes) expect(b.trainCompany(0, key)).toBe(true);
    expect(s.reach).toBeCloseTo(before + 3);
    expect(movement(c, s)).toBeCloseTo(prev * 1.24);
    expect(protection(c, s)).toBeCloseTo(taken * 0.78);
    expect(recovery(c, s)).toBeCloseTo(Math.min(0.94, saved + 0.14));
    expect(b.trainCompany(0, 'renewal')).toBe(true);
    b.begin();
    s.morale = 10;
    const p = s.men[0];
    p.hp = p.max * 0.1;
    expect(b.focus(0)).toBe(true);
    expect([s.focus, s.surge, s.morale]).toEqual([14, 11, 93]);
    expect(p.hp / p.max).toBeCloseTo(0.9);
  });
});

describe('Return from the medical tent', () => {
  function garrison() {
    const c = newMarch(10),
      b = new Battle(c),
      s = b.squads[1],
      w = c.works.find(isPost)!;
    b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
    expect(b.occupy(s.id, w)).toBe('');
    const home = { ...s.order };
    b.begin();
    b.countdown = 250;
    b.reserves = 0;
    const p = s.men[20];
    p.hp = p.max * 0.4;
    expect(b.refit(s.id)).toBe(true);
    expect(s.refit?.home).toEqual(home);
    return { c, b, s, w, p, home };
  }
  it('walks home and actually remans the firing steps after healing with empty reserves', () => {
    const { b, s, w, p, home } = garrison();
    let arrived = false;
    for (let i = 0; i < 115 && s.refit; i++) {
      b.step(0.5);
      arrived ||= b.resting(s);
    }
    expect(arrived).toBe(true);
    expect(p.hp).toBeCloseTo(p.max);
    expect(s.order).toEqual(home);
    expect(p.path.length || p.moving || b.nearWard(p)).toBeTruthy();
    b.step(35);
    expect(s.position).toBe(w);
    expect(s.men.filter((m) => m.lift).length).toBeGreaterThanOrEqual(6);
  });
  it('stays at the medical tent if another company takes the post', () => {
    const { b, w, s } = garrison();
    expect(b.occupy(0, w)).toBe('');
    b.step(46);
    expect(b.tenant(w)?.id).toBe(0);
    expect(s.refit).toBeUndefined();
    expect(b.resting(s)).toBe(true);
  });
  it('preserves an overriding move and never issues a late return', () => {
    const { b, s } = garrison();
    const onward = { x: -15, z: 3, angle: 0.06, files: 30 };
    expect(b.move(s.id, onward)).toBe(true);
    b.step(31);
    expect(s.order).toEqual(onward);
    expect(s.refit).toBeUndefined();
  });
  it('finishes healing before executing a queued order', () => {
    const { b, s, p } = garrison();
    const onward = { x: -15, z: 3, angle: 0.06, files: 30 };
    expect(b.move(s.id, onward, true)).toBe(true);
    b.step(3);
    expect(s.queue).toHaveLength(1);
    b.step(43);
    expect(s.order).toEqual(onward);
    expect(s.refit).toBeUndefined();
    expect(p.hp).toBeCloseTo(p.max);
  });
  it('remembers the home post if the battle ends during treatment', () => {
    const { c, b, s, home } = garrison();
    b['finish'](true);
    expect(c.companies[s.id].order).toEqual(home);
  });
});

describe('Rotating the line through the medical tent', () => {
  function setup(upgrade = false) {
    const c = newMarch(31);
    if (upgrade) {
      c.baggage!.supplies = 100;
      expect(purchase(c, 'ward')).toBe(true);
    }
    const b = new Battle(c);
    b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
    b.begin();
    b.countdown = 300;
    const group = b.squads.slice(0, 5);
    const posts = group.map((s) => ({ ...s.order }));
    expect(b.sendToWard(group.map((s) => s.id))).toBe(0);
    for (const s of group.slice(0, 4)) s.men[0].hp *= 0.9 - s.id * 0.2;
    expect(b.sendToWard(group.map((s) => s.id))).toBe(4);
    return { b, c, group, posts };
  }
  it('keeps fit units on the line and sends the most injured first', () => {
    const { b, group, posts } = setup();
    expect(group.filter((s) => s.refit).map((s) => s.id)).toEqual([3]);
    expect([...b.wardQueue.keys()]).toEqual([2, 1, 0]);
    expect(group[4].order).toEqual(posts[4]);
    expect(group[4].refit).toBeUndefined();
    expect(b.halt(2)).toBe(true);
    const order = { ...posts[1], z: posts[1].z + 6 };
    expect(b.move(1, order)).toBe(true);
    expect([...b.wardQueue.keys()]).toEqual([0]);
    b.step(55);
    expect(group[1].order).toEqual(order);
    expect(group[2].refit).toBeUndefined();
    expect(group[3].order).toEqual(posts[3]);
  });
  it('opens a second place with the first hospital upgrade and returns everyone to post', () => {
    const { b, group, posts, c } = setup(true);
    const active = () => group.filter((s) => s.refit);
    expect(active().map((s) => s.id)).toEqual([2, 3]);
    expect(Math.abs(group[2].order.x - group[3].order.x)).toBeGreaterThanOrEqual(19);
    const visited = new Set<number>();
    for (let i = 0; i < 120 && (active().length || b.wardQueue.size); i++) {
      for (const s of active()) if (b.resting(s)) visited.add(s.id);
      expect(active().length).toBeLessThanOrEqual(2);
      b.step(0.75);
    }
    expect([...visited].sort()).toEqual([0, 1, 2, 3]);
    expect(b.wardQueue.size).toBe(0);
    expect(active()).toHaveLength(0);
    expect(group.map((s) => s.order)).toEqual(posts);
    for (const s of group) expect(s.men[0].hp).toBeCloseTo(s.men[0].max);
    expect(validate(c)).toBe(true);
  });
  it('cancels the waiting list if the hospital is lost', () => {
    const { b, group, posts, c } = setup();
    c.baggage!.condition.ward = 0;
    b.step(0.5);
    expect(b.wardQueue.size).toBe(0);
    expect(group.some((s) => s.refit)).toBe(false);
    expect(group.map((s) => s.order)).toEqual(posts);
  });
});
