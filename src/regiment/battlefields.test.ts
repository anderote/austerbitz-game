import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { deployLine, deploymentEdge, lineLimit } from './deployment';
import { country, obstruction } from './geography';
import { grandBook, grandOffset } from './road';
import { arena, bridgeKind, fork, ground, pace, road } from './world';
import { newMarch, oldForts } from './regiment';
import { continental } from './itinerary';
import { Surface } from './district';
import { Sculpt } from './mesh';
import { localHouse, aqueduct } from './regional-art';

const field = (name: string) => grandOffset + grandBook.findIndex((f) => f.name === name);
const plan = (name: string) => country(field(name)).district!;
const battle = (name: string) => {
  const c = newMarch(177, 'regular', true, 'europe');
  c.night = continental.fields.findIndex((f) => f.name === name) + 1;
  c.works = oldForts(field(name));
  expect(deployLine(c)).toBe(true);
  const b = new Battle(c);
  b.begin();
  return b;
};

describe('Continental battlefields', () => {
  it('fits the deployment envelope of every field and all eight opening dispositions', () => {
    const plans = grandBook.map((s, i) => {
      const m = grandOffset + i,
        a = arena(m),
        edge = deploymentEdge(m);
      expect(edge[0][0], s.name).toBe(a.left);
      expect(edge.at(-1)![0]).toBe(a.right);
      for (const [x, z] of edge) {
        expect(lineLimit(m, false, x)).toBeCloseTo(z);
        expect(z).toBeGreaterThan(a.front + 20);
        expect(z).toBeLessThan(a.rear - 20);
        expect(lineLimit(m, false, x, 12)).toBeGreaterThanOrEqual(z - 0.00001);
      }
      return country(m).district!;
    });
    expect(new Set(plans.map((d) => d.region)).size).toBe(12);
    expect(new Set(plans.map((d) => d.tactic)).size).toBe(7);
    expect(new Set(plans.map((d) => d.formation)).size).toBe(8);
    expect(plans.filter((d) => d.study).length).toBeGreaterThanOrEqual(30);
    expect(-arena(field('Great St Bernard')).front).toBeGreaterThan(
      4 * arena(field('Great St Bernard')).right,
    );
    expect(arena(field('Waterloo')).right).toBeGreaterThan(355);
  });
  it('keeps the surveyed landforms, farm courts and water on the same side as their road', () => {
    const w = field('Waterloo'),
      a = field('Austerlitz'),
      e = field('Aspern-Essling');
    expect(ground(0, -129, w) - ground(0, -58, w)).toBeGreaterThan(5);
    expect(ground(1, -130, a) - ground(1, -55, a)).toBeGreaterThan(4);
    expect(country(w).features.some((f) => f.design === 'manor' && f.x < -60)).toBe(true);
    expect(country(w).features.some((f) => f.design === 'chapel' && f.x > 40)).toBe(true);
    expect(country(e).features.some((f) => f.design === 'chapel' && f.x < -90)).toBe(true);
    expect(country(e).features.some((f) => f.finish === 'granary' && f.x > 56)).toBe(true);
    expect(country(a).features.some((f) => f.design === 'chapel' && f.x > 109)).toBe(true);
    expect(plan('Austerlitz').frost).toBe(true);
    expect(plan('Lodi').spring).toBe(true);
    expect(plan('Wagram').season).toBe('harvest');
    expect(plan('The Pyramids').season).toBe('desert');
    expect(bridgeKind(field('Capua'), 0)).toBe('roman');
    expect(bridgeKind(field('Lodi'), 0)).toBe('timber');
    expect(bridgeKind(field('Lodi'), -62)).toBe('ford');
    const marsh = field('Arcole');
    expect(pace(road(-80, marsh), -80, marsh)).toBeGreaterThan(1);
    expect(pace(-64, -82, marsh)).toBeLessThan(0.8);
  });
  it('aligns urban streets with the arches and keeps ordinary roads out of houses', () => {
    for (const [i, s] of grandBook.entries()) {
      const m = grandOffset + i,
        g = country(m),
        d = g.district!;
      if (d.study?.aqueduct) {
        const [x, z, w, n] = d.study.aqueduct;
        expect(
          g.features.filter((f) => f.finish === 'pier'),
          s.name,
        ).toHaveLength(n + 1);
        for (let i = 0; i < n; i++) {
          expect(obstruction(x + w * i, z, m)?.finish).toBe('pier');
          expect(obstruction(x + w * (i + 0.5), z, m)).toBeUndefined();
        }
        const a = new Sculpt();
        aqueduct(a, d, (x, z) => ground(x, z, m));
        const geo = a.geometry();
        expect(geo.attributes.normal.array.every(Number.isFinite)).toBe(true);
        geo.dispose();
      }
      if (g.march) continue;
      for (let z = arena(m).front + 1; z < -8; z += 1.5) {
        for (const x of [road(z, m), fork(z, m, -1), fork(z, m, 1)]) {
          const f = obstruction(x, z, m, 0.67);
          if (f) expect(f.finish, s.name + ' at ' + [x, z]).toBe('bank');
        }
      }
    }
  });
  it('shares the street surface and bakes finite architecture for every region', () => {
    const regions = new Set<string>();
    for (let i = 0; i < grandBook.length; i++) {
      const m = grandOffset + i,
        g = country(m),
        d = g.district!;
      const f = g.features.find((f) => f.finish === 'cottage' || f.finish === 'tenement');
      if (!f || regions.has(d.region)) continue;
      regions.add(d.region);
      const a = new Sculpt();
      localHouse(a, f, d);
      const geo = a.geometry();
      expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true);
      expect(geo.index!.count / 3).toBeLessThan(3300);
      geo.dispose();
    }
    expect(regions.size).toBe(12);
    const m = field('Madrid'),
      d = country(m).district!;
    const { streets, square } = d.blocks!;
    for (const x of streets) {
      expect(d.surfaceAt(x, square)).toBe(Surface.Street);
      expect(pace(x, square, m)).toBeGreaterThan(1);
    }
  });
  it('sends enveloping columns round both wings and stages an ambush under cover', () => {
    const turns = (name: string) => {
      const entries = battle(name)['spawns'];
      return [...new Set(entries.map((p) => p.troop?.unit.axis).filter((a) => a !== undefined))];
    };
    const wheels = turns('The Pyramids');
    expect(wheels.some((a) => a?.wheel && a.x > 45)).toBe(true);
    expect(wheels.some((a) => a?.wheel && a.x < -45)).toBe(true);
    expect(turns('Naples').some((a) => a && a.wait >= 5)).toBe(true);
  });
});
