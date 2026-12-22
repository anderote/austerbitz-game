import { expect, it } from 'vitest';
import { Battle, STEP, type Corpse } from './battle';
import { formColumns } from './columns';
import { identity, validCurse } from './blight';
import { newMarch, oldForts } from './regiment';
import { deployLine } from './deployment';
import { arena, fieldIndex, water, type Point } from './world';
import { EnemyLine } from './enemy-drill';
import { Manoeuvres } from './field-manoeuvres';

function field(day = 7, seed = 23) {
  const c = newMarch(seed);
  c.night = day;
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  b['spawns'].length = 0;
  b.mobs.length = 0;
  b.countdown = 300;
  return b;
}

function garrison(b: Battle, at: Point) {
  for (const [i, entry] of formColumns(b.map, 1, 1, 1, 60).slice(0, 8).entries())
    b['spawn']({ ...entry, x: at.x + (i % 4), z: at.z - 1 - Math.floor(i / 4), kind: 'lost' });
}

function siege(b: Battle) {
  const s = b.squads[0],
    d = b.blight!.unrest;
  const at = { ...s.at };
  garrison(b, at);
  for (let j = 0; j < 24; j++)
    b.revenant({ x: at.x + (j % 6), z: at.z - 3 - Math.floor(j / 6) }, 'lost', at.x);
  for (const t of [12, 13]) {
    b.time = t;
    d.update();
  }
  b['clock'] = Math.round(13 / STEP);
  return d;
}

it('requires danger to both sides, clears active targets, then lets each army shoot again', () => {
  const b = field();
  const d = siege(b);
  expect(d.offeredNow).toBe(true);
  const red = b.mobs[1],
    blue = b.squads[0].men[0];
  blue.target = red;
  red.troop!.target = blue;
  expect(d.respond(true)).toBe(true);
  expect(d.respond(false)).toBe(false);
  expect(blue.target).toBeUndefined();
  expect(red.troop!.target).toBeUndefined();
  expect(b.mark(0, red)).toBe(false);
  b.step(0.3);
  expect(b.ceasefire).toBe(true);
  expect(b.mobs.some((m) => m.troop && m.troop.target && 'hp' in m.troop.target)).toBe(false);
  expect(b.men.some((p) => p.target?.troop)).toBe(false);
  expect(b.hostiles.near(red, 75).some((p) => p.troop)).toBe(false);
  expect(b.hostiles.near(red, 75).some((p) => !p.troop)).toBe(true);
  expect(b.mobs.some((m) => m.troop && m.health > 0)).toBe(true);
  b['clock'] = Math.floor(43 / STEP);
  b.step(0.4);
  expect(b.ceasefire).toBe(false);
  expect(b.hostiles.near(red, 75).some((p) => p.troop)).toBe(true);
  expect(b.blight!.report.ceasefire).toBe(true);
  expect(b.orders?.pact).toBeUndefined();
});

it('honours the Mozhaisk terms until the last Russian has left, including later waves', () => {
  const b = field(5), o = b.orders!;
  expect(o.step?.action).toBe('accord');
  garrison(b, o.sites.line);
  const blue = b.men[0], red = b.mobs[0];
  red.troop!.unit.number = 4; // This formation withdraws instead of volunteering.
  blue.target = blue.pursuit = red;
  red.troop!.target = blue;
  o.time = o.step!.seconds;
  expect(o.respond(true)).toBe(true);
  expect(blue.target).toBeUndefined();
  expect(blue.pursuit).toBeUndefined();
  expect(red.troop!.target).toBeUndefined();
  expect(b.ceasefire).toBe(true);
  expect(b.mark(0, red)).toBe(false);
  b['clock'] = Math.round(58 / STEP);
  garrison(b, o.sites.upper);
  b.step(0.4);
  expect(b.ceasefire).toBe(true);
  expect(b.blight!.unrest.truce).toBe(false);
  expect(b.mobs.some((m) => m.troop && m.health > 0 && m.troop.unit.retreat)).toBe(true);
  expect(b.hostiles.near(o.sites.upper, 15).some((m) => m.troop)).toBe(false);
  expect(o.threat(o.sites.upper, 14)).toBe(0);
});

it('does not turn a refusal, a silence or a one-sided attack into an alliance', () => {
  const a = field(),
    da = siege(a);
  expect(da.respond(false)).toBe(true);
  expect(a.ceasefire).toBe(false);
  a.time = 38;
  da.update();
  expect(da.offeredNow).toBe(false);
  const b = field(),
    db = siege(b);
  b.time = 35;
  expect(db.respond(true)).toBe(false);
  const c = field();
  const { x, z } = c.squads[0].at;
  garrison(c, { x: 40, z: -91 });
  for (let j = 0; j < 24; j++) c.revenant({ x: x + (j % 7), z: z - (j % 4) }, 'lost', x);
  for (const t of [15, 17, 18]) {
    c.time = t;
    c.blight!.unrest.update();
  }
  expect(c.blight!.unrest.offeredNow).toBe(false);
});

it('brings just one warned column down a side road after sustained artillery, respecting the first rising', () => {
  const b = field(4),
    d = b.blight!.unrest;
  const pos = { x: 22, z: 0 };
  for (let i = 0; i < 30; i++) {
    b.time = i;
    d.gunfire(pos);
  }
  expect(d.wave).toBeUndefined();
  b.wave = 2;
  for (let i = 0; i < 10; i++) d.gunfire(pos);
  expect(d.wave).toBeUndefined();
  b.time += 3;
  d.gunfire(pos);
  const w = d.wave!;
  expect(w).toMatchObject({ wing: 1, count: 0 });
  expect(w.x).toBeGreaterThan(arena(b.map).right - 10);
  b.time = w.due - 0.5;
  d.update();
  expect(b.mobs).toHaveLength(0);
  for (let i = 0; i < 40; i++) {
    b.time += 0.5;
    d.update();
    d.gunfire(pos);
  }
  expect(b.mobs).toHaveLength(w.total);
  expect(d.wave).toBeUndefined();
  expect(b.mobs.every((m) => !!m.drawn && m.x > arena(b.map).right - 13 && !water(m.x, m.z, b.map))).toBe(
    true,
  );
  expect(b.blight!.report.strays).toBe(w.total);
});

it('leaves the dead dormant until the right time, and never replaces a burned or missing body', () => {
  const b = field(),
    d = b.blight!.unrest;
  const from = (id: number): Corpse => ({
    x: 5,
    z: -19,
    angle: 0,
    kind: 'man',
    time: 1,
    id,
    ci: 0,
    echo: identity(b.c, b.men[0].man),
  });
  for (let i = 1; i < 360; i++) d.listen(from(i));
  const group = d['sleepers'];
  expect(group.length).toBeGreaterThan(3);
  expect(group.length).toBeLessThanOrEqual(12);
  const [fallen, ash, absent, patient] = group.map((q) => q.body);
  b.corpses.push(fallen, ash, patient);
  ash.burn = { start: 1, end: 2 };
  patient.patient = 'friendly';
  d.update();
  expect(b.restless).toHaveLength(0);
  b.time = 45;
  d.update();
  expect(b.restless.map((r) => r.from)).toEqual([fallen]);
  expect(absent.stirring).toBeUndefined();
  expect(b.blight!.report.sleepers).toBe(1);
  expect(validCurse(b.c, b.blight!.report)).toBe(true);
  b.time += 10;
  b['wake']();
  expect(b.mobs[0].fromPile).toBe(true);
  expect(b.mobs[0].echo?.person).toBe(fallen.echo!.person);
});

it('can wake a quiet village by patrolling it or by firing nearby', () => {
  const b = field(7),
    d = b.blight!,
    post = d.sources[0];
  Object.assign(post, { kind: 'village', sleeping: 84, x: 38, z: -49 });
  b.time = 4;
  expect(d.unrest.disturbed(post)).toBe(false);
  Object.assign(b.men[1], { x:post.x, z:post.z });
  b.friends.update(b.men);
  expect(d.unrest.disturbed(post)).toBe(true);
  b.friends.update([]);
  d.unrest.gunfire({ x: 46, z: -43 });
  expect(d.unrest.disturbed(post)).toBe(true);
  d.update();
  expect(d.signal).toBe(post);
  expect(post.phase).toBe('stirring');
  expect(post.due - b.time).toBeGreaterThan(20);
});

it('gives an isolated enemy formation a withdrawal route away from a swarm', () => {
  const b = field();
  const q = new EnemyLine(formColumns(b.map, 1, 1, 1, 90)[0].troop.unit);
  q.alive = 90;
  Object.assign(q.at, { x: 13, z: -31 });
  for (let i = 0; i < 10; i++) b.revenant({ x: 13 + (i % 4), z: -31 + (i % 3) }, 'lost', 0);
  const staff = new Manoeuvres('rush');
  staff.apply(b, [q], []);
  expect(q.position?.task).toBe('Change sector');
  expect(q.position?.z).toBeLessThan(q.at.z);
});
