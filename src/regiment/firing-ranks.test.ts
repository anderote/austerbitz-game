import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { newGrand, newCampaign } from './regiment';
import {
  firingDepth,
  firingLabel,
  spend,
  points,
  splitRanks,
  progress,
  validTraining,
  longService,
} from './growth';
import { firingRanks, threatenedEdges, edgeOf } from './firing-ranks';
import { slot } from './world';

describe('Infantry firing depth', () => {
  it('opens a tenth of a rank per campaign point and a quarter in Seven Nights', () => {
    const co = newGrand(42).companies[1];
    expect(firingLabel(co, 21)).toBe('3 firing ranks + 10% of rank 4');
    expect(firingDepth(co, 50)).toBe(600);
    expect(firingDepth(newCampaign(42).companies[1], 20)).toBe(600);
  });
  it('uses the new facing and living ranks, independent of roster order', () => {
    const s = new Battle(newGrand(42)).squads[1];
    s.men = s.men.filter((p) => p.ranged).slice(0, 70);
    for (const angle of [0, Math.PI / 2, 2.6]) {
      s.order = { x: 0, z: 0, files: 10, angle };
      s.men.forEach((p, i) => Object.assign(p, (p.goal = slot(s.order, i, 70))));
      const front = s.men.slice(0, 10);
      s.men.reverse();
      expect(firingRanks(s, 100, 0)).toBe(10);
      expect(front.every((p) => !p.rearRank)).toBe(true);
      expect(firingRanks(s, 310, 0)).toBe(31);
      expect(firingRanks(s, 600, 0)).toBe(60);
    }
    s.men.splice(-10);
    expect(firingRanks(s, 100, 0)).toBe(10);
    expect(s.men.slice(-10).every((p) => !p.rearRank)).toBe(true);
  });
  it('carries half a shooter across cycles in a narrow column', () => {
    const s = new Battle(newGrand(42)).squads[1];
    s.men = s.men.filter((p) => p.ranged).slice(0, 10);
    s.order.files = 5;
    s.men.forEach((p, i) => Object.assign(p, (p.goal = slot(s.order, i, 10))));
    expect(firingRanks(s, 110, 0) + firingRanks(s, 110, 1)).toBe(11);
  });
});

it('separates Rank from Accuracy and preserves previously purchased depth exactly once', () => {
  const co = newGrand(42).companies[1];
  const xp = longService[5];
  co.training = { points: { accuracy: 2 }, perks: [] };
  splitRanks(co);
  expect(firingDepth(co)).toBe(120);
  expect(progress(co, xp).stats).toBe(3);
  expect(spend(co, xp, 'accuracy')).toBe(true);
  splitRanks(co);
  expect(firingDepth(co)).toBe(120);
  expect(spend(co, xp, 'rank')).toBe(true);
  expect(firingDepth(co)).toBe(130);
  expect(points(co, 'accuracy')).toBe(3);
  expect(progress(co, xp).stats).toBe(1);
  expect(validTraining(co, xp)).toBe(true);
  const fresh = newGrand(55).companies[1];
  spend(fresh, xp, 'accuracy');
  splitRanks(fresh);
  expect(firingDepth(fresh)).toBe(100);
});
it('counts corners once, aims outward and leaves the interior idle when surrounded', () => {
  const s = new Battle(newGrand(42)).squads[1];
  s.men = s.men.filter((p) => p.ranged).slice(0, 50);
  s.at = { x: 0, z: 0 };
  s.order = { ...s.at, files: 10, angle: Math.PI / 2 };
  s.men.forEach((p, i) => Object.assign(p, (p.goal = slot(s.order, i, 50))));
  const mobs = [
    [10, 0],
    [-10, 0],
    [0, -10],
    [0, 10],
  ].map(([x, z]) => ({ x, z, health: 1 }));
  const mask = threatenedEdges(s, mobs);
  expect(mask).toBe(15);
  expect(mobs.map((m) => edgeOf(s, m))).toEqual([1, 2, 4, 8]);
  expect(firingRanks(s, 100, 0, mask)).toBe(26);
  expect(s.men[0].fireEdges).toBe(5);
  expect(s.men[25].fireEdges).toBe(0);
  expect(s.men[29].fireEdges).toBe(8);
  expect(firingRanks(s, 100, 0, 2)).toBe(10);
  expect(s.men.slice(40).every((p) => p.fireEdges === 2)).toBe(true);
});

it('opens only exposed files as the front thins, even before new orders', () => {
  const s = new Battle(newGrand(42)).squads[1];
  s.men = s.men.filter((p) => p.ranged).slice(0, 15);
  s.order = { x: 0, z: 0, angle: 0.7, files: 5 };
  s.men.forEach((p, i) => Object.assign(p, slot(s.order, i, 15)));
  const [front, middle, back] = [0, 5, 10].map((i) => s.men.slice(i, i + 5));
  expect(firingRanks(s, 100, 0)).toBe(5);
  for (const i of [0, 1, 3, 4]) front[i].hp = 0;
  expect(firingRanks(s, 100, 0)).toBe(5);
  expect(middle.map((p) => p.fireEdges)).toEqual([1, 1, 0, 1, 1]);
  expect(firingRanks(s, 200, 0)).toBe(10);
  expect(back.map((p) => p.fireEdges)).toEqual([1, 1, 0, 1, 1]);
  Object.assign(front[2], slot(s.order, 0, 15));
  firingRanks(s, 100, 0);
  expect(middle.map((p) => p.fireEdges)).toEqual([0, 1, 1, 1, 1]);
});
