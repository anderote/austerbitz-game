import { describe, expect, it, vi } from 'vitest';
import { Battle, type Man } from './battle';
import { newGrand, newMarch, nextDay, validate } from './regiment';
import { identity } from './blight';
import { dist2, type Point } from './world';
import { medicalTent } from './camp';

function hospital(c = newGrand(31)) {
  const b = new Battle(c);
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 400;
  for (const s of b.squads) b.setFire(s.id, 'hold');
  const h = b.hospital!, tent = medicalTent(b.map);
  const wound = (p: Man, distance: number, offset = 0) => {
    Object.assign(p, { x: tent.x + offset, z: tent.z - distance });
    vi.spyOn(b, 'rng').mockReturnValueOnce(0.01);
    b['hurtMan'](p, 1e4);
  };
  const dispatch = () => h.update(b, b.roads, 0, () => false);
  return { b, h, tent, wound, dispatch };
}
function turn(b: Battle, p: Man) {
  Object.assign(p, { x: 0, z: -7 });
  b.turnFromRot(p);
  b.step(0.8);
  const z = b.mobs.find(m => m.former === p.man)!;
  expect(z.fromPile).toBe(true);
  return z;
}

describe('Safe stretcher runs', () => {
  it('chooses the nearest wounded even on the third trip, instead of queue order', () => {
    const { b, h, wound, dispatch } = hospital();
    const [a, d, e, f] = b.squads[0].men.slice(12, 16);
    wound(a, 36); wound(d, 25); wound(e, 8); wound(f, 15);
    for (let i = 0; i < 3; i++) {
      dispatch();
      b.time += 0.2;
    }
    expect(h.teams.map(t => t.casualty.man.man.id)).toEqual([e, f, d].map(p => p.man.id));
  });
  it('leaves a hot pickup alone and detours around a live cluster on the way to a safe one', () => {
    const { b, h, tent, wound, dispatch } = hospital();
    const [guarded, safe] = b.squads[0].men.slice(11,13);
    wound(guarded, 17); wound(safe, 35);
    b.revenant(guarded, 'lost', 0);
    const threat = b.mobs.at(-1)!;
    Object.assign(threat, { x: tent.x, z: tent.z - 17 });
    dispatch();
    expect(h.teams).toHaveLength(1);
    const t = h.teams[0];
    expect(t.casualty.man).toBe(safe);
    expect(t.path.length).toBeGreaterThan(2);
    const check = (a: Point, end: Point) => {
      for (let i = 0; i <= 32; i++) {
        const p = { x: a.x + (end.x - a.x) * i / 32, z: a.z + (end.z - a.z) * i / 32 };
        expect(dist2(threat, p)).toBeGreaterThan(7.6 ** 2);
      }
    };
    t.path.forEach((p,i) => check(i ? t.path[i-1] : t, p));
    expect(b.roads.clear(t, safe)).toBe(true);
    threat.health = 0;
    b.time += 0.5;
    dispatch();
    expect(h.teams[1]?.casualty.man).toBe(guarded);
  });
  it('can slip past a straggler but defers a pickup surrounded by a crowd', () => {
    const { b,h,wound,dispatch } = hospital();
    const [p,q] = b.squads[0].men.slice(11,13);
    wound(p, 21, -18); wound(q, 21, 18);
    for (let i=0; i<8; i++) {
      const m = b.revenant(p,'lost',0);
      Object.assign(m,{ x:p.x-5, z:p.z+i*.4, speed:0 });
    }
    Object.assign(b.revenant(q,'lost',0),{ x:q.x+6, z:q.z, speed:0 });
    for (let i=0; i<5; i++) { dispatch(); b.time += .5; }
    expect(h.teams.length).toBe(1);
    expect(h.teams[0].casualty.man).toBe(q);
    expect(h.waiting[0].man).toBe(p);
  });
  it('takes a fresh look when a horde cuts a route already in use', () => {
    const { b, h, tent, wound, dispatch } = hospital();
    wound(b.squads[0].men[11], 38);
    dispatch();
    const t = h.teams[0];
    t.path.shift();
    const oldPath = t.path;
    b.revenant({ x: tent.x, z: tent.z - 18 }, 'lost', 0);
    b.time += 0.5;
    dispatch();
    expect(t.path).not.toBe(oldPath);
    expect(t.path.length).toBeGreaterThan(1);
  });
});

describe('Recovering our own risen', () => {
  it('keeps a soldier recoverable after a blue flame kill and awards the thrower XP', () => {
    const { b, h } = hospital();
    const s = b.squads[0], p = s.men[10], bearer = s.men[5];
    const z = turn(b, p), xp = bearer.man.xp;
    z.health = z.max / 18;
    b.blueFire(z, 3.5, bearer);
    b.step(0.25);
    expect(z.health).toBeLessThanOrEqual(0);
    expect(bearer.man.xp).toBe(xp + 2);
    const casualty = h.teams[0]?.casualty ?? h.waiting[0];
    expect(casualty.man).toBe(p);
    expect(casualty.body.burn).toBeUndefined();
    b.step(65);
    expect(h.returned).toBe(1);
    expect(s.men.filter(q => q.man === p.man)).toHaveLength(1);
    expect(b.lost).not.toContain(p.man.id);
  });
  it('shoots a turned soldier, carries him, treats him and returns the same man to his line', () => {
    const { b, h } = hospital();
    const s = b.squads[1], p = s.men[10];
    p.man.xp = 67;
    const z = turn(b, p);
    expect(b.lost).toContain(p.man.id);
    expect(h.waiting).toHaveLength(0);
    // Optional posts and other units can survey the threat before the volley.
    expect(b.rescueRoutes.mask(b.roads, true)).toBeDefined();
    z.health = 1;
    b.setFire(s.id, 'free');
    for (let i = 0; i < 50 && z.health > 0; i++) b.step(0.25);
    expect(s.shots).toBeGreaterThan(0);
    expect(z.health).toBeLessThanOrEqual(0);
    expect(h.teams[0].casualty.man).toBe(p);
    expect(p.man.fallen).toBe(b.c.night);
    expect(b.hurt).not.toContain(p.man.id);
    for (let i = 0; i < 150 && !h.teams[0]?.loaded; i++) b.step(0.25);
    expect(h.teams[0].loaded).toBe(true);
    expect(p.man.fallen).toBe(0);
    expect(b.lost).not.toContain(p.man.id);
    expect(b.hurt).toEqual([p.man.id]);
    expect(s.men).not.toContain(p);
    b.step(60);
    expect(h.returned).toBe(1);
    expect(s.men.filter(q => q.man === p.man)).toHaveLength(1);
    expect(p.hp).toBe(p.max);
    expect(p.man.xp).toBeGreaterThanOrEqual(67);
    expect(b.hurt).toHaveLength(0);
    b['finish'](true);
    expect(validate(JSON.parse(JSON.stringify(b.c)))).toBe(true);
  });
  it.each(['fire', 'retreat', 'loaded'] as const)('counts a loss exactly once at %s', situation => {
    const { b, h } = hospital();
    const p = b.squads[1].men[10], z = turn(b, p);
    b['damageMob'](z, 1e4, b.squads[0].men[2]);
    const body = h.waiting[0].body;
    if (situation === 'fire') {
      b.scorch(q => q === body);
      expect(h.waiting).toHaveLength(0);
    }
    if (situation === 'loaded') {
      for (let i = 0; i < 150 && !h.teams[0]?.loaded; i++) b.step(0.25);
      h.interrupted(b, h.teams[0]);
      expect(h.waiting[0].body.patient).toBe('friendly');
    }
    b['finish'](true);
    const carried = situation === 'loaded';
    expect(b.lost).toEqual(carried ? [] : [p.man.id]);
    expect(b.hurt).toEqual(carried ? [p.man.id] : []);
    expect(validate(b.c)).toBe(true);
  });
  it('never recruits enemies, lookalikes, or shades of a living soldier', () => {
    const { b, h } = hospital();
    const p = b.squads[1].men[10];
    for (const russian of [false, true]) {
      b.stirFromPile({ id: p.man.id, kind: 'man', ci: -1, x: 0, z: -8, angle: 0, russian, time: b.time });
      b.step(0.8);
      b['damageMob'](b.mobs.at(-1)!, 1e4, p);
    }
    expect(h.received).toBe(0);
  });
  it('can treat a named veteran who fell on a previous day', () => {
    const c = newMarch(51);
    const original = c.roster.find(m => m.company === 1 && m.role === 'private')!;
    while (c.night < 5) {
      const day = new Battle(c);
      day.begin();
      if (c.night === 4) day.turnFromRot(day.men.find(p => p.man === original)!);
      day['finish'](true);
      nextDay(c);
    }
    const { b, h } = hospital(c);
    expect(original.fallen).toBe(4);
    b['spawn']({ time: 0, x: 0, z: -7, goal: 0, kind: 'lost', echo: identity(c, original) });
    b['damageMob'](b.mobs.at(-1)!, 1e4, b.squads[0].men[1]);
    expect(h.waiting[0].man.man).toBe(original);
    b.step(64);
    expect(h.returned).toBe(1);
    expect(b.squads[1].men.filter(p => p.man === original)).toHaveLength(1);
    b['finish'](true);
    expect(validate(c)).toBe(true);
  });
});
