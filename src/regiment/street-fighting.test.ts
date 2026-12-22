import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { newMarch } from './regiment';
import { wall, strongpoint, occupyStreet } from './street-fighting';
import { landmarks } from './geography';
import { dist2 } from './world';

const siege = () => {
  const b = new Battle(newMarch(17));
  b.begin();
  b['spawns'].length = 0;
  b.countdown = 230;
  const s = b.squads[0];
  const rampart = landmarks(b.map)
    .filter(wall)
    .sort((a, c) => Math.abs(a.x) - Math.abs(c.x))[0];
  const house = landmarks(b.map).find((f) => f.x === -26 && f.z === -42)!;
  return { b, s, rampart, house };
};
describe('Street fighting', () => {
  it('forms accessible firing parties with real muskets, releases them on fire and respects the yard', () => {
    const { b, s, house } = siege();
    expect(strongpoint(b, house)).toBe(house);
    expect(occupyStreet(b, b.squads[8], house)).not.toBe('');
    expect(occupyStreet(b, s, house)).toBe('');
    expect(occupyStreet(b, b.squads[1], house)).not.toBe('');
    b.step(31);
    const windows = s.men.filter((p) => p.goal.deck);
    expect(windows.length).toBeGreaterThan(10);
    expect(windows.length).toBeLessThan(s.men.length / 3);
    expect(windows.every((p) => p.ranged && dist2(p, p.goal) < 0.1 && (p.lift ?? 0) > 0.3)).toBe(true);
    expect(s.men.every((p) => !b.roads.solid(p))).toBe(true);
    for (let i = 0; i < 8; i++)
      b['spawn']({ x: house.x - 3 + i, z: house.z - 34, kind: 'lost', time: 0, goal: 0 });
    b.step(4);
    expect(windows.some((m) => m.attacks > 0)).toBe(true);
    b.pyres.buildings.light(house, b.time);
    b.step(0.25);
    expect(s.house).toBeUndefined();
    expect(windows.every((p) => !p.goal.deck)).toBe(true);
    expect(occupyStreet(b, s, house)).not.toBe('');
    b.step(11);
    expect(b.roads.solid(house)).toBe(false);
    expect(strongpoint(b, house)).toBeUndefined();
  });
  it('walks the entire company over a wall via staged ladders, without opening it to other units', () => {
    const { b, s, rampart: f } = siege();
    expect(occupyStreet(b, s, f)).toBe('');
    expect(s.escalade?.raised).toBe(false);
    b.step(30);
    expect(s.escalade?.raised).toBe(true);
    expect(s.men.some((p) => (p.lift ?? 0) > 3)).toBe(true);
    expect(s.escalade?.number).toBeGreaterThan(3);
    expect(s.escalade?.number).toBeLessThan(80);
    b.step(46);
    expect(s.escalade).toBeUndefined();
    expect(b.roads.solid(f)).toBe(true);
    expect(s.men.every((p) => p.z < f.z - f.d && !b.roads.solid(p))).toBe(true);
  });
  it('brings men down when the climb is cancelled', () => {
    const { b, s, rampart } = siege();
    occupyStreet(b, s, rampart);
    b.step(31);
    expect(s.escalade!.number).toBeGreaterThan(0);
    b.halt(s.id);
    b.step(0.5);
    expect(s.escalade).toBeUndefined();
    expect(s.men.every((p) => !b.roads.solid(p))).toBe(true);
  });
});
