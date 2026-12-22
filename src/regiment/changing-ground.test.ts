import { expect, it } from 'vitest';
import { Battle } from './battle';
import type { Incoming } from './flight';
import { newGrand } from './regiment';
import { practiceField } from './scenarios';

function field(name?: string) {
  const b = new Battle(name ? practiceField('#battle-' + name)! : newGrand(7712));
  b.plan.weather = 'Rain';
  b.begin();
  b.mobs.length = 0;
  b['spawns'].length = 0;
  b.countdown = 200;
  return b;
}
function caisson() {
  const b = field();
  const s = b.squads[1];
  s.kit.ammo = 0;
  b.step(0.33);
  const d = b.duty!,
    cart = d.travelling(s.id)!;
  const p = cart.ride;
  const shot: Incoming = {
    x: p.x,
    z: p.z,
    y: 0,
    from: p,
    end: p,
    startY: 2,
    endY: 0,
    target: -1,
    duration: 1,
    t: 1,
    size: 3.4,
    power: 15.8,
    undead: false,
  };
  return { b, d, s, cart, p, shot };
}
it('deepens wheel ruts on the approach to Moscow and limits wear on paved streets', () => {
  const b = field('moscow');
  const air = b.duty!.air;
  const road = { x: -1.875, z: -32.875 },
    street = { x: -49.125, z: -129.625 };
  expect(air.haul(road)).toBe(air.haul(street));
  for (let i = 0; i < 18; i++) {
    air.wheel(road);
    air.wheel(street);
  }
  expect(air.haul(road)).toBeLessThan(air.haul(street) * 0.62);
  expect(air.haul(road)).toBeLessThan(air.stride(road, true));
  expect(air.stride(road, true)).toBeLessThan(air.stride(road));
  expect(air.stride(street)).toBeGreaterThan(0.9);
});
it('retains smoke longer in the defile at Maloyaroslavets than on open ground', () => {
  const air = field('maloyaroslavets').duty!.air;
  const low = { x: -2.625, z: -104.625 },
    open = { x: -4.875, z: -1.125 };
  air.cloud(low, true);
  air.cloud(open, true);
  for (let i = 0; i < 8; i++) air.pulse(0.25);
  expect(air.density(low)).toBeGreaterThan(air.density(open) * 2.25);
  for (let i = 0; i < 100; i++) air.pulse(0.25);
  expect(air.haze).toHaveLength(0);
  expect(air.density(low)).toBe(0);
});
it('burns a loaded wagon after an enemy shell, with time to clear the blast and no duplicate salvage', () => {
  const { b, d, p, cart, s, shot } = caisson();
  const before = d.teams;
  b['incomingBurst'](shot);
  expect(cart.fuse).toBeCloseTo(b.time + 3.5);
  const original = { x: p.x, z: p.z };
  b.effects.length = 0;
  b.step(3.2);
  expect(cart.ride).toMatchObject(original);
  expect(d.teams).toBe(before);
  expect(d.delivered).toBe(0);
  const soldier = s.men[0];
  Object.assign(soldier, original);
  b.friends.update(b.men, b.allies);
  const health = soldier.hp;
  b.time += 0.4;
  d.update(0.05);
  expect(d.teams).toBe(before - 1);
  expect(d.lost).toBe(1);
  expect(soldier.hp).toBeLessThan(health);
  expect(d.drops.filter((q) => q.name === 'Lost wagon')).toHaveLength(0);
  expect(b.effects.filter((e) => e.kind === 'burst' && e.size === 6.5)).toHaveLength(1);
  expect(d.carts).not.toContain(cart);
});
it('keeps friendly shells and torches from setting off wagons and never detonates empties', () => {
  const { b, cart, s, shot } = caisson();
  b['incomingBurst']({ ...shot, picket: true });
  b['incomingBurst']({ ...shot, wing: 1 });
  b.scorch(() => s.men[0]);
  expect(cart.health).toBe(100);
  expect(cart.fuse).toBeUndefined();
  cart.load = false;
  b.scorch(() => true);
  b['incomingBurst'](shot);
  expect(cart.fuse).toBeUndefined();
});
it('allows a real ground fire to reach the limber without resetting the countdown', () => {
  const { b, cart } = caisson();
  b.scorch((p) => p === cart.ride);
  const t = cart.fuse;
  expect(t).toBeGreaterThan(b.time);
  b.time += 1;
  b.scorch((p) => p === cart.ride);
  expect(cart.fuse).toBe(t);
});
