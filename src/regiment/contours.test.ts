import { describe, expect, it } from 'vitest';
import { SurveyLines, contours, heightInterval } from './contours';
import { arena, ground, brook, road, river, crossings, pace, fork } from './world';
import { grandBook, grandOffset } from './road';

describe('Topographic review', () => {
  it('connects an open stroke, closes the hilltop and ends at a bank', () => {
    const field = (values: number[]) =>
      contours({ x: 0, z: 0, cols: 3, rows: 3, step: 1, grid: new Float32Array(values) }, 1);
    const ring = field([0, 0, 0, 0, 1.5, 0, 0, 0, 0]);
    expect(ring).toHaveLength(1);
    expect(ring[0].line).toHaveLength(5);
    expect(ring[0].line[0]).toEqual(ring[0].line.at(-1));
    const slope = [0, 0.5, 1.5, 0, 0.5, 1.5, 0, 0.5, 1.5];
    const line = field(slope)[0].line;
    expect(line.length).toBe(3);
    expect(line.every((p) => p.x === 1.5)).toBe(true);
    slope[8] = NaN;
    expect(field(slope)[0].line.length).toBe(2);
  });
  it('keeps one cached survey per field as the view changes', () => {
    const chart = new SurveyLines();
    const a = chart.get(grandOffset, 0.25);
    expect(a.length).toBeGreaterThan(3);
    expect(chart.get(grandOffset, 0.25)).toBe(a);
    expect(chart.get(grandOffset, 0.5)).not.toBe(a);
    expect(chart.get(grandOffset + 1, 0.25)).not.toBe(a);
    expect(heightInterval(15, 1400, 0.8)).toBeLessThan(heightInterval(300, 1400, 0.8));
  });
  it('broadens the ridge and leaves open ground on a plain', () => {
    const grade = (name: string) => {
      const map = grandOffset + grandBook.findIndex((s) => s.name === name);
      const bounds = arena(map),
        samples: number[] = [];
      for (let x = 1; x < bounds.right; x += 3)
        for (let z = bounds.front; z < bounds.rear; z += 5) {
          const d =
            Math.hypot(
              ground(x + 1, z, map) - ground(x - 1, z, map),
              ground(x, z + 1, map) - ground(x, z - 1, map),
            ) * 0.5;
          samples.push(d);
        }
      samples.sort((a, b) => a - b);
      return samples[Math.floor(samples.length * 0.95)];
    };
    expect(grade('Valmy')).toBeLessThan(0.045);
    expect(grade('Waterloo')).toBeGreaterThan(grade('Valmy') * 2);
    expect(grade('Borodino')).toBeLessThan(0.16);
  });
  it('threads the approaches through their actual bridge decks', () => {
    for (let i = 0; i < grandBook.length; i++) {
      const m = grandOffset + i;
      if (!river(m)) continue;
      crossings[m].forEach((x, k) => {
        const z = brook(x, m);
        expect(k === 1 ? road(z, m) : fork(z, m, k === 0 ? -1 : 1)).toBeCloseTo(x, 1);
        expect(pace(x, z, m)).toBeGreaterThan(0);
      });
    }
  });
});
