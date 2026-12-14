import { describe, expect, it } from 'vitest';
import muster from '../../docs/regiment/muster.json';
import { Battle } from './battle';
import { newExpedition, nextDay, treat } from './regiment';
import { rolls } from './column';
import { drawProgress, marchHistory, recordedHalts, traceHalts, type HaltRecord } from './march-history';

describe('Trace the Russian march', () => {
  it('keeps arrivals, discharges, battles and the two roads distinct throughout the 1812 example', () => {
    const sample = muster as HaltRecord[];
    const frames = traceHalts(sample);
    expect(frames).toHaveLength(35);
    expect(frames[0]).toMatchObject({ moment: 'start', fit: 2150, living: 2150 });
    expect(frames[1]).toMatchObject({ moment: 'battle', fit: 1985, living: 2061, fallen: 89 });
    expect(frames[2]).toMatchObject({
      moment: 'travel',
      fit: 1975,
      living: 2038,
      deadOnRoad: 5,
      missing: 18,
    });
    expect(frames[2].orders).toBe('Steady march · Wounded first');
    expect(frames[2].detail).toContain('37 recovered');
    expect(frames[3]).toMatchObject({ moment: 'camp', fit: 2010, living: 2038 });
    expect(frames.at(-1)).toMatchObject({
      index: 11,
      moment: 'battle',
      fit: 1058,
      living: 1131,
      deadOnRoad: 120,
      missing: 264,
      fallen: 635,
    });
    expect(frames.at(-1)?.detail).toContain('1,756 escorted across');
    const { peak, ink } = drawProgress(frames);
    expect(peak).toBe(2150);
    for (const [j, f] of frames.entries()) {
      expect(f.fit).toBeLessThanOrEqual(f.living);
      expect(f.living + f.fallen + f.deadOnRoad + f.missing).toBe(2150);
      const tip = ink(j, 0);
      expect(Boolean(tip.home)).toBe(f.index > 5 || (f.index === 5 && f.moment === 'battle'));
      for (const t of [0, 0.27, 0.53, 0.94, 1]) {
        expect(JSON.stringify(ink(j, t))).not.toMatch(/NaN|Infinity|null|undefined/);
      }
      if (j + 1 < frames.length) {
        expect(ink(j, 1).position[0]).toBeCloseTo(ink(j + 1, 0).position[0]);
        expect(ink(j, 1).position[1]).toBeCloseTo(ink(j + 1, 0).position[1]);
      }
    }
  });
  it('stops at the last recorded event, including a defeat or an arrival without a battle', () => {
    const first = muster[0] as HaltRecord;
    const withdrawal = { ...first, battle: { ...first.battle!, won: false }, next: undefined };
    const defeat = traceHalts([withdrawal]);
    expect(defeat).toHaveLength(2);
    expect(defeat[1].heading).toContain('Withdrawal');
    const arrival = traceHalts([first, { ready: first.next!.ready, survivors: first.next!.survivors }]);
    expect(arrival).toHaveLength(3);
    expect(arrival.at(-1)?.moment).toBe('travel');
    expect(drawProgress(arrival).ink(2, 0).home).toBe('');
    expect(traceHalts([])).toEqual([]);
  });
  it('recovers the true old discharge count from the roster and leaves the save untouched', () => {
    const c = newExpedition(221);
    expect(marchHistory(c)).toEqual([]);
    const b = new Battle(c);
    expect(b.begin()).toBe(true);
    for (const p of b.men.slice(60, 155)) b.hurt.push(p.man.id);
    b['finish'](true);
    expect(marchHistory(c)).toHaveLength(2);
    expect(nextDay(c, { pace: 'steady', load: 'patients', coats: false })).toBe(true);
    const entry = c.history[0].column!.next!;
    const discharged = entry.recovered;
    expect(discharged).toBeGreaterThan(0);
    entry.recovered = 0;
    const before = JSON.stringify(c);
    expect(recordedHalts(c)[0].next?.recovered).toBe(discharged);
    expect(marchHistory(c).at(-1)).toMatchObject({ moment: 'travel', fit: rolls(c).ready });
    expect(JSON.stringify(c)).toBe(before);
    const m = c.roster.find((m) => !m.fallen && m.returnDay > c.night)!;
    expect(treat(c, m)).toBe(true);
    expect(marchHistory(c).at(-1)).toMatchObject({ moment: 'camp', fit: rolls(c).ready });
    delete c.history[0].column;
    expect(marchHistory(c)).toEqual([]);
  });
});
