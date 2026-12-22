import { describe, it, expect } from 'vitest';
import { Battle, type Appearance } from './battle';
import { newMarch, newGrand, nextDay, validate, treat } from './regiment';
import { casualtyTally } from './returns';
import { identity, echoName, expandIsolation, purge, curseCount, formerEnemy } from './blight';
import { horseBody } from './close-order';
import { mounted, risen } from './orchard/figures';
import { figures } from './orchard/parade';
import { risenModel } from './orchard/field';
import { hollowColumns } from './columns';
import { water } from './world';
import { kit } from './people';

function march(day = 5) {
  const c = newMarch(271);
  while (c.night < day) {
    const b = new Battle(c);
    b.begin();
    b['finish'](true);
    nextDay(c);
  }
  return c;
}
function fight(c = march()) {
  const b = new Battle(c);
  b.begin();
  b['spawns'].length = 0;
  b.countdown = 200;
  return b;
}
describe('The second rising', () => {
  it('begins at Borodino and places the warnings on dry, accessible ground', () => {
    expect(new Battle(march(3)).blight).toBeUndefined();
    const b = fight(march(4));
    b.step(1);
    expect(b.blight?.signal).toBeUndefined();
    b.wave = 2;
    b.step(1);
    expect(b.blight?.signal).toBeDefined();
    const c = newGrand(101);
    const kinds = new Set<string>();
    for (let i = 105; i <= 144; i++) {
      c.night = i;
      const next = new Battle(c);
      expect(next.blight!.sources.length).toBeGreaterThan(0);
      for (const s of next.blight!.sources) {
        expect(water(s.x, s.z, next.map)).toBe(false);
        kinds.add(s.kind);
      }
    }
    expect(kinds.has('village')).toBe(true);
    expect(kinds.has('grave')).toBe(true);
  });
  it('lets a stationary company prevent a rising and counts only the ones that crossed', () => {
    const b = fight();
    b.step(0.4);
    const t = b.blight!.signal!;
    expect(t.phase).toBe('stirring');
    Object.assign(t, b.squads[0].at);
    b.step(5.3);
    expect(t.phase).toBe('sealed');
    expect(b.blight!.report.sealed).toBe(1);
    expect(b.blight!.report.awoken).toBe(0);
    const second = fight();
    second.step(0.4);
    const other = second.blight!.signal!;
    Object.assign(other, { due: 0.6, x: -31, z: -43 });
    second.step(1.5);
    expect(other.phase).toBe('rising');
    expect(second.blight!.report.awoken).toBe(other.size - other.left);
    expect(second.mobs.length).toBeGreaterThan(6);
    expect(second.mobs.some(horseBody)).toBe(false);
    expect(second.blight!.report.riders).toBe(0);
  });
  it('keeps riders in living armies but raises all their remnants on foot', () => {
    const b = fight();
    const entries: Appearance[] = Array.from({ length: 40 }, () => ({
      x: 0, z: -20, goal: 0, kind: 'runner', time: 0,
    }));
    b.blight!.muster(entries);
    for (const a of entries) b['spawn'](a);
    expect(b.mobs.some(horseBody)).toBe(false);
    expect(figures.some(([f]) => risen(f) && mounted(f))).toBe(false);
    const rider = b.men.find((p) => p.gallop !== undefined && p.man.role === 'private')!;
    expect(horseBody(rider)).toBe(true);
    const enemy = formerEnemy(b, { role: 'horse', unit: {} } as NonNullable<Appearance['troop']>);
    for (const e of [enemy, identity(b.c, rider.man)]) {
      expect(risenModel(b, 'lost', 1, e)).toBe('fallen');
    }
  });
  it('preserves a fallen veteran’s name, ribbons and coat, and records a single return', () => {
    const c = march(),
      v = c.roster[2];
    v.xp = 322;
    v.fallen = 3;
    v.personal = { ...v.personal, medals: ['valour', 'promise'] };
    const b = fight(c),
      d = b.blight!;
    b.step(0.25);
    const s = d.signal!;
    Object.assign(s, { due: 0.3, x: 28, z: -36 });
    b.step(0.6);
    const mob = b.mobs.find((m) => m.echo?.person === v)!;
    expect(mob.echo!.medals).toBe(2);
    expect(mob.echo!.coat).toBe(identity(c, v).coat);
    expect(echoName(mob.echo!)).toContain(v.name);
    expect(b.squads[v.company].men.some((p) => p.man === v)).toBe(false);
    b['damageMob'](mob, 10000, b.squads[1].men[4]);
    expect(d.report.quieted).toContain(v.id);
    expect(v.fallen).toBe(3);
    b['finish'](true);
    nextDay(c);
    expect(validate(c)).toBe(true);
    const q = fight(c);
    expect(q.blight!['interred']).not.toContain(v);
    q['finish'](true);
    c.history.at(-1)!.curse!.quieted = [v.id];
    expect(validate(c)).toBe(false);
  });
  it('keeps corrupted colours tied to their own section and exposes a recoverable trophy', () => {
    const b = fight(),
      d = b.blight!;
    const arr: Appearance[] = hollowColumns(b.map, 0, 40, 43);
    d.muster(arr);
    const flags = arr.filter((a) => a.echo?.role === 'flag');
    expect(flags).toHaveLength(2);
    expect(arr[0].echo!.file).toBe(flags[0].echo!.file);
    expect(arr[0].echo!.file).not.toBe(flags[1].echo!.file);
    b['spawn']({ ...flags[0], x: 0, z: -8 });
    b['damageMob'](b.mobs[0], 10000, b.squads[0].men[0]);
    expect(arr[0].echo!.file!.alive).toBe(false);
    expect(arr[20].echo!.file!.alive).toBe(true);
    expect(b.duty!.drops.find((p) => p.colours)?.colours?.corrupt).toBe(true);
  });
  it('isolates only wounded men, rewards a working ward and clears the rest in camp', () => {
    const c = march(),
      b = fight(c),
      d = b.blight!;
    const sample = b.squads[1].men.slice(4, 13);
    for (const p of sample) {
      p.hp = 0;
      b.hurt.push(p.man.id);
      d.wound(p, true);
    }
    d.tend(sample[0]);
    expect(d.report.cleansed).toBe(1);
    expect(expandIsolation(c)).toBe(false);
    expect(purge(c)).toBe(0);
    b['finish'](true);
    nextDay(c);
    expect(validate(c)).toBe(true);
    expect(curseCount(c)).toBe(8);
    expect(treat(c, sample[1].man)).toBe(false);
    const before = c.baggage!.supplies;
    expect(purge(c)).toBe(8);
    expect(c.baggage!.supplies).toBe(before - 1);
    expect(curseCount(c)).toBe(0);
    expect(expandIsolation(c)).toBe(true);
    const next = fight(c),
      p = next.squads[2].men[0];
    p.hp = 0;
    next.hurt.push(p.man.id);
    next.blight!.wound(p, true);
    expect(next.blight!.isolation).toBe(1);
    next['finish'](true);
    nextDay(c);
    expect(curseCount(c)).toBe(0);
    expect(validate(c)).toBe(true);
    c.baggage!.isolation = 4;
    expect(validate(c)).toBe(false);
  });
  it('distinguishes a company’s returned wounded from permanent losses in the report', () => {
    const b = fight();
    const s = b.squads[0];
    s.discipline.holding = 10;
    s.discipline.marching = 8;
    b.lost.push(s.men[0].man.id);
    b.hurt.push(s.men[1].man.id, s.men[2].man.id);
    b['finish'](true);
    expect(casualtyTally(b.report!.companies![0])).toEqual([18, 15, 2, 1]);
  });
  it('uses distinct instanced models with complete buffers', () => {
    for (const id of [
      'blackSilk',
      'burial',
      'lamp',
      'pin',
      'wraith',
      'deadDrum',
      'devoured',
    ] as const) {
      const g = kit(id, true);
      expect(g.index!.count).toBeGreaterThan(30);
      for (const a of Object.values(g.attributes)) expect(a.count).toBe(g.attributes.position.count);
    }
  });
});
