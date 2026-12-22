import { describe, it, expect } from 'vitest';
import { dayOf } from './field-hours';
import { allStages, roadBook } from './road';
import { opening } from './opening-view';
import { country } from './geography';

describe('First light and deployment views', () => {
  it('can seek directly to an hour and agrees across both marches', () => {
    for (const s of allStages) {
      const day = dayOf(s)!;
      const copy = dayOf(s)!;
      for (let t = 0; t < 540; t += 0.75) day.at(t);
      day.at(105.6);
      expect(day).toEqual(copy.at(105.6));
      expect(day.light).toBeGreaterThanOrEqual(0);
      expect(day.light).toBeLessThanOrEqual(1);
      if (s.field?.chapter === 'russia') expect(day).toEqual(dayOf(roadBook[s.field.index])!.at(105.6));
    }
    const at = (name: string) => dayOf(allStages.find((s) => s.name === name))!;
    expect(at('Yelnya').at(80).period).toBe('Night');
    expect(at('Borodino').at(23).period).toBe('Dawn');
    expect(at('Moscow').at(175).light).toBe(0);
    expect(at('Berezina').at(43).light).toBeLessThan(at('Berezina').at(162).light);
    expect(at('Medyn').at(45).light).toBeGreaterThan(0.85);
  });
  it('gives twelve distinct home views and keeps the deployment line above the roster', () => {
    for (const aspect of [0.45, 1, 1.6, 2.2]) {
      const previews = roadBook.map((s, i) => opening(s, country(3 + i)!.district!, aspect));
      expect(new Set(previews.map((p) => p.yaw)).size).toBe(12);
      for (const frame of previews) {
        expect(frame.span / aspect).toBeGreaterThan(77);
        expect((-frame.z * Math.sin(frame.pitch) * aspect) / frame.span).toBeLessThan(0.247);
      }
    }
  });
});
