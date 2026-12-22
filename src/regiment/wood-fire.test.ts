import { expect, it } from 'vitest';
import { Battle, type Corpse } from './battle';
import { practiceField } from './scenarios';
import { country, landmarks } from './geography';
import { flammable, nearWall } from './building-fire';
import { dist2, type Point } from './world';
import { groveTrees } from './groves';
import { drawRepairs } from './field-repairs-art';
import { Sculpt } from './mesh';

function arrange() {
  const b = new Battle(practiceField('#battle-maloyaroslavets')!);
  expect(b.begin()).toBe(true);
  const trees = country(b.map).features.flatMap((f) => (f.kind === 'grove' ? groveTrees(f, b.map) : []));
  const nearest = { x: 0, z: -80 };
  const pair = [...trees]
    .sort((a, z) => dist2(a, nearest) - dist2(z, nearest))
    .find(
      (t) =>
        !b.roads.solid(t) &&
        trees.some(
          (u) =>
            dist2(t, u) > 4 &&
            dist2(t, u) < 5.1 ** 2 &&
            (u.x - t.x) * b.duty!.air.wind > 0 &&
            b.roads.clear(t, u),
        ),
    );
  return { b, trees, tree: pair! };
}
function kindle(b: Battle, p: Point) {
  const body: Corpse = {
    x: p.x,
    z: p.z + 0.84, // Centre of a prone body with a zero rest angle.
    id: 110,
    kind: 'man',
    ci: 0,
    angle: 0,
    time: 0,
    restAngle: 0,
    permanent: true,
  };
  b.corpses.push(body);
  b.surface.deposit(body, 1);
  b.pyres.ignite(p, 1.05, b.men[0]);
  expect(body.burn).toBeDefined();
}
function tick(b: Battle, dt: number) {
  for (let i = 0; i < 4 * dt; i++) {
    b.time += 0.25;
    b.pyres.update();
  }
}
it('spreads only from a sustained corpse fire, matching the trees in the terrain mesh', () => {
  const { b, tree, trees } = arrange();
  expect(tree).toBeDefined();
  b.pyres.ignite(tree, 1, b.men[0]);
  tick(b, 8);
  const f = b.pyres.woods;
  expect(f.flames.length).toBe(0);
  kindle(b, tree);
  tick(b, 2);
  expect(f.flames.length).toBe(0);
  tick(b, 4);
  expect(f.flames.length).toBe(1);
  expect(f.touches(tree)).toBe(b.men[0]);
  tick(b, 7);
  expect(f.flames.length).toBeGreaterThan(1);
  expect(f.flames.every((t) => trees.some((u) => u.trunk === t.trunk && dist2(u, t) === 0))).toBe(true);
  expect(f.flames.length).toBeLessThanOrEqual(14);
  tick(b, 75);
  expect(f.flames.length).toBe(0);
  expect(f.stumps.length).toBeLessThanOrEqual(42);
  expect(f.stumps.every((t) => b.engineering.felled(t))).toBe(true);
  const mesh = new Sculpt();
  drawRepairs(mesh, b);
  expect(mesh.vertexCount).toBeGreaterThan(0);
});
it('stops canopy spread in a downpour or whiteout', () => {
  for (const weather of ['Rain', 'Whiteout'] as const) {
    const { b, tree } = arrange();
    kindle(b, tree);
    b.plan.weather = weather;
    tick(b, 11);
    expect(b.pyres.woods.flames.length).toBe(0);
  }
});
it('catches the nearest eaves and honours a bucket party that saves them', () => {
  const { b } = arrange();
  const source = { x: 42, z: -4 };
  const f = landmarks(b.map).find(
    (f) =>
      flammable(f) &&
      f.finish !== 'cathedral' &&
      f.finish !== 'belfry' &&
      !b.roads.solid(nearWall(f, source)),
  )!;
  const site = nearWall(f, source);
  const at = { x: site.x + Math.sign(site.x - f.x) * 0.63, z: site.z };
  kindle(b, at);
  const fires = b.pyres.buildings;
  expect(fires.burning.has(f)).toBe(false);
  tick(b, 6);
  expect(fires.burning.has(f)).toBe(true);
  expect(fires.extinguish(f)).toBe(true);
  tick(b, 24);
  expect(b.ruins.has(f)).toBe(false);
});
