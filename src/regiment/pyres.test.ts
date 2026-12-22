import { describe, expect, it, vi } from 'vitest';
import { Battle, type Mob, type Corpse } from './battle';
import { newMarch, newGrand, validate } from './regiment';
import { risenModel } from './orchard/field';
import { landmarks } from './geography';
import { launch } from './flight';
import { moundSize, warningTime } from './pyres';
import { heatQuery, PyreFire, visitDead } from './pyre-fire';
import { researchBook } from './studies';
import { conductResearch, restore } from './baggage';
import { supply } from './quartermaster';
import { carryStep } from './hospital';
import { clinicGate } from './camp';
import { sentryPosition, strike } from './rear';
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
  it('indexes overlapping fires in ignition order and removes cold hearths', () => {
    const b = new Battle(newMarch(177, 'regular'));
    const sites = Array.from({length:48},(_,i)=>({
      fire:new PyreFire(b,{x:(i%8)*2-9.5,z:Math.floor(i/8)*2-8})
    }));
    for (const now of [0, 3]) {
      const nearby = heatQuery(sites, now);
      for (let z = -12; z <= 6; z+=0.5)
        for (let x = -13; x <= 9; x+=0.5) {
          const p={x,z};
          expect(nearby(p)).toBe(sites.find(s=>s.fire.touches(p,now)));
        }
    }
  });
  it('shelters the lower layers of a deep pile for longer than an exposed body', () => {
    const b = new Battle(newGrand(42));
    b.begin();
    const at = { x: 0, z: -9 };
    const bodies: Corpse[] = Array.from({ length: 12 }, (_, id) => ({
      ...at, kind: 'man', id: id + 1, ci: 0, angle: 0, restAngle: 0, time: 0,
    }));
    b.corpses.push(...bodies);
    const fire = new PyreFire(b, at, 2);
    for (let i = 0; i < 160; i++) {
      b.time += 0.1;
      fire.update(b, []);
    }
    const duration = (body: Corpse) => body.burn!.end - body.burn!.start;
    expect(duration(bodies[0])).toBeGreaterThan(duration(bodies.at(-1)!) * 1.2);
    expect(b.corpses.length).toBeGreaterThan(0);
    b.time += 32;
    expect(fire.update(b, [])).toBe(false);
    expect(b.corpses).toHaveLength(0);
  });
  it('adds blue fire to ordinary torch gear and confines it to active zombies', () => {
    const c = newGrand(11);
    c.stores = 200;
    expect(supply(c, 0, 'torches')).toBe(true);
    const locked = new Battle(c);
    expect(locked.pyres.blueEquipped([locked.squads[0]])).toBe(false);
    researchBook(c).points = 8;
    expect(conductResearch(c, 'blueFlame')).toBe(false);
    expect(conductResearch(c, 'rolls')).toBe(true);
    expect(conductResearch(c, 'blueFlame')).toBe(true);
    expect(validate(c)).toBe(true);
    const b = new Battle(c);
    b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
    // The new curved line puts the torch target inside the allied wing's
    // musket range. Isolate the fire so a volley cannot steal the kill.
    b.wings.length = b.allies.length = 0;
    b.begin();
    b.countdown = 400;
    const s = b.squads[0], p = s.men[5];
    for (const unit of b.squads) b.setFire(unit.id, 'hold');
    expect(b.pyres.blueEquipped([s])).toBe(true);
    expect(b.pyres.equipped([s])).toBe(true);
    const at = { x: p.x, z: p.z - 4 };
    const body: Corpse = { ...at, id: 208, kind: 'man', ci: -1, angle: 0, time: 0 };
    b.corpses.push(body);
    const z = b.revenant(at, 'lost', 0);
    Object.assign(z, at, { speed: 0, attack: 200 });
    const hp = p.hp;
    expect(b.pyres.orderAt(at, [s], true)).toBe('');
    const blue = b.pyres.sites.at(-1)!.bearer!, blueXP = blue.man.xp;
    b.step(2.8);
    expect(z.burning?.blue).toBe(true);
    expect(b.pyres.sites.some(t => t.fire)).toBe(false);
    b.step(6);
    expect(z.health).toBeLessThanOrEqual(0);
    expect(blue.man.xp).toBe(blueXP + 2);
    expect(p.hp).toBe(hp);
    expect(b.corpses).toContain(body);
    expect(b.corpses.every(m => !m.burn)).toBe(true);
    expect(b.pyres.ash).toHaveLength(0);
    expect(b.pyres.buildings.burning.size).toBe(0);
    const other = b.revenant(at, 'lost', 0);
    Object.assign(other, at, { speed: 0, attack: 200, health: 1 });
    expect(b.pyres.orderAt(at, [s])).toBe('');
    const red = b.pyres.sites.find(t => t.bearer)!.bearer!, redXP = red.man.xp;
    b.step(6);
    expect(body.burn).toBeDefined();
    expect(other.health).toBeLessThanOrEqual(0);
    expect(red.man.xp).toBe(redXP + 2);
  });
  it('leaves a horse behind as cover and fuel for exactly three times a foot casualty’s burn', () => {
    const b = new Battle(newGrand(42));
    b.begin();
    const foot: Corpse = { x: 0, z: -9, id: 72, time: 0, kind: 'man', ci: 0, angle: 0, permanent: true };
    const horse = { ...foot, x: 3, mounted: true };
    for (const body of [foot, horse]) {
      b.corpses.push(body);
      b.surface.deposit(body, 1);
    }
    b.stirFromPile(horse);
    advance(b, 1);
    expect(b.mobs.at(-1)?.dress).not.toHaveProperty('mounted');
    expect(b.corpses).toContain(horse);
    expect(b.surface.count).toBe(2);
    const able: Corpse[] = [];
    visitDead(b, horse, 6, x => able.push(x));
    expect(able).toEqual([foot]);
    const fire = new PyreFire(b, foot, 6);
    const length = (p: Corpse) => p.burn!.end - p.burn!.start;
    expect(length(horse)).toBeCloseTo(3 * length(foot));
    b.time += 14;
    expect(fire.update(b, [])).toBe(true);
    expect(b.corpses).toEqual([horse]);
    expect(fire.touches(horse, b.time)).toBe(true);
    b.time += 25;
    expect(fire.update(b, [])).toBe(false);
    expect(b.surface.count).toBe(0);
  });
  it('returns military casualties in their own dress even after a second death', () => {
    const b = new Battle(newGrand(42));
    b.begin();
    const cases = [
      [{ job: 'drummer' }, 'fallenDrum'],
      [{ job: 'medic' }, 'fallenMedic'],
      [{ job: 'officer' }, 'fallenOfficer'],
      [{ ci: -1, russian: true, enemyRole: 'guard' }, 'fallenGuard'],
      [{ mounted: true }, 'fallen'],
    ] as const;
    for (const [dress, figure] of cases) {
      const body: Corpse = { x: 0, z: -9, id: 30000, time: b.time, kind: 'man', ci: 0, angle: 0, ...dress };
      b.stirFromPile(body);
      for (let life = 0; life < 2; life++) {
        advance(b, 2);
        const z = b.mobs.at(-1)!;
        if ('mounted' in dress) expect(z.dress).not.toHaveProperty('mounted');
        else expect(z.dress).toMatchObject(dress);
        expect(risenModel(b, z.kind, z.id, z.echo, z.dress)).toBe(figure);
        expect(z.echo).toBeUndefined();
        if (!life) {
          b['damageMob'](z, 999);
          b.stirFromPile(b.corpses.at(-1)!);
        }
      }
    }
  });
  it('throws onto ordinary ground before a mound forms and lets the fire burn down', () => {
    const c = newMarch(11);
    c.stores = 222;
    expect(supply(c, 0, 'torches')).toBe(true);
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0],
      p = s.men.find((q) => q.ranged)!;
    const body: Corpse = {
      x: p.x,
      z: p.z - 5,
      id: 30000,
      time: b.time,
      kind: 'man',
      ci: 0,
      angle: 0,
      permanent: true,
    };
    b.corpses.push(body);
    b.surface.deposit(body, 1);
    expect(b.pyres.sites).toHaveLength(0);
    expect(b.pyres.orderAt({ x: body.x, z: body.z }, [s])).toBe('');
    advance(b, 5);
    expect(body.burn).toBeDefined();
    expect(b.corpses).toContain(body);
    advance(b, 12);
    expect(b.corpses).not.toContain(body);
    expect(b.pyres.ash.length).toBeGreaterThan(0);
    expect(b.pyres.sites).toHaveLength(0);
    expect(b.pyres.orderAt({ x: body.x, z: body.z }, [s])).toBe('');
    advance(b, 12);
    expect(b.pyres.sites).toHaveLength(0);
  });
  it('can burn an archived casualty during field cleanup while sparing a distant patient', () => {
    const c = newMarch(11);
    c.stores = 222;
    expect(supply(c, 0, 'torches')).toBe(true);
    const b = new Battle(c);
    b.begin();
    b['secureField']();
    const s = b.squads[0],
      p = s.men.find((q) => q.ranged)!;
    const body: Corpse = {
      x: p.x,
      z: p.z - 5,
      id: 7000,
      ci: 0,
      kind: 'man',
      permanent: true,
      time: 0,
      angle: 0,
    };
    const wounded: Corpse = { ...body, x: body.x + 10, id: 7001, patient: 'friendly', transient: true };
    b.surface.archive(body);
    b.surface.archive(wounded);
    expect(b.pyres.orderAt(body, [s])).toBe('');
    b.step(5);
    expect(body.burn).toBeDefined();
    b.step(10);
    expect(b.surface.pending.has(body)).toBe(false);
    expect(b.surface.pending.has(wounded)).toBe(true);
    expect(wounded.burn).toBeUndefined();
    expect(b.risen).toBe(0);
  });
  it('friendly torches burn exposed loot but spare soldiers and the wounded', () => {
    const c = newGrand(41);
    c.stores = 222;
    supply(c, 0, 'torches');
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0];
    const [thrower, patient, trapped, escaping] = s.men.filter(p => p.ranged);
    const at = {x: thrower.x, z: thrower.z - 8};
    const d = b.duty!;
    const supplies = d.drop(at, 'Supplies');
    const flag = d.standard(at, 39)!;
    const safe = d.standard(thrower, 40)!;
    const body: Corpse = { ...at, time: 0, id: 8000, ci: -1, kind: 'man', angle: 0 };
    b.corpses.push(body);
    expect(b.pyres.orderAt(at, [s])).toBe('');
    advance(b, 3.6);
    for (const man of [patient, trapped, escaping]) Object.assign(man, at);
    vi.spyOn(b, 'rng').mockReturnValueOnce(0);
    b['hurtMan'](patient, 1e4);
    expect(b.hurt).toContain(patient.man.id);
    advance(b, 1.2);
    expect(b.hurt).toContain(patient.man.id);
    expect(b.lost).not.toContain(patient.man.id);
    expect(d.drops).not.toContain(supplies);
    expect(d.drops).not.toContain(flag);
    expect(d.drops).toContain(safe);
    expect(escaping.hp).toBeGreaterThan(0);
    expect(escaping.hp).toBe(escaping.max);
    const hp = escaping.hp;
    escaping.x += 8;
    advance(b, 5);
    expect(escaping.hp).toBe(hp);
    expect(trapped.hp).toBe(trapped.max);
    expect(b.lost).not.toContain(trapped.man.id);
  });
  it('ignites remains instead of clearing a crater, with a smaller blast than explosive', () => {
    const b = new Battle(newGrand(42));
    b.begin();
    const at = { x: 0, z: -9 };
    mound(b, at, 40);
    const target = b.revenant({ x: 2.85, z: -9 }, 'lost', 0);
    const hp = target.health;
    b.hostiles.update(b.mobs);
    const shot = launch(b.map, b.squads[0].men[0], at, 5, 1, () => 0.5, 3, 'incendiary');
    Object.assign(shot, at, { t: 1 });
    expect(b['ballContact'](shot, undefined)).toBe(false);
    expect(target.health).toBe(hp);
    expect(b.effects.find(e => e.kind === 'burst')?.size).toBeCloseTo(3 * 1.24 * 0.6);
    expect(b.corpses.some(c => c.burn) || b.surface.remains.some(c => c.burn)).toBe(true);
    advance(b, 10);
    expect(b.pyres.ash.length).toBeGreaterThan(0);
  });
  it('ignites the first wall struck and repeated hits do not delay collapse', () => {
    const b = new Battle(newGrand(41));
    b.begin();
    const mill = landmarks(b.map).find(f => f.kind === 'mill')!;
    const at = { x: mill.x + mill.w, z: mill.z };
    for (let i = 0; i < 2; i++) {
      const shot = launch(b.map, b.squads[0].men[0], at, 5, 1, () => 0.5, 3, 'incendiary');
      Object.assign(shot, at, { t: 1, deflected: true });
      b['ballContact'](shot, undefined);
      expect(b.pyres.buildings.burning.has(mill)).toBe(true);
      advance(b, 5.2);
    }
    expect(b.ruins.has(mill)).toBe(true);
  });
  it('refuses to torch our guardhouse but records its loss to an uncontrolled fire', () => {
    const c = newGrand(41);
    c.stores = 222;
    c.baggage!.rank.guard = 1;
    supply(c, 0, 'torches');
    const b = new Battle(c);
    b.begin();
    const tower = b.towers[0];
    const s = b.squads[0];
    const p = s.men.find(q => q.ranged)!;
    p.x = tower.x;
    p.z = tower.z - 8;
    expect(b.pyres.orderAt(tower, [s])).toContain('Friendly');
    b.pyres.buildings.light(tower, b.time);
    advance(b, 7);
    expect(tower.life).toBeLessThan(tower.max);
    expect(tower.life).toBeGreaterThan(0);
    advance(b, 9);
    expect(tower.life).toBe(0);
    expect(c.baggage!.condition.guard).toBe(0);
  });
  it('torches the Valmy mill from outside and opens its footprint for this battle only', () => {
    const c = newGrand(41);
    c.stores = 222;
    supply(c, 0, 'torches');
    const b = new Battle(c);
    b.begin();
    const mill = landmarks(b.map).find(f => f.kind === 'mill')!;
    const s = b.squads[0];
    const p = s.men.find(q => q.ranged)!;
    p.x = mill.x;
    p.z = mill.z + 9;
    expect(b.roads.solid(mill)).toBeTruthy();
    expect(b.pyres.orderAt(mill, [s])).toBe('');
    advance(b, 5);
    expect(b.pyres.buildings.burning.has(mill)).toBe(true);
    advance(b, 11);
    expect(b.ruins.has(mill)).toBe(true);
    expect(b.pyres.buildings.ashes.has(mill)).toBe(true);
    expect(b.pyres.buildings.touches(mill)).toBe(false);
    expect(b.roads.solid(mill)).toBeFalsy();
    expect(new Battle(newGrand(41)).roads.solid(mill)).toBeTruthy();
  });
  it('accelerates after the first rise, waits when empty and accepts fresh casualties', () => {
    const b = new Battle(newGrand(64));
    b.begin();
    for (let i = 0; i < moundSize; i++)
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
    expect(b.risen).toBeGreaterThanOrEqual(8);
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
    expect(site.reach).toBeLessThan(10);
    expect(outer.stirring).toBeUndefined();
    advance(b, 9);
    expect(site.reach).toBeGreaterThan(22);
    expect(outer.stirring).toBe(true);
    const early = site.raised;
    advance(b, 10);
    expect(site.raised - early).toBeGreaterThanOrEqual(16);
    expect(site.lights.length).toBeLessThanOrEqual(16);
    advance(b, 45);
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
    // The core must still be lethal after the faster first rush and a second exposure.
    const site = mound(b, { x: 0, z: 0 }, 300);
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
    if (stage !== 'waiting') {
      // Dispatch before the outbreak. New crews avoid the live horde.
      h.post = { x: 0, z: 0, company: 0 };
      h.update(b, b.roads, 0.1, () => false);
      expect(h.teams).toHaveLength(1);
    }
    advance(b, 23);
    expect(site.mark?.target === body).toBe(true);
    if (stage !== 'waiting') {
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
    expect(supply(c, 0, 'torches')).toBe(true);
    const b = new Battle(c);
    b.begin();
    const p = b.squads[0].men.find((p) => p.ranged)!;
    p.x = 25;
    const site = mound(b, { x: 0, z: 0 }, 100);
    advance(b, 24);
    expect(site.phase).toBe('active');
    p.x = 9;
    p.z = 0;
    expect(b.pyres.order(site, [b.squads[0]])).toBe('');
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
    const s = b.squads[1], killer = s.men[5];
    const { xp } = killer.man, { merit } = s;
    b['damageMob'](zombie, 999, killer);
    expect(killer.man.xp).toBe(xp + 2);
    expect(s.merit).toBe(merit + 1);
    const count = b.kills;
    const purse = b.c.marks;
    for (let i = 0; i < 3; i++) {
      const prior = b.risen;
      advance(b, 5);
      expect(b.risen).toBe(prior);
      advance(b, 9);
      expect(b.risen).toBe(prior + 1);
      const risen = b.mobs.at(-1)!;
      expect(risen).toMatchObject({ x: 9, z: 0, kind: 'runner', fromPile: true, recycled: true });
      b['damageMob'](risen, 999, killer);
      expect(killer.man.xp).toBe(xp + 2);
      expect(s.merit).toBe(merit + 1);
      expect(b.kills).toBe(count);
      expect(b.c.marks).toBe(purse);
    }
    b.wave = b.plan.waveCounts.length;
    b['spawns'].length = 0;
    const final = b.risen;
    advance(b, 35);
    expect(b.risen).toBe(final);
  });
  it('equips only infantry, interrupts the torch on rout and keeps the wounded', () => {
    const c = newMarch(11);
    c.stores = 222;
    expect(supply(c, 0, 'torches')).toBe(true);
    expect(c.stores).toBe(214);
    expect(supply(c, 0, 'torches')).toBe(false);
    const horse = c.companies.findIndex((co) => co.arm === 'hussar' || co.arm === 'cuirassier');
    expect(horse).toBeGreaterThanOrEqual(0);
    expect(supply(c, horse, 'torches')).toBe(false);
    expect(validate(structuredClone(c))).toBe(true);
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0],
      p = s.men.find((p) => p.ranged)!;
    expect(p.ranged).toBe(true);
    const site = mound(b, { x: p.x, z: p.z - 5 });
    const patient = { ...b.corpses[0], permanent: false, transient: true };
    b.surface.archive(patient);
    advance(b, 6);
    expect(site.tended).toBe(0);
    expect(b.pyres.target(site)).toBe(site);
    expect(b.pyres.order(site, [b.squads[1]])).not.toBe('');
    expect(b.pyres.order(site, [s])).toBe('');
    advance(b, 0.3);
    expect(site.tended).toBeGreaterThan(0);
    s.routing = 5;
    advance(b, 1);
    expect(site.tended).toBe(0);
    s.routing = 0;
    advance(b, 5);
    expect(site.phase).toBe('warning');
    expect(b.pyres.order(site, [s])).toBe('');
    advance(b, 0.8);
    expect(site.toss).toBeDefined();
    expect(site.phase).toBe('warning');
    const before = b.surface.pile(site.x, site.z);
    advance(b, 1);
    expect(site.phase).toBe('burning');
    expect(b.surface.pile(site.x, site.z)).toBe(before);
    expect(b.corpses.length + b.surface.remains.length).toBe(moundSize);
    advance(b, 5.7);
    expect(b.corpses.length + b.surface.remains.length).toBe(moundSize);
    advance(b, 5);
    const left = b.corpses.length + b.surface.remains.length;
    expect(left).toBeGreaterThan(0);
    expect(left).toBeLessThan(moundSize);
    expect(b.pyres.ash.length).toBeGreaterThan(0);
    advance(b, 45);
    expect(b.surface.pending.has(patient)).toBe(true);
    expect(b.surface.pile(p.x, p.z)).toBe(0);
    expect(b.corpses).toHaveLength(0);
    expect(b.surface.remains).toHaveLength(0);
    advance(b, 60);
    expect(b.risen).toBe(0);
    expect(b.pyres.ash.length).toBeGreaterThan(0);
  });
  it('sends a soldier into range, throws across open ground and returns to his original file', () => {
    const c = newMarch(11);
    c.stores = 222;
    expect(supply(c, 0, 'torches')).toBe(true);
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0],
      p = s.men.find((q) => q.ranged)!;
    const site = mound(b, { x: p.x, z: p.z - 19 });
    expect(b.pyres.order(site, [s])).toBe('');
    const thrower = site.bearer!;
    const slot = { ...thrower.goal };
    expect(thrower.torchPost).toBeDefined();
    b.halt(s.id);
    expect(thrower.torchPost).toBeUndefined();
    expect(b.pyres.order(site, [s])).toBe('');
    for (let i = 0; i < 240 && !site.toss; i++) b.step(1 / 24);
    expect(site.toss).toBeDefined();
    expect(Math.hypot(site.toss!.from.x - site.x, site.toss!.from.z - site.z)).toBeGreaterThan(6);
    b.step(5);
    expect(site.phase).toBe('burning');
    expect(Math.hypot(slot.x - thrower.x, slot.z - thrower.z)).toBeLessThan(0.2);
  });
  it('aims at a glow beyond the original core and extinguishes a destroyed patch', () => {
    const c = newMarch(11);
    c.stores = 222;
    expect(supply(c, 0, 'torches')).toBe(true);
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0],
      p = s.men.find((q) => q.ranged)!;
    const site = mound(b, { x: 16, z: 0 });
    const edge = { ...b.corpses[0], x: 3, id: 81001, moundCells: undefined };
    b.corpses.push(edge);
    site.reach = 18;
    site.lights.push(edge);
    p.x = -5;
    p.z = 0;
    expect(b.pyres.target(edge)).toBe(site);
    expect(b.pyres.order(site, [s], edge)).toBe('');
    advance(b, 0.8);
    expect(site.toss?.to.x).toBe(3);
    advance(b, 1);
    expect(edge.burn).toBeDefined();
    b['clearBlast'](edge, 2);
    expect(edge.destroyed).toBe(true);
    expect([...site.fire!.cells.values()].every((h) => !h.until)).toBe(true);
    advance(b, 1);
    expect(b.pyres.ash).toHaveLength(0);
    expect(site.phase).toBe('warning');
    expect(site.core).toBe(moundSize);
  });
  it.each(['Rain', 'Clear skies'] as const)('models spread through a stack and across gaps in %s', weather => {
    const b = new Battle(newGrand(42));
    b.plan.weather = weather;
    b.begin();
    const line = [.9, .9, 1.9, 4.5].map((x, i): Corpse => ({
      x, z: -9, id: 7000 + i, time: 0, ci: -1, kind: 'man', angle: 0, restAngle: 0, permanent: true,
    }));
    for (const body of line) {
      b.surface.deposit(body, 1);
      b.corpses.push(body);
    }
    b.pyres.ignite({ x: .9, z: -9.84 }, .5);
    advance(b, 1);
    expect(line.filter(c => c.burn).length).toBe(1);
    advance(b, 3);
    expect(line.slice(0, 3).every(c => !!c.burn)).toBe(true);
    advance(b, 15);
    expect(line[3].burn).toBeUndefined();
  });
  it('limits incendiary ignition near a wet building while allowing a direct hit', () => {
    const b = new Battle(newGrand(41));
    b.plan.weather = 'Rain';
    b.begin();
    const mill = landmarks(b.map).find(f => f.kind === 'mill')!;
    b.pyres.ignite({x: mill.x + mill.w + 3, z: mill.z}, 4);
    expect(b.pyres.buildings.burning.has(mill)).toBe(false);
    b.pyres.ignite(mill, 4);
    expect(b.pyres.buildings.burning.has(mill)).toBe(true);
  });
  it('carries fire down a broken line of casualties beyond the original impact', () => {
    const b = new Battle(newGrand(42));
    b.begin();
    const line = [0, 2.2, 4.4, 6.6, 8.8, 11, 20.5].map((x, i): Corpse => ({
      x, z: -9, id: 7000 + i, time: 0, ci: -1, kind: 'man', angle: 0, restAngle: 0, permanent: true,
    }));
    line.forEach((body, i) => {
      b.surface.deposit(body, 1);
      if (i % 2) b.surface.archive(body);
      else b.corpses.push(body);
    });
    b.pyres.ignite(line[0], 2);
    advance(b, 15);
    for (let i = 1; i <= 5; i++)
      expect(line[i].burn!.start).toBeGreaterThan(line[i - 1].burn!.start);
    expect(b.pyres.sites[0].fire!.touches(line[5], b.time)).toBe(true);
    advance(b, 20);
    expect(line[6].burn).toBeUndefined();
    expect(b.corpses).toEqual([line[6]]);
    expect(b.surface.remains).toHaveLength(0);
  });
  it('passes fire to neighbours and new bodies but spares an isolated casualty', () => {
    const c = newMarch(11);
    c.stores = 222;
    expect(supply(c, 0, 'torches')).toBe(true);
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0],
      p = s.men.find((q) => q.ranged)!;
    const site = mound(b, { x: 2, z: 0 });
    p.x = -7;
    p.z = 0;
    const add = (x: number, id: number) => {
      const body: Corpse = {
        x,
        z: 0,
        time: b.time,
        id,
        kind: 'man',
        permanent: true,
        ci: 0,
        angle: 0,
        restAngle: 0,
      };
      b.corpses.push(body);
      b.surface.deposit(body, 1);
      return body;
    };
    const next = add(3.6, 1234),
      far = add(9, 1235);
    expect(b.pyres.order(site, [s])).toBe('');
    advance(b, 1.6);
    expect(next.burn).toBeUndefined();
    advance(b, 1);
    const fresh = add(5, 1236);
    advance(b, 4);
    expect(next.burn).toBeDefined();
    expect(fresh.burn!.start).toBeGreaterThan(next.burn!.start);
    advance(b, 52);
    expect(b.corpses).toEqual([far]);
    expect(b.pyres.sites).toHaveLength(0);
  });
  it('keeps even idle researched stretcher teams on evacuation duty', () => {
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
      advance(b, 25);
      expect(h.teams).toHaveLength(0);
      expect(site.bearer).toBeUndefined();
      expect(site.phase).toBe('warning');
    }
  });
});
describe('Guard towers', () => {
  it('provides four firing positions initially and twelve per floor at full strength', () => {
    for (const [level, floors, total] of [[1, 1, 4], [50, 4, 48]]) {
      const c = newGrand(42);
      c.baggage!.rank.guard = level;
      const tower = new Battle(c).towers[0];
      expect(tower.floors).toBe(floors);
      expect(tower.sentries).toBe(total);
      const posts = Array.from({length: total}, (_, i) => sentryPosition(tower, i));
      expect(new Set(posts.map(p => JSON.stringify(p))).size).toBe(total);
      expect(posts.every(p => Math.abs(p.x - tower.x) < tower.w)).toBe(true);
    }
  });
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
    expect(b.towers.every(t => t.floors === 2 && t.sentries === 14)).toBe(true);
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

describe('Blast and rot', () => {
  it('hits living targets across the splash but only clears remains at the centre', () => {
    const b = new Battle(newGrand(42));
    b.begin();
    const site = mound(b, { x: 0, z: -9 });
    const at = { x: 1.6, z: -9 };
    const body: Corpse = { ...at, id: 30000, time: 0, kind: 'man', ci: 0, angle: 0, permanent: true };
    b.surface.deposit(body, 1);
    b.corpses.push(body);
    const target = b.revenant({ x: 2.85, z: -9 }, 'lost', 0);
    const hp = target.health;
    b.hostiles.update(b.mobs);
    const shot = launch(b.map, b.squads[0].men[0], at, 5, 1, () => 0.5, 3, 'explosive');
    Object.assign(shot, at, { t: 1 });
    b['ballContact'](shot, undefined);
    expect(target.health).toBeLessThan(hp);
    expect(b.corpses).not.toContain(body);
    expect(b.pyres.sites).toContain(site);
    expect(b.surface.pile(0, -9)).toBeGreaterThan(0);
  });
  it.each(['round', 'explosive'] as const)('resolves %s against a mixed live and archived mound', (shell) => {
    const b = new Battle(newGrand(42));
    b.begin();
    const at = { x: 0, z: -9 },
      site = mound(b, at, 40);
    const patient: Corpse = {
      ...at,
      id: 200000,
      time: 0,
      kind: 'man',
      ci: 0,
      angle: 0,
      transient: true,
      patient: 'friendly',
    };
    b.surface.archive(patient);
    const outside: Corpse = { ...patient, x: 12, patient: undefined, transient: false, permanent: true };
    b.surface.archive(outside);
    const owner = b.squads[0].men[0];
    const shot = launch(b.map, owner, at, 5, 1, () => 0.5, 3, shell);
    Object.assign(shot, at, { t: 1 });
    b['ballContact'](shot, undefined);
    expect(b.surface.pending.has(patient)).toBe(true);
    expect(b.surface.remains).toContain(outside);
    expect(b.pyres.sites.includes(site)).toBe(shell === 'round');
    expect(b.surface.pile(at.x, at.z) > 0).toBe(shell === 'round');
    expect(b.corpses.length + b.surface.remains.length).toBe(shell === 'round' ? 41 : 1);
  });
  it('cancels an in-progress rise and leaves distant cells intact', () => {
    const b = new Battle(newGrand(42));
    b.begin();
    const at = { x: 0, z: -9 };
    mound(b, at);
    advance(b, warningTime + 0.2);
    expect(b.restless.length).toBeGreaterThan(0);
    b['clearBlast'](at, 3);
    advance(b, 20);
    expect(b.risen).toBe(0);
    expect(b.restless.length + b.pyres.sites.length + b.corpses.length + b.surface.remains.length).toBe(0);
  });
});

describe('Zombies from corpse piles', () => {
  it('wanders, chases a living soldier inside 5.5 m, then resumes walking', () => {
    const b = new Battle(newGrand(31));
    b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
    b.begin();
    b.countdown = 200;
    // Isolate sight from the separate response to nearby shooting.
    for (const s of b.squads) b.setFire(s.id, 'hold');
    for (const x of [0, 2])
      b.stirFromPile({ x, z: -60, id: 30000 + x, time: 0, kind: 'man', ci: 0, angle: 0 });
    advance(b, 2);
    const z = b.mobs.find((m) => m.fromPile)!;
    const p = b.squads[0].men[5];
    const approach = (distance: number) => {
      const goal = { x: z.x, z: z.z + distance };
      Object.assign(p, goal, { goal });
      b.step(0.2);
    };
    approach(6);
    expect(z.wander).toBeDefined();
    expect(Math.hypot(z.vx, z.vz)).toBeGreaterThan(0);
    approach(5);
    expect(z.wander).toBeUndefined();
    expect(z.vz).toBeGreaterThan(1);
    approach(6);
    expect(z.wander).toBeDefined();
    expect(Math.hypot(z.vx, z.vz)).toBeLessThan(0.8);
  });

  it('clears the final wave with an active pile zombie and another still rising', () => {
    const b = new Battle(newGrand(31));
    b.plan.waveCounts = [0];
    b.plan.regiments = [0];
    b.plan.total = 0;
    b.begin();
    const p = b.squads[0].men[5];
    const body = { x: p.x, z: p.z, id: 30000, time: 0, kind: 'man' as const, ci: 0, angle: 0 };
    b.stirFromPile(body);
    advance(b, 2);
    b.stirFromPile({ ...body, id: 30001 });
    expect(b.mobs.some((m) => m.fromPile)).toBe(true);
    expect(b.remaining).toBe(0);
    b.step(0.2);
    expect(b.victorySeconds).toBeGreaterThan(0);
    expect(b.kills).toBe(0);
    expect(b.routed).toBe(0);
    expect(b.remaining).toBe(0);
  });
});

describe('Company torches', () => {
  it('converts a legacy appointment to permanent gear without charging or losing the soldier', () => {
    const c = newMarch(15);
    for (const co of c.companies) Reflect.deleteProperty(co.gear, 'torches');
    const veteran = c.roster.find((m) => m.company === 0 && m.role === 'private')!;
    veteran.role = 'torch';
    veteran.xp = 42;
    const price = c.stores;
    expect(validate(c)).toBe(true);
    const b = new Battle(c);
    expect(c.stores).toBe(price);
    expect(veteran).toMatchObject({ role: 'private', xp: 42 });
    expect(b.squads[0].men.find((p) => p.man === veteran)?.ranged).toBe(true);
    expect(c.companies[0].gear.torches).toBe(1);
    expect(c.companies[1].gear.torches).toBe(0);
    expect(supply(c, 0, 'torches')).toBe(false);
    expect(validate(c)).toBe(true);
  });

  it('sends different soldiers on concurrent orders even while the company reloads', () => {
    const c = newMarch(11);
    c.stores = 8;
    expect(supply(c, 0, 'torches')).toBe(true);
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0];
    const [a, d] = s.men.filter((p) => p.ranged && p.man.role === 'private').slice(0, 2);
    for (const p of s.men) p.recovery = 7;
    Object.assign(a, { x: -5, z: 0 });
    Object.assign(d, { x: 5, z: 0 });
    expect(b.pyres.orderAt(a, [s])).toBe('');
    expect(b.pyres.orderAt(d, [s])).toBe('');
    const sites = b.pyres.sites;
    expect(sites[0].bearer).toBe(a);
    expect(sites[1].bearer).toBe(d);
    advance(b, 0.8);
    expect(sites.filter((site) => site.toss)).toHaveLength(2);
    expect(c.stores).toBe(0);
    expect(a.man.role).toBe('private');
    expect(d.man.role).toBe('private');
  });
});

it('requires both a minimum body count and a dense centre before the first rise', () => {
  const b = new Battle(newMarch(11));
  b.begin();
  let serial = 0;
  function drop(x: number, z: number) {
    const body: Corpse = { x, z, time: 0, id: ++serial, ci: 0, kind: 'man', angle: 0 };
    b.corpses.push(body);
    b['bury'](body);
    return body;
  }
  for (let i = 0; i < 35; i++) drop(20, 0);
  for (let i = 0; i < 11; i++) drop(0, 0);
  for (let i = 0; i < 30; i++) drop(Math.sin(i) * 4, Math.cos(i) * 4);
  advance(b, 60);
  expect(b.pyres.sites).toHaveLength(0);
  expect(b.risen).toBe(0);
  const last = drop(0, 0);
  expect(b.pyres.sites).toHaveLength(1);
  expect(b.pyres.sites[0].core).toBe(42);
  last.destroyed = true;
  advance(b, 60);
  expect(b.risen).toBe(0);
  drop(0, 0);
  advance(b, 52);
  expect(b.risen).toBeGreaterThan(0);
});

it('puts out exposed zombies in rain once they escape the fire', () => {
  const b = new Battle(newGrand(42));
  b.plan.weather = 'Rain';
  b.begin();
  b.countdown = 100;
  for (const s of b.squads) b.setFire(s.id, 'hold');
  const z = b.revenant({ x: 0, z: -16 }, 'lost', 0);
  b.scorch(p => p === z);
  b.step(2);
  expect(z.burning).toBeUndefined();
  expect(z.health).toBeGreaterThan(0);
  expect(z.health).toBeLessThan(z.max);
});

it('keeps an ignited zombie burning even after it leaves the fire', () => {
  const b = new Battle(newMarch(11));
  b.begin();
  const z = b.revenant({ x: 0, z: -16 }, 'lost', 0);
  b.scorch(p => p === z);
  expect(z.burning).toBeDefined();
  b.step(0.5);
  expect(z.health).toBeLessThan(z.max);
  expect(z.health).toBeGreaterThan(0);
  b.step(3);
  expect(z.health).toBeLessThanOrEqual(0);
});

it('only gives horse cover across the pile and removes it with the bodies', () => {
  const { surface } = new Battle(newMarch(11));
  const from = { x: 0, z: -10 }, target = { x: 0, z: 2 };
  const horses: Corpse[] = Array.from({length: 5}, (_, id) => ({
    id, x: 0, z: 0.84, angle: 0, restAngle: 0, mounted: true, permanent: true, time: 0, ci: 0, kind: 'man',
  }));
  surface.deposit(horses[0], 1);
  const single = surface.horseCover(from, target);
  for (const horse of horses.slice(1)) surface.deposit(horse, 1);
  expect(surface.horseCover(from, target)).toBeGreaterThan(single);
  expect(surface.horseCover(from, target)).toBeLessThanOrEqual(0.4);
  expect(surface.horseCover({ x: 0, z: 10 }, target)).toBe(0);
  for (const horse of horses) surface.unearth(horse);
  expect(surface.horseCover(from, target)).toBe(0);
});
