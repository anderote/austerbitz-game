import { describe, expect, it } from 'vitest';
import { Battle, STEP } from './battle';
import { practiceField } from './scenarios';
import { continental } from './itinerary';
import { historicalOrders } from './orders-book';
import { deployLine } from './deployment';
import { country, obstruction } from './geography';
import { marches } from './march-routes';
import { request } from './objectives';
import { atlasSurvey } from './survey';
import { dist2, fieldIndex, pace, water, type Point } from './world';
import { newExpedition, oldForts } from './regiment';

const drill = () => new Battle(practiceField('#battle-auerstedt')!);
function visit(b: Battle, id: number, p: Point, moving = false) {
  const s = b.squads[id];
  s.at = { x: p.x, z: p.z };
  for (const m of s.men) Object.assign(m, { x: p.x, z: p.z, moving, goal: { x: p.x, z: p.z } });
}

describe('Marching battles', () => {
  it('reserves four widely separated dispatches with two viable second fronts and a concealed destination', () => {
    const choices = continental.fields.filter((f) => historicalOrders[f.mapId].engagement === 'march');
    expect(choices.map((f) => f.name)).toEqual(Object.keys(marches));
    for (const f of choices) {
      const c = newExpedition(1812, 'regular', true, 'europe');
      c.night = f.id + 1;
      c.works = oldForts(fieldIndex(c));
      deployLine(c);
      const b = new Battle(c),
        march = b.orders!.march!,
        r = march.route;
      const guide = atlasSurvey(c.night);
      expect(guide.wings).toEqual([]);
      expect(guide.posts.map((p) => p.name)).toContain(r.lookout.name);
      expect(guide.approaches.flatMap((a) => a.waves)).toEqual([]);
      expect(b.objectiveSite.kind).toBe('recon');
      expect(request(c.night + continental.grandLength, c).kind).not.toBe('recon');
      expect(b.squads.filter((s) => s.men.length).every((s) => dist2(s.at, r.first) > 110 ** 2)).toBe(true);
      const features = country(b.map).features;
      for (const kind of ['house', 'grove', 'wall']) expect(features.some((a) => a.kind === kind)).toBe(true);
      expect(r.walls.every(([x, z]) => obstruction(x, z, b.map)?.kind === 'wall')).toBe(true);
      for (const [x, z] of r.woods) expect(pace(x, z, b.map)).toBe(0.63);
      for (const p of [r.first, r.lookout, r.junction, ...r.alternatives]) {
        expect(obstruction(p.x, p.z, b.map, 7), f.name + ' ' + p.name).toBeUndefined();
        expect(water(p.x, p.z, b.map)).toBe(false);
      }
      for (const p of r.alternatives) {
        expect(guide.posts.map((t) => t.name)).not.toContain(p.name);
        expect(dist2(r.first, p)).toBeGreaterThan(110 ** 2);
        expect(b.move(0, { x: p.x, z: p.z, files: 12, angle: 0 })).toBe(true);
      }
      expect(pace(r.first.x, r.first.z, b.map)).toBeGreaterThan(1);
      const again = new Battle(c);
      expect(again.orders!.march!.second).toEqual(march.second);
      const seen = new Set(
        Array.from({ length: 4 }, (_, seed) => new Battle({ ...c, seed }).orders!.march!.second.name),
      );
      expect(seen.size).toBe(2);
    }
  });
  it('keeps hidden troops off the field and requires a halt for early intelligence', () => {
    const b = drill(),
      m = b.orders!.march!;
    expect(b.begin()).toBe(true);
    b.step(1);
    expect(b.pending).toBe(b.plan.total);
    expect(b.mobs).toHaveLength(0);
    expect(b.wave).toBe(1);
    expect(m.report).not.toContain(m.second.name);
    visit(b, 0, m.route.lookout, true);
    const observe = (t: number) => m.observe(t, (a) => b['spawn'](a));
    observe(4);
    expect(m.scoutTime).toBe(0);
    visit(b, 0, m.route.lookout);
    observe(2);
    expect(m.confirmed).toBe(false);
    observe(1);
    b.sortie.update(STEP);
    expect(b.heldBy).toBe(0);
    expect(m.report).toContain(m.second.name);
    expect(m.indicator).toEqual(m.second);
    expect(b.pending).toBe(0);
    expect(b.mobs.length).toBe(b.plan.total);
    expect(b.mobs.every((a) => a.troop?.unit.post && a.troop.unit.drill)).toBe(true);
    b.step(0.5);
    expect(b.mobs.length).toBe(b.plan.total);
    expect(b.orders!.index).toBe(0);
  });
  it('allows a blind advance, requires one returning company, and sends a real detachment to the junction', () => {
    const b = drill(),
      o = b.orders!,
      m = o.march!;
    b.begin();
    visit(b, 0, m.route.first);
    b.step(STEP);
    expect(b.pending).toBe(b.plan.regiments[1]);
    expect(m.confirmed).toBe(false);
    o.update(10);
    expect(o.index).toBe(0);
    expect(o.marks[0].contested).toBe(true);
    // Isolate the hand-off from attrition without changing French commitments.
    b.mobs.forEach((a) => (a.troop!.unit.retreat = true));
    o.update(10);
    expect(o.index).toBe(1);
    expect(m.confirmed).toBe(true);
    expect(o.marks[0].name).toBe(m.second.name);
    b.step(0.55);
    expect(b.wave).toBe(2);
    expect(b.objective).toBe('closed');
    const detachment = b.mobs.find((a) => a.troop?.unit.post === m.route.junction)!;
    expect(detachment).toBeDefined();
    expect(dist2(detachment, m.second)).toBeLessThan(dist2(detachment, m.route.junction));
    const before = dist2(detachment, m.route.junction);
    b.step(3);
    expect(dist2(detachment, m.route.junction)).toBeLessThan(before);
    b.mobs.forEach((a) => (a.troop!.unit.retreat = true));
    visit(b, 1, m.second);
    o.update(13);
    expect(o.complete).toBe(false);
    expect(o.detailFor(b.squads[1], m.second).id).toBe(0);
    expect(b.canConclude).toBe(false);
    visit(b, 0, m.second);
    o.update(13);
    b.step(STEP);
    expect(o.complete).toBe(true);
    expect(b.victorySeconds).toBe(0);
    b.step(5);
    expect(b.victorySeconds).toBeGreaterThan(0);
    expect(b.conclude()).toBe(true);
    expect(b.report).toMatchObject({ won: true, orders: { met: 2 } });
  });
});
