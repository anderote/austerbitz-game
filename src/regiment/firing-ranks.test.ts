import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { newGrand, newCampaign } from './regiment';
import { firingDepth, firingLabel } from './growth';
import { firingRanks } from './firing-ranks';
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
      s.men.forEach((p, i) => (p.goal = slot(s.order, i, 70)));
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
    s.men.forEach((p, i) => (p.goal = slot(s.order, i, 10)));
    expect(firingRanks(s, 110, 0) + firingRanks(s, 110, 1)).toBe(11);
  });
});
