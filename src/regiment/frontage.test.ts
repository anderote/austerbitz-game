import { describe, expect, it } from 'vitest';
import { assign, orders } from './formation';
import { arena, dist2, randomStream, slot, fromFrontLeft, room, type Point } from './world';
import { newMarch, expenses, validate } from './regiment';
import { Battle } from './battle';

const group = [120, 96, 72].map((headcount, id) => ({
  id,
  men: Array(headcount),
  order: { x: id * 30 - 30, z: 4, angle: 0, files: 24 },
}));
describe('Dragging infantry frontages', () => {
  it('allows every narrow file count and keeps the column through a saved deployment and march', () => {
    const c = newMarch(2);
    const b = new Battle(c);
    const s = b.squads[1], start = { x: 78, z: 15 };
    for (const files of [4, 3, 2, 1]) {
      const [move] = orders([s], start, { x: start.x, z: start.z + Math.max(0.5, (files - 1) * 1.24) }, b.map);
      expect(move.to.files).toBe(files);
      expect(b.move(s.id, move.to)).toBe(true);
      expect(b.squads[s.id].order.files).toBe(files);
      expect(b.squads[s.id].formation).toBe('column');
      expect(validate(c)).toBe(true);
    }
    const restored = new Battle(JSON.parse(JSON.stringify(c)));
    const company = restored.squads[s.id];
    expect(company.order.files).toBe(1);
    expect(company.formation).toBe('column');
    restored.begin();
    const [move] = orders([company], { x: 0, z: 20 }, undefined, b.map);
    expect(restored.move(s.id, move.to)).toBe(true);
    expect(company.order.files).toBe(1);
    c.companies[s.id].order.files = 0;
    expect(validate(c)).toBe(false);
  });
  it('draws whole groups in single file without the old 32-rank ceiling', () => {
    const moves = orders(group, { x: 80, z: 3 }, { x: 80, z: 6 }, 4);
    expect(moves.map(m => m.to.files)).toEqual([1, 1, 1]);
    expect(new Set(moves.map(m => m.to.z)).size).toBe(3);
  });
  for (const [label, start, end] of [
    ['straight', { x: -47, z: 0 }, { x: 47, z: 0 }],
    ['diagonal', { x: -46, z: -40 }, { x: 35, z: 11 }],
    ['reversed at the edge', { x: 142, z: 41 }, { x: 58, z: 24 }],
    ['vertical', { x: 0, z: -80 }, { x: 0, z: 32 }],
  ] as [string, Point, Point][]) {
    it('shares ranks after losses, ' + label, () => {
      const moves = orders(group, start, end, 4);
      const depths = moves.map(({ id, to }) => Math.ceil(group[id].men.length / to.files));
      expect(new Set(depths).size).toBe(1);
      const { angle } = moves[0].to;
      const project = (p: Point) => p.z * Math.cos(angle) - p.x * Math.sin(angle);
      const baseline = project(moves[0].to);
      let last = -Infinity;
      for (const { id, to } of moves) {
        expect(project(to)).toBeCloseTo(baseline);
        const count = group[id].men.length;
        const bound = arena(4);
        const points = Array.from({ length: count }, (_, i) => slot(to, i, count));
        const offsets = points.map((p) => p.x * Math.cos(angle) + p.z * Math.sin(angle));
        expect(Math.min(...offsets) - last).toBeGreaterThan(1.2);
        last = Math.max(...offsets);
        expect(
          points.every(
            (p) => p.x >= bound.left && p.x <= bound.right && p.z >= bound.front && p.z <= bound.rear,
          ),
        ).toBe(true);
      }
    });
  }
  it('keeps mixed escorts distinct without widening the depleted infantry', () => {
    const riders = { id: 3, men: Array(30), order: { x: 70, z: 3, angle: 0, files: 10, spread: 1.66 } };
    const line = orders([...group, riders], { x: -58, z: 5 }, { x: 58, z: 5 }, 3);
    expect(line[0].to.files).toBeGreaterThan(line[2].to.files);
    expect(line[3].to.spread).toBe(1.66);
    const front = line.map(({ to, id }) => slot(to, 0, id === 3 ? 30 : group[id].men.length).z);
    expect(Math.max(...front) - Math.min(...front)).toBeLessThan(1e-6);
  });
  it('keeps field works affordable and never creates a negative price', () => {
    const c = newMarch(2);
    expect([expenses(c, 'barricade'), expenses(c, 'wire')]).toEqual([8, 5]);
    c.tech.works = 2;
    expect([expenses(c, 'barricade'), expenses(c, 'wire')]).toEqual([2, 2]);
  });
});

describe('Pin the front-left file at the start of the drag', () => {
  const start = { x: -3.13, z: -16.15 };
  const head = (m: { to: Parameters<typeof slot>[0] }, count: number) => slot(m.to, 0, count);
  const pinned = (p: Point) => {
    expect(p.x).toBeCloseTo(start.x, 7);
    expect(p.z).toBeCloseTo(start.z, 7);
  };
  for (const angle of [0, 0.76, Math.PI / 2, Math.PI, 4.2, Math.PI * 1.5]) {
    it('pins the first soldier through changes of depth at angle ' + angle, () => {
      const dx = Math.cos(angle),
        dz = Math.sin(angle);
      for (const [count, spread] of [
        [120, 1],
        [97, 1],
        [4, 1],
        [30, 1.66],
        [6, 2.3],
      ]) {
        const unit = { id: 0, men: Array(count), order: { ...start, files: 10, angle: 0, spread } };
        for (const length of [1, 4, 8.39, 13, 24.32, 59.31]) {
          const [m] = orders([unit], start, { x: start.x + dx * length, z: start.z + dz * length }, 15);
          // When the new single file is longer than the ground behind
          // the pin, slide it only as far as the map boundary requires.
          const raw = fromFrontLeft(start, angle, m.to.files, count, spread);
          const box = room(raw, count, 15);
          if (raw.z > box.rear) expect(m.to.z).toBeCloseTo(box.rear);
          else if (raw.z < box.front) expect(m.to.z).toBeCloseTo(box.front);
          else pinned(head(m, count));
          const pivot = head(m, count);
          for (let j = 0; j < count; j++) {
            const p = slot(m.to, j, count);
            expect((p.x - pivot.x) * dx + (p.z - pivot.z) * dz).toBeGreaterThan(-1e-8);
            expect((p.z - pivot.z) * dx - (p.x - pivot.x) * dz).toBeGreaterThan(-1e-8);
          }
        }
      }
    });
    it('uses the same corner for multiple unequal companies at angle ' + angle, () => {
      const dx = Math.cos(angle),
        dz = Math.sin(angle);
      const combined = [
        ...group,
        { id: 3, men: Array(30), order: { x: 60, z: 3, angle: 0, files: 10, spread: 1.66 } },
      ];
      const moves = orders(combined, start, { x: start.x + dx * 59.13, z: start.z + dz * 59.13 }, 15);
      pinned(head(moves[0], combined[moves[0].id].men.length));
      const fronts = moves.map((m) => head(m, combined[m.id].men.length));
      expect(fronts.every((p) => Math.abs((p.z - start.z) * dx - (p.x - start.x) * dz) < 1e-6)).toBe(true);
    });
  }
  it('continues to centre click orders on the point', () => {
    const [m] = orders([group[0]], start, undefined, 15);
    expect(m.to).toMatchObject(start);
    expect(m.anchor).toBeUndefined();
  });
});

describe('Matching men to new ranks', () => {
  it('preserves files on straight marches and finds the minimum sum for partial and rotated ranks', () => {
    const rng = randomStream(90);
    for (let n = 0; n <= 6; n++) {
      for (let round = 0; round < 16; round++) {
        const f = {
          x: -60 + rng() * 130,
          z: -30 + rng() * 60,
          angle: rng() * Math.PI,
          files: 2 + (round % 4),
          spread: 1 + round / 45,
        };
        const places = Array.from({ length: n }, (_, i) => slot(f, i, n));
        const line = places.map((p) => ({ x: p.x + 47.1, z: p.z - 13.72 }));
        expect(assign(line, f)).toEqual(places);
        const pts = places.map(() => ({ x: round % 3 ? rng() * 26 : 0, z: rng() * 7 }));
        const got = assign(pts, f);
        expect(new Set(got.map((p) => JSON.stringify(p))).size).toBe(n);
        // An exhaustive independent check of every permutation for these small ranks.
        function minimum(i: number, left: Point[]): number {
          if (i === n) return 0;
          let best = Infinity;
          for (let k = 0; k < left.length; k++)
            best = Math.min(
              best,
              dist2(pts[i], left[k]) +
                minimum(
                  i + 1,
                  left.filter((_, j) => j !== k),
                ),
            );
          return best;
        }
        expect(got.reduce((sum, p, i) => sum + dist2(p, pts[i]), 0)).toBeCloseTo(minimum(0, places), 7);
      }
    }
  });
});
