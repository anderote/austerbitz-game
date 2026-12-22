import { describe, it, expect } from 'vitest';
import { strains, type Mob } from './battle';
import { Crowd } from './crowd';
import { Navigation } from './navigation';
import { Spatial } from './spatial';
import { dist2, randomStream } from './world';

function ranks(n: number) {
  const rng = randomStream(19);
  return Array.from(
    { length: n },
    (_, i) =>
      ({
        id: i + 1,
        kind: i % 3 ? 'lost' : 'brute',
        health: 1,
        contact: i % 6 === 0,
        troop: i % 4 === 0 ? {} : undefined,
        x: Math.round((rng() - 0.5) * 80) / 10,
        z: Math.round((rng() - 0.5) * 80) / 10,
      }) as Mob,
  );
}

describe('Crowd and rescue searches', () => {
  it('preserves the exact neighbours and order through removals, growth and map edges', () => {
    const grid = new Crowd();
    for (const n of [5, 1220, 0, 5000, 19]) {
      const bodies = ranks(n);
      grid.index(bodies, strains);
      const key = (q: Mob) => Math.floor(q.x / 2) + Math.floor(q.z / 2) * 512;
      for (const p of bodies.slice(0, 4)) {
        const expected = bodies
          .filter(
            (q) =>
              Math.abs(Math.floor(q.x / 2) - Math.floor(p.x / 2)) <= 1 &&
              Math.abs(Math.floor(q.z / 2) - Math.floor(p.z / 2)) <= 1,
          )
          .sort((a, b) => key(a) - key(b));
        expect([...grid.near(p, bodies)].map((q) => q.id)).toEqual(expected.map((q) => q.id));
      }
    }
    const edge = ranks(2);
    for (const p of edge) Object.assign(p, { x: -355, z: -456 });
    grid.index(edge, strains);
    expect([...grid.near(edge[0], edge)]).toEqual(edge);
    grid.index([], strains);
    expect([...grid.near(edge[0], [])]).toEqual([]);
  });
  it('accounts for a file moving earlier in the same tick, a fallen blocker and exact overlaps', () => {
    const grid = new Crowd();
    const [p, q, d] = ranks(3);
    const bodies = [p, q, d];
    for (const m of bodies) Object.assign(m, { x: 0, z: 0, troop: undefined, kind: 'lost', contact: true });
    grid.index(bodies, strains);
    const blockers: Mob[] = [];
    grid.sample(p, bodies, true, 1, 0, blockers);
    expect(grid.pushX).toBe(-2);
    q.x = 0.5;
    grid.moved(q);
    d.health = 0;
    grid.remove(d, bodies);
    grid.sample(p, bodies, true, 1, 0, blockers);
    expect(grid.ahead).toBeCloseTo((1.95 - 0.5) * 1.6);
    expect(grid.pushX).toBeCloseTo(-(0.92 - 0.5) * 8);
    expect(blockers).toEqual([q, d, q]);
  });
  it('agrees with a full living-body count without modifying another ongoing search', () => {
    const bodies = ranks(2000),
      grid = new Spatial<Mob>();
    for (const m of bodies) {
      m.x *= 18;
      m.z *= 23;
      if (m.id % 3 === 0) m.health = 0;
    }
    grid.update(bodies);
    const first = grid.near(bodies[1], 12),
      snapshot = first.slice();
    for (const p of bodies.slice(0, 120)) {
      const count = (r: number) => bodies.filter((m) => m.health > 0 && dist2(p, m) < r * r).length;
      expect(grid.crowded(p, 9, 5, 14, 10, (m) => m.health > 0)).toBe(count(9) >= 5 || count(14) >= 10);
    }
    expect(first).toEqual(snapshot);
  });
});

it('preserves every separation, contact and steering contribution in a moving crowd', () => {
  const grid = new Crowd();
  const bodies = ranks(620);
  grid.index(bodies, strains);
  for (const [i, p] of bodies.entries()) {
    const blockers: Mob[] = [],
      wanted: Mob[] = [];
    const fx = Math.sin(i),
      fz = Math.cos(i),
      flow = i % 7 !== 0;
    let sx = 0,
      sz = 0,
      ahead = 0,
      side = 0;
    for (const m of grid.near(p, bodies)) {
      if (m === p || m.health <= 0) continue;
      const x = p.x - m.x,
        z = p.z - m.z,
        d = x * x + z * z;
      if (d >= 4) continue;
      if (flow && !m.troop && d < 3.61) {
        const front = -x * fx - z * fz,
          lateral = x * fz - z * fx;
        if (front > 0.18 && Math.abs(lateral) < 1.33) {
          const load = (1.95 - front) * (m.contact ? 1.6 : 1);
          ahead += load * Math.max(0, 1 - Math.abs(lateral));
          side += load * lateral;
        }
      }
      if (m.contact && !!m.troop === !!p.troop) wanted.push(m);
      if (!d) {
        if (!p.troop && !m.troop) sx += p.id < m.id ? -1 : 1;
      } else if (d <= 1.7) {
        const gap = 0.46 * (strains[p.kind].scale + strains[m.kind].scale);
        if (d < gap * gap) {
          const len = Math.sqrt(d),
            force = ((gap - len) * 8) / len;
          sx += x * force;
          sz += z * force;
        }
      }
    }
    grid.sample(p, bodies, flow, fx, fz, blockers);
    expect([grid.pushX, grid.pushZ, grid.ahead, grid.side]).toEqual([sx, sz, ahead, side]);
    expect(blockers.map((m) => m.id)).toEqual(wanted.map((m) => m.id));
    p.x += 0.129;
    if (i % 15 === 1) p.health = 0;
    grid.moved(p);
  }
});

it('paints the exact same overlapping danger zones, even across repeated surveys and clipped map edges', () => {
  const nav = new Navigation([], 4);
  const rng = randomStream(102);
  let expected: Uint8Array | undefined, actual: Uint8Array | undefined;
  for (const r of [9, 8.5, 3.25, 5.75, 2.6]) {
    const points = Array.from({ length: 4113 }, (_, i) =>
      i < 3000 ? { x: -500, z: -700 } : { x: 1.24 * (rng() - 0.5) * 630, z: rng() * 230 - 125 },
    );
    const keep = r === 2.6;
    actual = nav.avoiding(points, r, actual, keep);
    for (let i = 0; i < points.length; i += 80)
      expected = nav.avoiding(points.slice(i, i + 80), r, expected, keep || i > 0);
    expect(actual.every((cell, i) => cell === expected![i])).toBe(true);
  }
});
