import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { practiceField } from './scenarios';
import { country, obstruction } from './geography';
import { groveTrees } from './groves';
import { fork, brook, crossings } from './world';
import { fieldRole } from './colour-party';
import { localHouse } from './regional-art';
import { Sculpt } from './mesh';

function opening(slug: string) {
  const b = new Battle(practiceField('#battle-' + slug)!);
  expect(b.begin()).toBe(true);
  return b;
}

describe('From the Saale to the Baltic', () => {
  it('allows five passages under the Brandenburg Gate and keeps the four rows of limes in order', () => {
    const b = opening('berlin'),
      land = country(b.map);
    const posts = land.features.filter((f) => f.finish === 'brandenburg');
    expect(posts).toHaveLength(6);
    for (const x of [-15.5, -8.5, 0, 8.5, 15.5]) expect(obstruction(x, -44, b.map, 0.85)).toBeUndefined();
    const rows = land.features.filter((f) => f.finish === 'avenue').flatMap((f) => groveTrees(f, b.map));
    expect(new Set(rows.map((t) => t.x)).size).toBe(4);
    expect(rows.length).toBeGreaterThan(48);
    expect(new Set(rows.map((t) => t.trunk)).size).toBe(rows.length);
  });
  it('keeps Berlin open indefinitely and selects a company with a surviving officer or bearer', () => {
    const b = opening('berlin'),
      o = b.orders!,
      s = b.squads[0];
    expect(o.active).toBe(true);
    expect(b.blight).toBeUndefined();
    expect(b.plan.total).toBe(0);
    expect(b.ceasefire).toBe(true);
    expect(b.attackGround(8, o.sites.gate)).toBe(false);
    b.step(4);
    expect(b.mobs).toHaveLength(0);
    expect(b.canConclude).toBe(false);
    s.officer = false;
    for (const p of s.men) if (fieldRole(p) === 'bearer') p.fieldRole = 'private';
    const next = o.detailFor(s, o.marks[0]);
    expect(o.summary).toMatch(/bearer/);
    expect(next.id).not.toBe(s.id);
    expect(next.id).toBeLessThan(6);
    expect(o.eligible(next)).toBe(true);
    expect(b.move(next.id, { ...next.order, ...o.destination(o.marks[0]), files: 9 })).toBe(true);
    b.step(40);
    expect(o.index).toBe(1);
    expect(o.rearGuard?.party).toBe(next);
    expect(o.result()?.pact).toBeUndefined();
  });
  it('allows a lone surviving company to inspect both guard posts in succession', () => {
    const c = practiceField('#battle-berlin')!;
    c.roster = c.roster.filter((m) => m.company === 0);
    const b = new Battle(c);
    expect(b.orders!.script.path.at(-1)!.action).toBe('take');
    expect(opening('berlin').orders!.script.path.at(-1)!.action).toBe('link');
  });
  it.each([0, 1])('commits the same cavalry to the first approach at Saalfeld (%i)', (i) => {
    const b = opening('saalfeld'),
      o = b.orders!;
    const riders = [
      ...new Set(
        b['spawns'].flatMap((a) => (a.troop?.unit.cavalry && !a.troop.unit.flankGuard ? [a.troop.unit] : [])),
      ),
    ];
    expect(riders.length).toBeGreaterThan(0);
    const mark = o.marks[i];
    b.squads[0].at.x = mark.x;
    b.squads[0].at.z = mark.z;
    o.actionPlan!.update();
    for (const rider of riders) expect(rider.post).toMatchObject({ x: mark.x, z: mark.z });
    o.actionPlan!.taken!(o.marks[1 - i]);
    for (const rider of riders) expect(rider.post).toMatchObject({ x: mark.x, z: mark.z });
  });
  it.each(['halle', 'lubeck'])('aligns the rear approach with the crossing at %s', (slug) => {
    const b = opening(slug),
      map = b.map;
    for (const side of [-1, 1]) {
      const x = crossings[map][1 + side];
      expect(fork(brook(x, map), map, side)).toBeCloseTo(x);
      for (let z = -11; z >= -46; z -= 0.25)
        expect(obstruction(fork(z, map, side), z, map, 0.8)).toBeUndefined();
    }
  });
  it.each([0, 1])('opens only the chosen gate and keeps Lübeck’s western road clear (%i)', (i) => {
    const b = opening('lubeck'),
      o = b.orders!,
      land = country(b.map);
    expect(o.actionPlan!.houses).toHaveLength(2);
    expect(land.features.filter((f) => f.finish === 'holsten')).toHaveLength(2);
    expect(land.features.filter((f) => f.finish === 'millGate')).toHaveLength(4);
    expect(obstruction(-94, -150, b.map, 1.6)).toBeUndefined();
    expect(b.engineering.gate!.remaining).toBe(1);
    o.actionPlan!.taken!(o.marks[i]);
    expect(b.engineering.gate!.remaining).toBe(i);
    const sculpt = new Sculpt();
    for (const f of land.features)
      if (['millGate', 'minster', 'holsten'].includes(f.finish ?? '')) localHouse(sculpt, f, land.district!);
    const geo = sculpt.geometry();
    expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true);
    geo.computeBoundingBox();
    expect(geo.boundingBox!.max.y).toBeGreaterThan(30);
    geo.dispose();
  });
});
