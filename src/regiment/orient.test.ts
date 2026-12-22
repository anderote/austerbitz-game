import { it, expect, describe } from 'vitest';
import { Battle, type Mob } from './battle';
import { meetsCharge } from './close-order';
import { practiceField } from './scenarios';
import { country } from './geography';
import { water } from './world';
function drill(name: string, post = 0) {
  const b = new Battle(practiceField('#battle-' + name)!);
  const o = b.orders!;
  o.pick(post);
  expect(b.begin()).toBe(true);
  return {
    b,
    o,
    land: country(b.map)!,
    units: [...new Set(b['spawns'].flatMap((s) => (s.troop ? [s.troop.unit] : [])))],
  };
}
describe('Army of the Orient', () => {
  it('puts the two ranks of the relief squares on their four outward faces', () => {
    const { b, o } = drill('mount-tabor');
    const [left, right, support] = b.wings;
    for (const w of [left, right]) {
      expect(w.square).toBe(true);
      expect(w.at.z).toBeLessThan(-120);
      const guard = w.men.filter((p) => Math.abs(p.x - w.at.x) < 6 && Math.abs(p.z - w.at.z) < 6);
      expect(guard).toHaveLength(0);
      for (const [i, angle] of [0, Math.PI / 2, Math.PI, Math.PI * 1.5].entries()) {
        const man = w.men[16 * i];
        expect(man.face).toBeCloseTo(angle);
        const contact = (d: number) =>
          ({ x: man.x + Math.sin(angle) * d, z: man.z - Math.cos(angle) * d }) as Mob;
        expect(meetsCharge(undefined, man, contact(1), 2)).toBe(true);
        expect(meetsCharge(undefined, man, contact(-1), 2)).toBe(false);
        man.moving = true;
        expect(meetsCharge(undefined, man, contact(1), 2)).toBe(false);
      }
    }
    expect(support.station).toMatchObject(o.sites.east);
    expect(support.at.z).toBeGreaterThan(-10);
  });
  it.each([0, 1])('gets the guard out of Acre unnoticed by crossing %i', (post) => {
    const { b, o } = drill('acre', post);
    const start = b.fit;
    expect(b.guns.pieces).toHaveLength(2);
    expect(b.squads[0].at.z).toBeLessThan(-90);
    const deck = [...b.engineering.spans.values()][post];
    for (let i = 0; i < 3; i++) {
      const m = o.marks[0];
      expect(b.move(0, { ...b.squads[0].order, x: m.x, z: m.z, angle: 0, files: 12 })).toBe(true);
      while (o.index === i && b.time < 95) {
        b.step(0.5);
        b.effects.length = 0;
      }
      expect(o.index).toBe(i + 1);
    }
    expect(deck.building).toBe(true);
    expect(b.engineering.closed).toBe(1);
    expect(deck.ready).toBe(Infinity);
    expect(b.men.some((p) => b.roads.solid(p))).toBe(false);
    expect(b.fit).toBe(start);
    expect(b.canConclude).toBe(true);
  });
  it('re-forms a column already on the planks when they go down', () => {
    const { b, o } = drill('acre');
    const deck = [...b.engineering.spans.values()][0];
    const p = b.squads[0].men[0];
    p.x = deck.x;
    p.z = deck.z;
    p.goal = { x: p.x, z: p.z };
    expect(b.engineering.dropSpan(deck.x)).toBe(true);
    b.step(0.5);
    expect(b.roads.solid(p)).toBe(false);
    expect(b.roads.solid(p.goal)).toBe(false);
    expect(b.move(0, { ...b.squads[0].order, ...o.sites.rear })).toBe(true);
  });
  it('opens the El Arish gate on the exact last point of damage', () => {
    const { b, land } = drill('el-arish');
    const g = b.engineering.gate!;
    expect(land.features.filter((f) => f.finish === 'bastion')).toHaveLength(4);
    expect(b.roads.solid(g)).toBe(true);
    g.remaining = 0.5;
    b.engineering.bombard(g, 1, 21);
    expect(g.remaining).toBe(0);
    expect(b.roads.solid(g)).toBe(false);
  });

  it('faces the Nile on the left with a distinct Giza skyline beyond the flank', () => {
    const { b, o, land, units } = drill('the-pyramids');
    expect(water(-140, -68, b.map)).toBe(true);
    expect(land.features.filter((f) => f.kind === 'pyramid').map((f) => f.variant)).toEqual([1, 2, 3]);
    const s = b.squads[0];
    s.at = { ...o.sites.line };
    for (const m of s.men) Object.assign(m, s.at);
    s.formation = 'line';
    o.update(15);
    expect(o.time).toBe(0);
    expect(units.some((u) => u.cavalry && u.post === o.sites.line)).toBe(true);
    s.formation = 'square';
    o.update(16);
    expect(o.index).toBe(1);
    for (const m of s.men) Object.assign(m, o.sites.gate);
    s.at = { ...o.sites.gate };
    o.update(9);
    expect(o.index).toBe(2);
    expect(units.filter((u) => u.cavalry && u.post).every((u) => u.retreat)).toBe(true);
  });
  it.each([0, 1])('sends the second wing to support the chosen dawn attack %i', (post) => {
    const { b, o, land, units } = drill('heliopolis', post);
    expect(land.features.filter((f) => f.finish === 'obelisk' || f.design === 'obelisk')).toHaveLength(1);
    expect(o.sites.seat).toEqual(post ? o.sites.east : o.sites.west);
    expect(o.actionPlan!.houses!.length).toBeGreaterThan(0);
    const w = b.wings[0];
    const start = { ...w.at };
    b.time = 56;
    o.update(0.5);
    expect(w.station).toEqual(post ? o.sites.west : o.sites.east);
    expect(w.at).toEqual(start);
    expect(units.some((u) => u.cavalry && u.post === o.sites.road)).toBe(true);
  });
});
