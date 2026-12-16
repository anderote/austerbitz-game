import { describe, expect, it } from 'vitest';
import { continental } from './itinerary';
import { marchDistance } from './atlas-relief';
import survey from './atlas-terrain.json';

describe('Campaign atlas', () => {
  it('joins the actual field coordinates in all 24 campaigns even when labels are displaced', () => {
    expect(continental.chapters).toHaveLength(24);
    for (const ch of continental.chapters) {
      const path = survey.roads[ch.key as keyof typeof survey.roads];
      expect(path.length).toBe(ch.fields.length - 1);
      for (const [i, leg] of path.entries()) {
        const ends = ch.fields
          .slice(i, i + 2)
          .flatMap((p) => [Math.round(1000 * p.x), Math.round(1000 * p.y)]);
        expect([...leg.slice(0, 2), ...leg.slice(-2)], ch.key).toEqual(ends);
        expect(marchDistance(ch.key, i + 1)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
