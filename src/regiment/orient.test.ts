import { it, expect, describe } from 'vitest';
import { Battle } from './battle';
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
