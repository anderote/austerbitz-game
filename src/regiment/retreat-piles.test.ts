import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { newMarch, newGrand, oldForts } from './regiment';
import { deployLine } from './deployment';
import { firstRussian } from './column';
import { dist2, fieldIndex, water } from './world';
import { thawRadius } from './pyres';
import { berezina } from './scenarios';

function retreat(day: number, grand = false) {
  const c = grand ? newGrand(31) : newMarch(31);
  c.night = firstRussian(c) + day - 1;
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  const b = new Battle(c);
  // Isolate the outbreak from the independent army waves and their casualties.
  b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
  b.begin();
  b.countdown = 300;
  return b;
}
describe('Frozen retreat', () => {
  it('places piles on the five frozen retreat routes', () => {
    const battles = [new Battle(berezina())];
    battles[0].begin();
    for (const grand of [false, true]) for (let d = 7; d <= 12; d++) battles.push(retreat(d, grand));
    const counts = [0, 2, 2, 3, 2, 3];
    expect(battles.map((b) => b.pyres.sites.length)).toEqual([3, ...counts, ...counts]);
    for (const b of battles) {
      expect(b.surface.remains).toHaveLength(b.pyres.sites.length * 48);
      expect(b.kills).toBe(0);
      expect(b.risen).toBe(0);
      for (const site of b.pyres.sites) {
        expect(site.frozen).toBe(true);
        expect(b.pyres.frozenPosts.some((p) => dist2(p, site) < 4)).toBe(true);
        expect(site.dense).toBe(true);
        expect(water(site.x, site.z, b.map)).toBe(false);
      }
    }
  });
});

it('waits for the column, gives warning and raises six actual casualties without adding wave targets', () => {
  const b = retreat(10);
  const site = b.pyres.sites[1];
  b.step(5);
  expect(site.due).toBe(Infinity);
  const p = b.squads[0].men[0];
  const goal = { x: site.x, z: site.z + thawRadius - 1 };
  Object.assign(p, goal, { goal, path: [] });
  const left = b.remaining;
  b.step(3.8);
  expect(site.due).toBeCloseTo(9, 0);
  expect(b.risen).toBe(0);
  b.step(1);
  expect(site.phase).toBe('active');
  expect(b.risen).toBe(6);
  expect(b.mobs.filter((m) => m.fromPile)).toHaveLength(6);
  expect(b.remaining).toBe(left);
  expect(b.surface.remains).toHaveLength(3 * 48 - 6);
});

it('lets a torch team burn a frozen pile before it wakes', () => {
  const b = retreat(10);
  const site = b.pyres.sites[1];
  const s = b.squads[0];
  b.c.companies[s.id].gear.torches = 1;
  const p = s.men[2];
  const goal = { x: site.x, z: site.z + 10 };
  Object.assign(p, goal, { goal, path: [] });
  expect(b.pyres.order(site, [s])).toBe('');
  b.step(5);
  expect(site.phase).toBe('burning');
  expect(b.risen).toBe(0);
});
