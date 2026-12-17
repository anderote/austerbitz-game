import { describe, expect, it } from 'vitest';
import { Battle, STEP } from './battle';
import { contactFraction } from './close-order';
import { formColumns } from './columns';
import { newExpedition } from './regiment';

function clash(rider: boolean, enemy: 'line' | 'horse' | 'lost') {
  const b = new Battle(newExpedition(23));
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 200;
  for (const unit of b.squads) b.setFire(unit.id, 'hold');
  const s = b.squads.find(
    (q) => q.men.length && (rider ? b.c.companies[q.id].arm === 'hussar' : q.men.some((p) => p.ranged)),
  )!;
  const p = s.men.find((p) => rider || p.ranged)!;
  Object.assign(p, { x: 0, z: -10, face: 0, path: [], goal: { x: 0, z: -20 }, hp: 100 });
  const troop = formColumns(b.map, 2, 3, 1, 320).find((a) => a.troop.role === enemy)?.troop;
  b['spawn']({ x: 0, z: -15, goal: 0, time: 0, kind: 'lost', troop });
  const m = b.mobs.at(-1)!;
  Object.assign(m, { health: 100, bridge: undefined });
  return { b, s, p, m };
}

describe('Melee lines', () => {
  it('raises a crowd with debris but without playing a collapse for each body', () => {
    const { b } = clash(false, 'lost');
    const start = b.effects.length;
    for (let i = 0; i < 24; i++) b.revenant({ x: i, z: -15 }, 'lost', 0);
    const debris = b.effects.slice(start).filter(e => e.kind === 'break');
    expect(debris).toHaveLength(24);
    expect(debris.every(e => e.silent)).toBe(true);
  });
  it('keeps ranged impacts audible on the same zombie', () => {
    const { b, m, p } = clash(false, 'lost');
    b['meleeHit'](m, 0.2, p);
    b['damageMob'](m, 0.2, p);
    expect(b.effects.filter(e => e.kind === 'hit').map(e => !!e.silent)).toEqual([true, false]);
  });
  it.each([
    [false, 'line', 1.02],
    [false, 'horse', 1.3],
    [true, 'line', 1.3],
    [true, 'horse', 1.58],
    [false, 'lost', 1.02],
    [true, 'lost', 1.3],
  ] as const)('holds a living opponent in front, mounted=%s against %s', (rider, enemy, gap) => {
    const { b, p, m } = clash(rider, enemy);
    for (let i = 0; i < 72; i++) {
      b.step(STEP);
      expect(p.z).toBeGreaterThan(m.z);
      expect(Math.hypot(m.x - p.x, m.z - p.z)).toBeGreaterThanOrEqual(gap - 1e-6);
    }
    const contacts = b.effects.filter(e => e.kind === 'hit' || e.kind === 'clash');
    expect(contacts.length).toBeGreaterThan(0);
    expect(contacts.every(e => !!e.silent === (enemy === 'lost'))).toBe(true);
    expect(p.hp).toBeLessThan(100);
    expect(m.health).toBeLessThan(100);
    expect(p.moving).toBe(false);
    if (rider) expect(p.gallop).toBe(0);
    const stopped = p.z;
    m.health = 0;
    b.step(0.5);
    expect(p.z).toBeLessThan(stopped - 0.5);
  });

  it('checks the whole step while leaving withdrawal and tangent motion free', () => {
    const p = { x: 0, z: 0 },
      other = { x: 0, z: 2 };
    expect(contactFraction(p, 0, 5, other, 1)).toBeCloseTo(0.2);
    p.z = 1;
    expect(contactFraction(p, 2, 0, other, 1)).toBe(1);
    expect(contactFraction(p, 0, -1, other, 1)).toBe(1);
    p.z = 1.2;
    expect(contactFraction(p, 0, 1, other, 1)).toBe(0);
    expect(contactFraction(p, 0, -1, other, 1)).toBe(1);
  });
});

it('queues the following rank behind a fighting file and fills the gap when it falls', () => {
  const { b, s, p, m } = clash(false, 'line');
  const rear = s.men.find((q) => q !== p && q.ranged)!;
  Object.assign(p, { z: -13.8, goal: { x: 0, z: -13.8 } });
  Object.assign(rear, { x: 0, z: -11, goal: { x: 0, z: -18 }, path: [], hp: 100 });
  b.step(1.5);
  expect(rear.z - p.z).toBeGreaterThan(0.8);
  expect(rear.combat).toBe(false);
  p.hp = 0;
  const before = rear.z;
  b.step(1.5);
  expect(rear.z).toBeLessThan(before - 0.5);
  expect(rear.z).toBeGreaterThan(m.z);
  expect(rear.combat).toBe(true);
});

it('lets a galloping horse carry through one fallen zombie, never a survivor or a bystander', () => {
  for (const falls of [false, true]) {
    const { b, s, p, m } = clash(true, 'lost');
    const add = (x: number, z: number) => {
      b['spawn']({ x, z, goal: x, time: 0, kind: 'lost' });
      return b.mobs.at(-1)!;
    };
    const behind = add(0, -12.5),
      beside = add(1, -11);
    Object.assign(m, { z: -11.4, health: falls ? 0.01 : 100 });
    p.energy = -1;
    b.step(STEP);
    const hp = behind.health,
      side = beside.health;
    Object.assign(p, { gallop: 1, bearing: 0, moving: true });
    b['fire'](s, p, m, true);
    expect(behind.health < hp).toBe(falls);
    expect(beside.health).toBe(side);
  }
});

it('holds a continuous frontage against a packed second wave of zombies', () => {
  const { b, s, m } = clash(false, 'lost');
  const line = s.men.filter((q) => q.ranged).slice(0, 7);
  for (const [i, q] of line.entries()) {
    const x = (i - 3) * 1.24;
    Object.assign(q, { x, z: -10, goal: { x, z: -10 }, path: [], hp: 100 });
  }
  for (let i = -2; i <= 2; i++) {
    for (const z of [-15, -16.2, -17.4]) {
      if (i === 0 && z === -15) continue;
      b['spawn']({ x: i, z, goal: i, time: 0, kind: 'runner' });
      Object.assign(b.mobs.at(-1)!, { health: 100, bridge: undefined });
    }
  }
  for (let tick = 0; tick < 96; tick++) {
    b.step(STEP);
    for (const z of b.mobs) {
      if (Math.abs(z.x) < 3.72) expect(z.z).toBeLessThan(-10);
    }
  }
  expect(m.health).toBeLessThan(100);
  expect(line.some((q) => q.hp < 100)).toBe(true);
});

it('keeps a living enemy regiment and a risen soldier on opposite sides of contact', () => {
  const { b, m } = clash(false, 'line');
  Object.assign(m, { x: 0, z: -42, goalX: 0, bridge: undefined });
  const dead = b.revenant({ x: 0, z: -38 }, 'lost', 0);
  dead.health = 100;
  for (let tick = 0; tick < 48; tick++) {
    b.step(STEP);
    expect(dead.z).toBeGreaterThan(m.z);
    expect(Math.hypot(dead.x - m.x, dead.z - m.z)).toBeGreaterThanOrEqual(1.02 - 1e-6);
  }
  expect(dead.health).toBeLessThan(100);
  expect(m.health).toBeLessThan(100);
});

it('halves a zombie strike against infantry relative to a living attacker of the same power', () => {
  function damage(enemy: 'line' | 'lost') {
    const { b, p, m } = clash(false, enemy);
    Object.assign(m, { z: p.z - 1.1, attack: 0 });
    b.step(STEP);
    return 100 - p.hp;
  }
  const living = damage('line');
  expect(living).toBeGreaterThan(0);
  expect(damage('lost')).toBeCloseTo(living * 0.5);
});

it('lets flanked and scattered infantry move out of contact at nearly full pace', () => {
  function distance(condition: 'hold' | 'free' | 'flank' | 'rear' | 'scattered') {
    const { b, p, s } = clash(false, 'line');
    b.setFire(s.id, condition === 'hold' ? 'hold' : 'free');
    s.marchUntil = 10;
    if (condition === 'flank' || condition === 'rear') s.kit[condition] = 3;
    if (condition === 'scattered') s.kit.cohesion = 10;
    const start = p.z;
    b.step(STEP);
    return start - p.z;
  }
  const full = distance('hold');
  expect(full).toBeGreaterThan(0);
  expect(distance('free') / full).toBeCloseTo(0.6);
  for (const state of ['flank', 'rear', 'scattered'] as const)
    expect(distance(state) / full).toBeGreaterThan(0.85);
});
