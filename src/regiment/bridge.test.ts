import { it, expect } from 'vitest';
import { local, fortSize } from './engineering';
import { newExpedition } from './regiment';
import { Battle, STEP } from './battle';
import { Navigation } from './navigation';
import { slot, brook, dist2, water } from './world';
function cross(mixed: boolean, back = false, run = false, fort = false, angle = 0) {
  const c = newExpedition(1812);
  c.works = fort
    ? [{ kind: 'redoubt', x: -3, z: brook(-1, 0) + 16, angle, life: 100, max: 100, built: 0, cost: 0 }]
    : [];
  const fortBounds = fort ? fortSize(c.works[0]) : undefined;
  const b = new Battle(c);
  b.begin();
  const groups = b.squads.filter((s) => s.men.length > 0);
  const foot = groups.find((s) => c.companies[s.id].arm === 'line')!;
  const cav = groups.find((s) => ['hussar', 'cuirassier'].includes(c.companies[s.id].arm))!;
  const crossing = mixed ? [foot, cav] : [foot];
  const people = crossing.flatMap((s) => s.men);
  const z = brook(-1, b.map);
  const d = back ? -1 : 1;
  const moves = crossing.map((s, j) => {
    const start = {
      x: 7 - j * 9,
      z: z + d * (14 + (fort && !back ? 21 : 0) + j * 7),
      angle: back ? Math.PI : 0,
      files: j ? 10 : 20,
    };
    s.order = start;
    s.at = { ...start };
    s.men.forEach((p, i) => {
      const a = slot(start, i, s.men.length);
      Object.assign(p, a, { goal: a, path: [], face: start.angle });
    });
    return {
      id: s.id,
      to: { ...start, run, x: 6 - j * 10, z: z - d * (16 + (fort && back ? 21 : 0) + j * 7) },
    };
  });
  expect(b.moveGroup(moves)).toBe(moves.length);
  const passing = new Map<number, number>();
  const passTime = new Map<number, number>();
  const around = new Map<number, number>();
  let tail = 0,
    complete = 0,
    wet = 0;
  for (let tick = 1; tick <= 24 * 65; tick++) {
    b['clock'] = tick;
    b.time = tick * STEP;
    b.friends.update(people, []);
    for (const s of crossing) b['updateSquad'](s, STEP);
    for (const p of people) {
      if (!passing.has(p.man.id) && (p.z - z) * d <= 0) {
        passing.set(p.man.id, p.x);
        passTime.set(p.man.id, b.time);
      }
      if (fort && !around.has(p.man.id) && (p.z - z - 16) * d <= 0) around.set(p.man.id, p.x);
      const spot = fortBounds && local(c.works[0], p);
      if (
        water(p.x, p.z, b.map) ||
        (fortBounds && spot && Math.abs(spot.x) < fortBounds.x && Math.abs(spot.z) < fortBounds.z)
      )
        wet++;
    }
    if (!tail && passing.size === people.length) tail = b.time;
    if (tail && people.every((p) => dist2(p, p.goal) < 0.03)) {
      complete = b.time;
      break;
    }
  }
  const xs = Array.from(passing.values()).sort((a, b) => a - b);
  const width = xs[Math.floor(xs.length * 0.9)] - xs[Math.floor(xs.length * 0.1)];
  return {
    around: new Set([...around.values()].map((x) => Math.round(x))).size,
    count: people.length,
    times: crossing.map((s) => Math.max(...s.men.map((p) => passTime.get(p.man.id) ?? 999))),
    width,
    tail,
    complete,
    wet,
    lanes: new Set(xs.map((x) => Math.round(x * 2) / 2)).size,
  };
}
for (const [mixed, back] of [
  [false, false],
  [true, false],
  [true, true],
])
  it(
    'uses the central deck and reforms · ' +
      (mixed ? 'mixed' : 'infantry') +
      (back ? ' southbound' : ' northbound'),
    () => {
      const r = cross(mixed, back);
      expect(r.count).toBe(mixed ? 150 : 120);
      expect(r.wet).toBe(0);
      expect(r.lanes).toBeGreaterThanOrEqual(5);
      expect(r.width).toBeGreaterThan(3);
      expect(r.width).toBeLessThan(5);
      expect(r.tail).toBeGreaterThan(0);
      expect(r.complete).toBeGreaterThan(r.tail);
      expect(r.complete).toBeLessThan(21);
    },
  );
it('rejects a blocked deck and lets the pathfinder use a different bridge', () => {
  const nav = new Navigation([], 0),
    z = brook(-1, 0);
  const from = { x: -1, z: z + 12 },
    to = { x: -1, z: z - 12 };
  nav.cut({ x: -1, z, radius: 3 });
  const files = nav.bridgeFiles(0, [from, { ...from, x: 0 }], from, to, false)!;
  const span = files(from, to)!;
  expect(span.length).toBeGreaterThanOrEqual(2);
  expect(span.some(p => Math.abs(p.x + 1) > 10)).toBe(true);
  for (const [i, p] of [...span, to].entries())
    expect(nav.clear(i ? span[i - 1] : from, p)).toBe(true);
  const path = nav.formationRoute(from, to, [])!;
  expect(path.length).toBeGreaterThan(0);
  let a = from;
  for (const p of [...path, to]) {
    expect(nav.clear(a, p)).toBe(true);
    a = p;
  }
});

it('infantry and cavalry both cross faster on a run order and stay on the bridge', () => {
  const walk = cross(true),
    run = cross(true, false, true);
  expect(run.wet).toBe(0);
  expect(run.complete).toBeGreaterThan(0);
  expect(run.complete).toBeLessThan(walk.complete * 0.85);
  for (const i of [0, 1]) expect(run.times[i]).toBeLessThan(walk.times[i] * 0.85);
});
it('toggles the current order and future pace, without changing the deployment or artillery', () => {
  const c = newExpedition(1812),
    b = new Battle(c);
  const ids = b.squads.map((s) => s.id);
  expect(b.togglePace(ids)).toBeUndefined();
  b.begin();
  const orders = c.companies.map((co) => ({ ...co.order }));
  expect(b.togglePace(ids)).toBe(true);
  const active = b.squads.filter((s) => s.order.run);
  expect(active.length).toBeGreaterThan(0);
  for (const s of active)
    expect(['line', 'grenadier', 'light', 'hussar', 'cuirassier']).toContain(c.companies[s.id].arm);
  expect(active.every((s) => s.quickMarch)).toBe(true);
  expect(b.togglePace(ids)).toBe(false);
  expect(c.companies.map((co) => co.order)).toEqual(orders);
  expect(b.squads.some((s) => s.order.run || s.quickMarch)).toBe(false);
});

for (const back of [false, true])
  it(
    'rounds a redoubt in files and crosses the masked bridge ' + (back ? 'southbound' : 'northbound'),
    () => {
      const r = cross(true, back, false, true);
      expect(r.wet).toBe(0);
      expect(r.around).toBeGreaterThanOrEqual(4);
      expect(r.width).toBeGreaterThan(3);
      expect(r.complete).toBeGreaterThan(0);
      expect(r.complete).toBeLessThan(43);
    },
  );

it('takes several paths around a slanted wall, even when navigation cells form a staircase', () => {
  const r = cross(true, false, false, true, -0.25);
  expect(r.around).toBeGreaterThanOrEqual(4);
  expect(r.width).toBeGreaterThan(3);
  expect(r.wet).toBe(0);
  expect(r.complete).toBeGreaterThan(0);
  expect(r.complete).toBeLessThan(36);
});

it('maintains separate files around a fort on dry ground, without a search for every soldier', () => {
  const nav = new Navigation([
    { kind: 'redoubt', x: 0, z: 0, angle: 0, life: 100, max: 100, built: 0, cost: 0 },
  ]);
  const men = Array.from({ length: 120 }, (_, i) => ({ x: 3 + (i % 10) * 0.8, z: 14 + Math.floor(i / 10) }));
  const walk = nav.marchFiles(0, men, { x: 6, z: 18 }, { x: 6, z: -16 }, false);
  const corners = new Set<number>();
  const via = nav.via.bind(nav);
  let searches = 0;
  nav.via = (from, to) => {
    searches++;
    return via(from, to);
  };
  for (const p of men) {
    const goal = { x: p.x, z: -p.z };
    let prev = p;
    for (const turn of [...walk(p, goal)!, goal]) {
      expect(nav.clear(prev, turn)).toBe(true);
      if (prev.z > 0 && turn.z <= 0)
        corners.add(Math.round(prev.x + ((turn.x - prev.x) * prev.z) / (prev.z - turn.z)));
      prev = turn;
    }
  }
  expect(corners.size).toBeGreaterThanOrEqual(5);
  expect(searches).toBeLessThanOrEqual(5);
});
