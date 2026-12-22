import { describe, expect, it } from 'vitest';
import { country, obstruction } from './geography';
import { arena, bridgeKind, chartFor, fieldIndex, fork, road, water } from './world';
import { grandOffset, mapOffset, roadBook } from './road';
import { deploymentEdge, deployLine, offLimits } from './deployment';
import { newMarch, oldForts } from './regiment';
import { Battle } from './battle';
import { Navigation } from './navigation';
import { roadGate } from './carriageways';
import { Surface } from './district';
import { Sculpt } from './mesh';
import { localHouse } from './regional-art';

describe('The ground in 1812', () => {
  it('continues both flank roads to a passable gate on every Russian field', () => {
    for (const [i, stage] of roadBook.entries()) {
      for (const map of [i + mapOffset, grandOffset + stage.field!.id]) {
        const nav = new Navigation([], map);
        const land = country(map).district!;
        for (const side of ['left', 'right'] as const) {
          const point = roadGate(nav, { x: 0, z: -40 }, side);
          expect(point.x, stage.name).toBe(arena(map)[side]);
          expect(nav.solid(point), stage.name).toBe(false);
          const inside = point.x - Math.sign(point.x) * 0.75;
          expect([Surface.Street, Surface.Lane], stage.name).toContain(land.surfaceAt(inside, point.z));
        }
      }
    }
  });
  it('uses one survey per stop for both ways of reaching Russia and preserves the home strip', () => {
    const sizes = new Set<string>(),
      profiles = new Set<string>(),
      studies = new Set();
    const c = newMarch(1812);
    for (const [i, stage] of roadBook.entries()) {
      const map = i + mapOffset,
        paired = grandOffset + stage.field!.id;
      const area = arena(map),
        land = country(map),
        chart = chartFor(map);
      expect(land.district?.study, stage.name).toBeDefined();
      expect(land.district?.study).toBe(country(paired).district?.study);
      expect(land.features).toBe(country(paired).features);
      studies.add(land.district?.study);
      sizes.add(area.right + ',' + area.front);
      expect(area.rear).toBe(42);
      expect(area.right).toBeGreaterThanOrEqual(153);
      expect(chart.cx + area.left * chart.scale).toBeGreaterThan(0);
      expect(chart.cz + area.front * chart.scale).toBeGreaterThan(0);
      profiles.add(
        deploymentEdge(map)
          .slice(1, -1)
          .map((p) => p.join(','))
          .join('/'),
      );
      c.night = i + 1;
      expect(fieldIndex(c)).toBe(map);
      c.works = oldForts(map);
      expect(deployLine(c)).toBe(true);
      expect(
        new Battle(c).men.every((p) => !offLimits(map, false, p)),
        stage.name,
      ).toBe(true);
      for (let z = -9; z > area.front; z -= 2)
        for (const x of [road(z, map), fork(z, map, -1), fork(z, map, 1)]) {
          const f = obstruction(x, z, map, 0.67);
          if (f) expect(f.finish, stage.name + ' ' + [x, z]).toBe('bank');
          expect(water(x, z, map), stage.name + ' ' + [x, z]).toBe(false);
        }
    }
    expect(sizes.size).toBe(12);
    expect(profiles.size).toBeGreaterThanOrEqual(9);
    expect(studies.size).toBe(12);
    expect(arena(6).right).toBeGreaterThan(2 * arena(10).right);
    expect(-arena(10).front).toBeGreaterThan(arena(10).right * 2.6);
  });
  it('models distinguishable landmarks, covered crossings and changing seasons', () => {
    const start = country(3),
      town = country(8),
      pass = country(10),
      finish = country(14);
    expect(start.features.filter((f) => f.finish === 'watchtower').length).toBeGreaterThanOrEqual(6);
    expect(start.features.some((f) => f.design === 'grave')).toBe(true);
    expect(town.features.filter((f) => f.finish === 'store').length).toBeGreaterThan(12);
    expect(town.features.some((f) => f.finish === 'cathedral' && f.x > 0)).toBe(true);
    expect(pass.district?.marsh).toBe(true);
    expect([country(4).season, town.season, pass.season, finish.season]).toEqual([
      'harvest',
      'ash',
      'autumn',
      'winter',
    ]);
    expect(bridgeKind(14, -1)).toBe('ford');
    expect(bridgeKind(14, -35)).toBe('timber');
    expect(bridgeKind(14, 33)).toBe('timber');
    const kinds = new Set();
    for (const land of [start, town, country(11)])
      for (const f of land.features) {
        if (
          !f.finish ||
          kinds.has(f.finish) ||
          !['cathedral', 'rampart', 'watchtower', 'palisade'].includes(f.finish)
        )
          continue;
        const a = new Sculpt();
        localHouse(a, f, land.district!);
        const g = a.geometry();
        expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true);
        expect(g.index!.count).toBeGreaterThan(80);
        g.dispose();
        kinds.add(f.finish);
      }
    expect(kinds.size).toBe(4);
  });
});
