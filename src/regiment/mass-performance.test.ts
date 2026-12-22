import { describe, expect, it } from 'vitest';
import { arena, ground, randomStream } from './world';
import { Navigation } from './navigation';
import { Surface } from './surface';
import { Spatial } from './spatial';
import { grandOffset } from './road';
import type { Point } from './world';

describe('Dense formations on a large field', () => {
  const map = grandOffset + 51;
  const q = arena(map);
  const rng = randomStream(1071);
  const position = () => ({
    x: q.left - 7 + rng() * (q.right - q.left + 14),
    z: q.front - 19 + rng() * (q.rear - q.front + 27),
  });
  it('finds the same obstructions on long diagonals, including new holes and moving barricades', () => {
    const nav = new Navigation([], map);
    const route = (from: Point, to: Point) => {
      const dx = to.x - from.x,
        dz = to.z - from.z;
      const count = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 5);
      for (let i = 1; i <= count; i++)
        if (nav.solid({ x: from.x + (dx * i) / count, z: from.z + (dz * i) / count })) return false;
      return true;
    };
    for (let i = 0; i < 3500; i++) {
      const a = position(),
        b = position();
      if (i % 23 === 0) nav.cut({ ...position(), radius: 1 + rng() * 5 });
      // Include paths sitting almost exactly on half-cell boundaries.
      if (i % 7 === 0) {
        a.x = Math.floor(a.x) + 0.25;
        b.x = a.x + 1e-7;
      }
      expect(nav.clear(a, b)).toBe(route(a, b));
    }
    const at = { x: 0, z: 8 },
      to = { x: 35, z: 24 };
    expect(nav.clear(at, to)).toBe(route(at, to));
    const temporary = nav['blocked'].slice();
    temporary[nav['grid'].cell(to.x, to.z)] = 1;
    expect(nav.clear(at, to, temporary)).toBe(false);
    nav.cut({ ...to, radius: 0.5 });
    expect(nav.clear(at, to)).toBe(false);
  });
  it('answers a volley check without overwriting a broad search or reusing an old line', () => {
    const s = new Spatial<Point>(),
      points = Array.from({ length: 2400 }, position);
    const accept = (p: Point) => p.x < -30 && p.z < -34;
    for (let i = 0; i < 4; i++) {
      s.update(points);
      const old = s.near({ x: -20, z: -25 }, 90),
        copy = old.slice();
      const checks = points.slice(i * 125, i * 125 + 125).map((p) => s.some(p, 47, accept));
      expect(old).toEqual(copy);
      expect(checks).toEqual(points.slice(i * 125, i * 125 + 125).map((p) => s.near(p, 47).some(accept)));
      for (const p of points) p.x += 40;
    }
  });
  it('draws the plateau to within a centimetre without priming the sight grid', () => {
    const field = new Surface(map);
    let error = 0;
    for (let i = 0; i < 8000; i++) {
      const { x, z } = position();
      error = Math.max(error, Math.abs(field.floor(x, z) - ground(x, z, map)));
    }
    expect(error).toBeLessThan(0.01);
    expect(field['height']).toBeUndefined();
    const fresh = new Surface(map);
    for (let i = 0; i < 150; i++) {
      const p = position();
      expect(field.level(p.x, p.z)).toBe(fresh.level(p.x, p.z));
    }
  });
});
