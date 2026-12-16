import { describe, expect, it } from 'vitest';
import { Battle, type Mob, type Corpse } from './battle';
import { newMarch, newGrand, validate } from './regiment';
import { moundSize, warningTime } from './pyres';
import { researchBook } from './studies';
import { conductResearch, restore } from './baggage';
import { fillPosts } from './staff';
import { clinicGate } from './camp';
import { strike } from './rear';
import type { Point } from './world';

function mound(b: Battle, p: Point) {
  for (let i = 0; i < moundSize; i++) {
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
    b.pyres.update();
  }
}
describe('Restless ground', () => {
  it('raises one group in an early human battle, even across a spatial boundary', () => {
    const b = new Battle(newGrand(64));
    b.begin();
    for (let i = 0; i < 18; i++)
      b.pyres.deposit({ x: 0, z: 0, id: i, time: 0, ci: 0, kind: 'man', angle: 0, transient: true });
    expect(b.pyres.sites).toHaveLength(0);
    const site = mound(b, { x: 0, z: 0 });
    advance(b, warningTime - 1);
    expect(b.risen).toBe(0);
    advance(b, 2);
    expect(site.phase).toBe('risen');
    expect(b.mobs.filter((m) => m.fromPile)).toHaveLength(6);
    mound(b, site);
    advance(b, 60);
    expect(b.risen).toBe(6);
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
