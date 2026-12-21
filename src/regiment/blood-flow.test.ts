import { expect, it } from 'vitest';
import { BloodFlow } from './blood-flow';

const area = { left: -12, right: 12, front: -12, rear: 12 };
const sample = (f: BloodFlow, x: number, z: number, channel = 0) =>
  f.pixels[4 * f['index'](x, z) + channel];
function run(f: BloodFlow, seconds: number) {
  for (let i = 1; i <= 8 * seconds; i++) f.advance(i / 8);
}
it('joins separate casualties on flat ground, stops on pause and dries to pigment', () => {
  const f = new BloodFlow(area, () => 0);
  f.spill(-1.5, 0, 1.2);
  f.spill(1.5, 0, 1.2);
  expect(f.advance(0)).toBe(false);
  f.advance(1 / 8);
  expect(sample(f, 0, 0)).toBe(0);
  run(f, 12);
  expect(sample(f, 0, 0)).toBeGreaterThan(25);
  const colour = sample(f, 0, 0, 1);
  const snapshot = f.pixels.slice();
  expect(f.advance(12)).toBe(false);
  expect(f.pixels).toEqual(snapshot);
  for (let t = 13; t < 155; t++) f.advance(t);
  expect(f['active']).toHaveLength(0);
  expect(sample(f, 0, 0)).toBe(0);
  expect(sample(f, 0, 0, 1)).toBeGreaterThanOrEqual(colour);
});
it('creeps out from one casualty and leaves a wet pool through the next exchanges', () => {
  const f = new BloodFlow(area, (x, z) => -z * 0.06 + Math.abs(x) * 0.055);
  f.spill(0, -6, 0.24);
  run(f, 4);
  expect(sample(f, 0, -6)).toBeGreaterThan(80);
  expect(sample(f, 0, -5)).toBeGreaterThan(5);
  expect(sample(f, 0, -3.5, 1)).toBe(0);
  for (let t = 5; t <= 32; t++) f.advance(t);
  expect(sample(f, 0, 0)).toBeGreaterThan(15);
  expect(sample(f, 0, -6, 1)).toBeGreaterThan(80);
});

it('runs down a gully, collects in its hollow and cannot climb back up the bank', () => {
  const f = new BloodFlow(area, (x, z) => Math.max(0, -z + 3) * 0.06 + Math.abs(x) * .055 + Math.max(z - 3, 0) * .14);
  f.spill(0, -6, 2.8);
  run(f, 50);
  expect(sample(f, 0, -9, 1)).toBe(0);
  expect(sample(f, 0, -2, 1)).toBeGreaterThan(30);
  expect(sample(f, 0, 3)).toBeGreaterThan(190);
  expect(sample(f, 0, 6, 1)).toBe(0);
  expect(sample(f, 4, 2, 1)).toBe(0);
});
it('stops at blocked cells, drains through a new ice hole and never creates mass', () => {
  const f = new BloodFlow(area, (x) => x === 0 ? Infinity : -x * .1);
  f.spill(-3, 0, 1.25);
  f.spill(0, 0, 5);
  f.spill(999, -3, 5);
  let previous = 1.25;
  for (let i = 0; i < 80; i++) {
    f.advance(i / 8);
    const total = f['active'].reduce((n, k) => n + f['wet'][k] + f['source'][k], 0);
    expect(total).toBeLessThanOrEqual(previous + 1e-6);
    previous = total;
  }
  expect(sample(f, -0.5, 0)).toBeGreaterThan(5);
  expect(sample(f, .5, 0, 1)).toBe(0);
  f.cut({ x: -.5, z: 0, radius: 1 });
  f.spill(-.5, 0, 15);
  f.advance(11);
  expect(sample(f, -.5, 0, 1)).toBe(0);
  expect(sample(f, -.5, 0)).toBe(0);
});
