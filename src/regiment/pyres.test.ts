import { describe, expect, it, vi } from 'vitest';
import { Battle, type Mob, type Corpse } from './battle';
import { newMarch, newGrand, validate } from './regiment';
import { moundSize, warningTime } from './pyres';
import { researchBook } from './studies';
import { conductResearch, restore } from './baggage';
import { fillPosts } from './staff';
import { carryStep } from './hospital';
import { clinicGate } from './camp';
import { strike } from './rear';
import type { Point } from './world';

function mound(b: Battle, p: Point, count = moundSize) {
  for (let i = 0; i < count; i++) {
    const body: Corpse = {
      x: p.x + (i % 2 ? -0.02 : 0.02),
      z: p.z,
      id: 50000 + i,
      time: b.time,
      ci: -1,
      kind: 'man',
      angle: 0,
      permanent: true,
    };
    b.surface.deposit(body, 1);
    if (i % 2) b.corpses.push(body);
    else b.surface.archive(body);
    b.pyres.deposit(body);
  }
  expect(b.pyres.sites).toHaveLength(1);
  return b.pyres.sites[0];
}
function advance(b: Battle, seconds: number) {
  for (let i = 0; i < seconds * 10; i++) {
    b.time += 0.1;
    b['wake']();
    b.pyres.update();
  }
}
describe('Restless ground', () => {
  it('raises one real body per pulse, waits when empty and accepts fresh casualties', () => {
    const b = new Battle(newGrand(64));
    b.begin();
    for (let i = 0; i < 18; i++)
      b.pyres.deposit({ x: 0, z: 0, id: i, time: 0, ci: 0, kind: 'man', angle: 0, transient: true });
    expect(b.pyres.sites).toHaveLength(0);
    const site = mound(b, { x: 0, z: 0 });
    advance(b, warningTime - 1);
    expect(b.risen).toBe(0);
    advance(b, 2);
    expect(site.phase).toBe('active');
    expect(b.mobs.filter((m) => m.fromPile)).toHaveLength(1);
    expect(b.corpses.length + b.surface.remains.length).toBe(moundSize - 1);
    advance(b, 6);
    expect(b.risen).toBe(2);
    const patient: Corpse = { x: 8, z: 0, ci: 0, id: 42, time: 0, kind: 'man', angle: 0, transient: true };
    const distant = { ...patient, x: 20, transient: false, permanent: true };
    b.corpses.push(patient, distant);
    advance(b, 123);
    expect(b.risen).toBe(moundSize);
    expect(site.empty).toBe(true);
    expect(b.corpses).toContain(patient);
    expect(b.corpses).toContain(distant);
    expect(b.surface.remains).toHaveLength(0);
    expect(b.surface.patches.size).toBe(0);
    const next = { ...distant, x: 13 };
    b.surface.deposit(next, 1);
    b.surface.archive(next);
    advance(b, 17);
    expect(b.risen).toBe(moundSize + 1);
    expect(b.mobs.at(-1)!.x).toBe(next.x);
    expect(b.surface.pile(13, 0)).toBeCloseTo(0);
    expect(site.phase).toBe('active');
  });
  it('spreads out to real bodies and accelerates in deep piles, then stops when empty', () => {
    const b = new Battle(newGrand(64));
    b.begin();
    const site = mound(b, { x: 0, z: 0 }, 135);
    const outer: Corpse = { x: 22, z: 0, id: 900, time: 0, ci: -1, kind: 'lost', angle: 0 };
    b.surface.archive(outer);
    advance(b, 21);
    expect(site.phase).toBe('active');
    expect(site.raised).toBe(1);
    expect(site.reach).toBeLessThan(9);
    expect(outer.stirring).toBeUndefined();
    advance(b, 42);
    expect(site.reach).toBeGreaterThan(22);
    expect(outer.stirring).toBe(true);
    const early = site.raised;
    advance(b, 10);
    expect(site.raised - early).toBeGreaterThanOrEqual(16);
    expect(site.lights.length).toBeLessThanOrEqual(16);
    advance(b, 600);
    expect(b.risen).toBe(136);
    expect(site.empty).toBe(true);
    expect(site.strength).toBe(0);
    expect(b.surface.remains.length + b.corpses.length).toBe(0);
    expect(b.surface.pile(0, 0)).toBe(0);
  });
  it('resets exposure on leaving the core, then turns one standing soldier exactly once', () => {
    const b = new Battle(newGrand(64));
    b.begin();
    const p = b.squads[0].men[2];
    const site = mound(b, { x: 0, z: 0 }, 120);
    p.x = p.z = 0;
    advance(b, 29);
    expect(site.mark?.target === p).toBe(true);
    p.x = 9;
    advance(b, 2);
    expect(site.mark).toBeUndefined();
    p.x = 0;
    advance(b, 10);
    expect(p.hp).toBeGreaterThan(0);
    advance(b, 4);
    expect(p.hp).toBeLessThanOrEqual(0);
    expect(b.hurt).not.toContain(p.man.id);
    expect(b.lost).toEqual([p.man.id]);
    expect(b.risen + b.restless.length).toBe(site.raised + 1);
    expect(p.man.fallen).toBe(b.c.night);
    b['finish'](true);
    expect(validate(b.c)).toBe(true);
  });
  it.each(['waiting', 'outbound', 'loaded'] as const)('handles a %s casualty in severe rot', (stage) => {
    const b = new Battle(newGrand(42));
    b.begin();
    const p = b.squads[0].men[3],
      h = b.hospital!;
    const site = mound(b, { x: 0, z: 0 }, 120);
    p.x = p.z = 0;
    vi.spyOn(b, 'rng').mockReturnValueOnce(0.01);
    b['hurtMan'](p, 1e4);
    const body = h.waiting[0].body;
    b.surface.archive(b.corpses.pop()!);
    advance(b, 23);
    expect(site.mark?.target === body).toBe(true);
    if (stage !== 'waiting') {
      h.post = { x: 0, z: 0, company: 0 };
      h.update(b, b.roads, 0.1, () => false);
      expect(h.teams).toHaveLength(1);
      const t = h.teams[0];
      if (stage === 'loaded') {
        t.path = [];
        carryStep(b, t, body, 0.4, 1);
        expect(t.loaded).toBe(true);
      }
    }
    advance(b, 6);
    const safe = stage === 'loaded';
    expect(h.waiting.length).toBe(0);
    expect(h.teams.length).toBe(safe ? 1 : 0);
    expect(b.lost).toEqual(safe ? [] : [p.man.id]);
    expect(b.hurt).toEqual(safe ? [p.man.id] : []);
    expect(b.surface.pending.has(body)).toBe(false);
    expect(b.risen + b.restless.length).toBe(site.raised + (safe ? 0 : 1));
    b['finish'](true);
    expect(validate(b.c)).toBe(true);
  });
  it('lets torches stop a mature mound before it turns a nearby soldier', () => {
    const c = newMarch(11);
    c.stores = 222;
    const torch = fillPosts(c, 'promote', 'torch', 0)[0],
      b = new Battle(c);
    b.begin();
    const p = b.squads[0].men.find((p) => p.man === torch)!;
    p.x = 25;
    const site = mound(b, { x: 0, z: 0 }, 100);
    advance(b, 24);
    expect(site.phase).toBe('active');
    p.x = p.z = 0;
    advance(b, 5);
    expect(site.phase).toBe('burning');
    const risen = b.risen;
    advance(b, 30);
    expect(b.risen).toBe(risen);
    expect(p.hp).toBeGreaterThan(0);
  });
  it('advances the wave clock even when a mound is still putting bodies back on the field', () => {
    const b = new Battle(newGrand(66));
    b.begin();
    b['spawns'].length = 0;
    const m = b.revenant({ x: 0, z: -16 }, 'lost', 0);
    m.fromPile = true;
    b.step(0.25);
    expect(b.countdown).toBeGreaterThan(0);
    b.step(5);
    expect(b.wave).toBe(2);
  });
  it('recycles the same zombie after each rest, without duplicating it, its bounty or a final wave', () => {
    const b = new Battle(newGrand(66));
    b.begin();
    const site = mound(b, { x: 0, z: 0 });
    advance(b, warningTime + 120);
    expect(site.empty).toBe(true);
    const zombie = b.revenant({ x: 9, z: 0 }, 'runner', 0);
    b['damageMob'](zombie, 999);
    const count = b.kills;
    const purse = b.c.marks;
    for (let i = 0; i < 3; i++) {
      const prior = b.risen;
      advance(b, 9);
      expect(b.risen).toBe(prior);
      advance(b, 9);
      expect(b.risen).toBe(prior + 1);
      const risen = b.mobs.at(-1)!;
      expect(risen).toMatchObject({ x: 9, z: 0, kind: 'runner', fromPile: true, recycled: true });
      b['damageMob'](risen, 999);
      expect(b.kills).toBe(count);
      expect(b.c.marks).toBe(purse);
    }
    b.wave = b.plan.waveCounts.length;
    b['spawns'].length = 0;
    const final = b.risen;
    advance(b, 35);
    expect(b.risen).toBe(final);
  });
  it('staffs only infantry, interrupts the torch on rout and keeps the wounded', () => {
    const c = newMarch(11);
    c.stores = 222;
    const torch = fillPosts(c, 'promote', 'torch', 0)[0];
    expect(torch.role).toBe('torch');
    expect(fillPosts(c, 'promote', 'torch', 0)).toHaveLength(0);
    const horse = c.companies.findIndex((co) => co.arm === 'hussar' || co.arm === 'cuirassier');
    expect(horse).toBeGreaterThanOrEqual(0);
    expect(fillPosts(c, 'promote', 'torch', horse)).toHaveLength(0);
    expect(validate(structuredClone(c))).toBe(true);
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0],
      p = s.men.find((p) => p.man === torch)!;
    expect(p.ranged).toBe(false);
    const site = mound(b, p);
    const patient = { ...b.corpses[0], permanent: false, transient: true };
    b.surface.archive(patient);
    advance(b, 3);
    expect(site.tended).toBeGreaterThan(2);
    s.routing = 5;
    advance(b, 1);
    expect(site.tended).toBe(0);
    s.routing = 0;
    advance(b, 5);
    expect(site.phase).toBe('burning');
    expect(b.surface.pending.has(patient)).toBe(true);
    expect(b.surface.pile(p.x, p.z)).toBe(0);
    expect(b.corpses).toHaveLength(0);
    expect(b.surface.remains).toHaveLength(0);
    advance(b, 60);
    expect(b.risen).toBe(0);
  });
  it('requires research and immediately yields the team to a waiting casualty', () => {
    for (const trained of [false, true]) {
      const c = newMarch(11);
      if (trained) {
        researchBook(c).points = 20;
        expect(conductResearch(c, 'nursing')).toBe(true);
        expect(conductResearch(c, 'relays')).toBe(true);
      }
      const b = new Battle(c);
      b.begin();
      const h = b.hospital!,
        gate = clinicGate(h.facilities(b)[0], 1).entrance;
      const site = mound(b, { x: gate.x, z: gate.z - 12 });
      advance(b, 0.5);
      expect(!!site.crew).toBe(trained);
      h.waiting.push({ man: b.squads[0].men[0], body: b.corpses[0] });
      advance(b, 0.1);
      expect(site.crew).toBeUndefined();
      h.waiting.pop();
      advance(b, 25);
      expect(site.phase).toBe(trained ? 'burning' : 'warning');
    }
  });
});
describe('Guard towers', () => {
  it('adds pairs, distributes the garrison, fires independently and saves individual damage', () => {
    const c = newGrand(44);
    const train = c.baggage!;
    for (const [level, n] of [
      [1, 1],
      [6, 1],
      [7, 3],
      [14, 3],
      [15, 5],
      [20, 5],
    ]) {
      train.rank.guard = level;
      expect(new Battle(c).towers).toHaveLength(n);
    }
    const b = new Battle(c);
    expect(b.towers.reduce((n, t) => n + t.sentries!, 0)).toBe(11);
    const battle = new Battle(structuredClone(c));
    battle.begin();
    for (const t of battle.towers) battle.revenant({ x: t.x, z: t.z - 7 }, 'lost', t.x);
    battle.step(0.5);
    expect(battle.towers.every((t) => t.shot > 0)).toBe(true);
    const west = b.towers[1];
    expect(strike(b, { x: west.x, z: west.z } as Mob, 5000)).toBe(true);
    expect(train.condition.guard).toBe(80);
    expect(validate(structuredClone(c))).toBe(true);
    expect(new Battle(c).towers.filter((t) => t.life > 0)).toHaveLength(4);
    expect(restore(c, 'guard')).toBe(true);
    expect(new Battle(c).towers.every((t) => t.life === t.max)).toBe(true);
  });
});
