import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { gunSections, formColumns, troopName } from './columns';
import { newGrand, newMarch, build, enlist } from './regiment';
import { battlePlan, arena } from './world';

function encounter() {
  const c = newGrand(392);
  c.companies = c.companies.slice(0, 1);
  c.roster = c.roster.filter((p) => p.company === 0);
  c.works = [];
  c.companies[0].order = { x: 0, z: 20, files: 20, angle: 0 };
  const b = new Battle(c);
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 100;
  b.setFire(0, 'hold');
  const file = gunSections(b.map, 1, 1, 43)[0];
  b['spawn']({ ...file, kind: 'lost', x: 0, z: -8 });
  const gun = b.mobs[0];
  return { b, gun, crew: gun.troop! };
}

describe('Opposing batteries', () => {
  it('keeps the opening battles clear and fits sections inside later wave totals', () => {
    const c = newGrand(72);
    c.stores = 100000;
    for (let i = 0; i < 8; i++) build(c, { x: -120 + i * 8, z: 37 }, 'barracks');
    for (let i = 9; i < 24; i++) enlist(c, 'line');
    expect(battlePlan(c).guns.some(Boolean)).toBe(false);
    expect(battlePlan(newMarch(72)).guns.some(Boolean)).toBe(false);
    // First Zürich still has incoming columns. Second Zürich now has concealed posts.
    c.night = 35;
    const b = new Battle(c);
    b.begin();
    const wave = b['spawns'];
    const guns = wave.filter((e) => e.troop?.role === 'crew');
    expect(guns.length).toBeGreaterThan(4);
    expect(guns).toHaveLength(b.plan.guns[0]);
    expect(wave).toHaveLength(b.plan.waveCounts[0]);
    expect(wave.filter((e) => e.troop)).toHaveLength(b.plan.regiments[0]);
    expect(guns.every((g) => g.z < arena(b.map).front && Math.abs(g.x) < arena(b.map).right)).toBe(true);
    expect(guns.every((g) => g.troop!.unit.size <= 4)).toBe(true);
    expect(troopName(guns[0].troop!)).toContain('Austrian field gun');
    expect(new Set(guns.map((g) => g.x)).size).toBe(guns.length);
    expect(new Set(guns.map((g) => g.troop!.unit)).size).toBe(Math.ceil(guns.length / 4));
  });
  it('halts, aims, produces a real flight and withdraws after three shots', () => {
    const { b, gun, crew } = encounter();
    b.step(1.5);
    expect(crew.target).toBeDefined();
    expect(crew.salvos).toBe(0);
    const post = [gun.x, gun.z];
    b.step(1.34);
    expect(crew.salvos).toBe(1);
    expect([gun.x, gun.z]).toEqual(post);
    const shot = b.incoming.find((s) => s.size)!;
    expect(shot.rise).toBeGreaterThan(1);
    expect(b.lost.length + b.hurt.length).toBe(0);
    b.step(1);
    expect(b.lost.length + b.hurt.length).toBeGreaterThan(0);
    expect(b.kills).toBe(0);
    expect(b.effects.some((e) => e.kind === 'burst')).toBe(true);
    b.step(8);
    expect(crew.salvos).toBe(1);
    b.step(18);
    expect(crew.salvos).toBe(3);
    expect(crew.unit.retreat).toBe(true);
    expect(gun.z).toBeLessThan(post[1]);
  });
  it('cannot reload while changing position', () => {
    const { b, gun, crew } = encounter();
    b.step(3.3);
    expect(crew.salvos).toBe(1);
    gun.z = -96;
    const remaining = crew.delay;
    b.step(1);
    expect(crew.stood).toBe(0);
    expect(gun.z).toBeGreaterThan(-96);
    expect(crew.delay).toBe(remaining);
  });
  it('lets heavy priority select the distant crew, with explicit orders taking precedence', () => {
    const { b, gun } = encounter();
    const s = b.squads[0],
      p = s.men[10];
    const file = formColumns(b.map, 1, 1, 1, 120)[0];
    b['spawn']({ ...file, kind: 'lost', x: p.x, z: 7 });
    const foot = b.mobs[1];
    b['hostiles'].update(b.mobs);
    p.reach = 45;
    expect(b['pickTarget'](s, p, false)).toBe(foot);
    b.prioritize(0, 'heavy');
    expect(b['pickTarget'](s, p, false)).toBe(gun);
    b.mark(0, foot);
    expect(b['pickTarget'](s, p, false)).toBe(foot);
  });
});
