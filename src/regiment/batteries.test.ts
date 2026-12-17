import { fieldProfile } from './exchange';
import { specialistArms } from './units';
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

describe('Company ammunition orders', () => {
  function deploy() {
    const b = new Battle(newMarch(73));
    const s = b.squads.find((s) => b.c.companies[s.id].arm === 'twelve')!;
    const p = s.men.find((p) => p.ranged)!;
    Object.assign(p, { x: 0, z: 18, reach: s.reach });
    const near = b.revenant({ x: 0, z: 9 }, 'lost', 0);
    const group = Array.from({ length: 7 }, (_, i) => b.revenant({ x: i - 3, z: -12 }, 'lost', 0));
    b['hostiles'].update(b.mobs);
    return { b, s, p, near, group };
  }
  it('extends Gatling range in both the campaign and the smaller night battles', () => {
    expect(fieldProfile(newGrand(1), 'gatling')?.[0]).toBe(70);
    expect(specialistArms.gatling.reach).toBeCloseTo(33.6);
  });
  it('allows two round-shot skips on clear ground while bursting shells stop at first impact', () => {
    for (const kind of ['round', 'explosive', 'incendiary'] as const) {
      const { b, s, p } = deploy();
      b.setShell(s.id, kind);
      b['fire'](s, p, { x: 25, z: 18 }, false);
      const shot = b.projectiles[0];
      for (let i = 0; i < 150; i++) b['advanceShots'](0.025);
      expect(shot.ball?.skips).toBe(kind === 'round' ? 2 : 0);
      expect(b.effects.filter((e) => e.kind === 'burst')).toHaveLength(kind === 'round' ? 0 : 1);
      expect(b.projectiles).toHaveLength(0);
    }
  });
  it('prefers the middle of a group, honours a mark and scatters releases', () => {
    const { b, s, p, near, group } = deploy();
    expect(b['pickTarget'](s, p, false)?.id).toBe(group[3].id);
    s.marked = near;
    expect(b['pickTarget'](s, p, false)?.id).toBe(near.id);
    for (let i = 0; i < 5; i++) b['fire'](s, p, group[3], false);
    expect(new Set(b.projectiles.map((shot) => shot.end.z)).size).toBe(5);
    expect(b.projectiles.every((shot) => shot.shell === 'round')).toBe(true);
  });
  it('orders a single incendiary round at a fallen soldier and cancels on changing ammunition', () => {
    const b = new Battle(newMarch(73));
    b.begin();
    b.countdown = 300;
    const s = b.squads.find(s => b.c.companies[s.id].arm === 'twelve')!;
    const p = s.men.find(p => p.ranged)!;
    const at = { x: p.x, z: p.z - 14 };
    b.corpses.push({ ...at, kind: 'man', id: 8200, time: 0, angle: 0, ci: -1, permanent: true });
    expect(b.fireIncendiary(s.id, at)).toBe(false);
    const full = s.reach;
    b.setShell(s.id, 'incendiary');
    expect(s.reach).toBeCloseTo(full * 0.78);
    expect(b.fireIncendiary(s.id, at)).toBe(true);
    b.setShell(s.id, 'round');
    expect(s.groundTarget).toBeUndefined();
    b.setShell(s.id, 'incendiary');
    expect(b.fireIncendiary(s.id, at)).toBe(true);
    b.step(3);
    expect(s.shots).toBe(1);
    expect(s.groundTarget).toBeUndefined();
    expect(b.corpses[0].burn).toBeDefined();
  });
  it('shortens range by mode, preserves cooldowns and records one attack per spread', () => {
    const { b, s, p, group } = deploy();
    const full = s.reach;
    b['fire'](s, p, group[3], false);
    const cooldown = p.recovery;
    expect(b.setShell(s.id, 'explosive')).toBe(true);
    expect(p.recovery).toBe(cooldown);
    expect(s.reach).toBeCloseTo(full * 0.78);
    b['fire'](s, p, group[3], false);
    const explosive = b.projectiles[1];
    expect(b.setShell(s.id, 'canister')).toBe(true);
    expect(s.reach).toBeCloseTo(full * 0.56);
    expect(explosive.shell).toBe('explosive');
    expect(b['ballContact'](explosive, group[3])).toBe(false);
    expect(b.effects.some((e) => e.kind === 'burst')).toBe(true);
    b.projectiles.length = 0;
    b['fire'](s, p, group[1], false);
    expect(b.projectiles).toHaveLength(9);
    expect(new Set(b.projectiles.map((p) => p.group)).size).toBe(1);
    expect(s.shots).toBe(3);
    const before = s.hits;
    for (let i = 0; i < 40; i++) b['advanceShots'](0.04);
    expect(s.hits - before).toBeLessThanOrEqual(1);
    expect(b.projectiles).toHaveLength(0);
    expect(b.setShell(s.id, 'round')).toBe(true);
    expect(s.reach).toBeCloseTo(full);
    expect(b.setShell(0, 'canister')).toBe(false);
  });
});

it('rakes a sector in both directions without claiming individual enemies', () => {
  const c = newMarch(72);
  c.companies[0].arm = 'gatling';
  const b = new Battle(c);
  b.begin();
  b.countdown = 100;
  for (const s of b.squads) b.setFire(s.id, s.id ? 'hold' : 'free');
  const gun = b.squads[0].men.find(m => m.ranged)!;
  const target = b.revenant({ x: gun.x, z: gun.z - 18 }, 'lost', 0);
  target.health = target.max = 500;
  target.stun = 100;
  const angles: number[] = [];
  for (let i = 0; i < 240 && angles.length < 12; i++) {
    const before = gun.attacks;
    b.step(1 / 24);
    if (gun.attacks > before) {
      expect(gun.target).toBeUndefined();
      expect(target.claims).toBe(0);
      angles.push(gun.face);
    }
  }
  expect(angles).toHaveLength(12);
  const sign = Math.sign(angles[1] - angles[0]);
  expect(sign).not.toBe(0);
  expect(Math.sign(angles[6] - angles[1])).toBe(sign);
  expect(Math.sign(angles[11] - angles[8])).toBe(-sign);
});
