import { describe, it, expect } from 'vitest';
import { cardSpan, commandGroups, timeKey } from './command-keys';
import { Battle } from './battle';
import { newMarch } from './regiment';

describe('Command shortcuts', () => {
  it('groups companies by exact type in card order and keeps numbers stable after losses', () => {
    const b = new Battle(newMarch(11));
    const saved = new Map<number, number[]>();
    const defaults = commandGroups(b, saved);
    expect(defaults.get(1)).toEqual([0, 3]);
    expect(defaults.get(2)).toContain(1);
    expect([...defaults.values()].flat().sort()).toEqual(b.squads.map((s) => s.id));
    for (const ids of defaults.values()) expect(new Set(ids.map((i) => b.c.companies[i].arm)).size).toBe(1);
    saved.set(1, [2, 3]);
    expect(commandGroups(b, saved).get(1)).toEqual([2, 3]);
    saved.delete(1);
    expect(commandGroups(b, saved).get(1)).toEqual([0, 3]);
    for (const i of [0, 3]) for (const m of b.squads[i].men) m.hp = 0;
    const next = commandGroups(b, saved);
    expect(next.get(1)).toEqual([]);
    expect(next.get(2)).toEqual(defaults.get(2));
  });

  it('selects inclusive spans in display order and retains the anchor in reverse', () => {
    const cards = [0, 3, 1, 2, 5];
    expect(cardSpan(cards, 0, 2)).toEqual([0, 3, 1, 2]);
    expect(cardSpan(cards, 2, 0)).toEqual([2, 1, 3, 0]);
    expect(cardSpan(cards, 2, 2)).toEqual([2]);
    expect(cardSpan(cards, 4, 5)).toEqual([5]);
    expect(cardSpan(cards, undefined, 1)).toEqual([1]);
  });
  it('steps speed, pauses at the bottom and leaves digits and modifiers alone', () => {
    const key = (key: string, rate: number, ctrlKey = false) =>
      timeKey({ key, ctrlKey } as KeyboardEvent, rate);
    expect([0, 0.5, 1, 2].map((v) => key(',', v))).toEqual(['', 'pause', 'speed:0.5', 'speed:1']);
    expect([0, 0.5, 1, 2].map((v) => key('.', v))).toEqual(['speed:0.5', 'speed:1', 'speed:2', '']);
    expect(key(';', 1)).toBe('pause');
    for (const n of '0123456789') expect(key(n, 1)).toBeUndefined();
    expect(key(',', 1, true)).toBeUndefined();
  });
});
