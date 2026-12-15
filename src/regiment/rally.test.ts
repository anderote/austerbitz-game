import { expect, it } from 'vitest';
import { Battle } from './battle';
import { mounted } from './units';
import { newGrand } from './regiment';
import { rallyPlaces } from './rally';
import { slot } from './world';

function field() {
  const b = new Battle(newGrand(775));
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  const [line, close, foot] = b.squads;
  const horse = b.squads.find((s) => mounted(b.c.companies[s.id].arm))!;
  for (const q of b.squads) q.kit.reserve = ![line, close, foot, horse].includes(q);
  for (const [i, q] of [line, close, foot, horse].entries()) {
    q.men = q.men.slice(0, 10);
    q.at = { x: -30 + i * 19, z: 0 };
    q.order = { ...q.at, files: 5, angle: Math.PI / 2, spread: q.order.spread };
    q.men.forEach((p, k) => Object.assign(p, slot(q.order, k, 10), { goal: slot(q.order, k, 10) }));
  }
  return { b, line, close, foot, horse };
}

it('puts cavalry behind engaged infantry before nearer idle companies', () => {
  const { b, line, horse } = field();
  line.engagedUntil = 4;
  horse.routing = 1;
  b['rallyCompany'](horse);
  expect(horse.order.x).toBeLessThan(line.at.x);
  expect(horse.order.angle).toBe(line.order.angle);
  expect(horse.routing).toBe(0);
});
it('falls back to the nearest idle infantry when no line is engaged', () => {
  const { b, foot, horse } = field();
  horse.routing = 1;
  b['rallyCompany'](horse);
  expect(horse.order.x).toBeCloseTo(rallyPlaces(horse, foot, true)[0].x);
});
it('aligns infantry front edges on the free flank of a turned company', () => {
  const { b, line, foot, close } = field();
  line.firing = 2;
  foot.men.length = 5;
  const [blocked, free] = rallyPlaces(foot, line, false);
  close.men[0].goal = slot(blocked, 0, 5);
  foot.routing = 1;
  b['rallyCompany'](foot);
  expect(foot.order.z).toBeCloseTo(free.z);
  expect(slot(foot.order, 0, 5).x).toBeCloseTo(slot(line.order, 0, 10).x);
});
