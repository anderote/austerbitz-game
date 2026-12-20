import { describe, expect, it } from 'vitest';
import { command, createArmy, ids, improve, muster, settle } from './army';
import { battlePlan } from '../regiment/world';
import { newMarch } from '../regiment/regiment';
import { campaignLength } from '../regiment/road';
describe('Two regiments', () => {
  it('has two playable forces and larger opposition throughout the march', () => {
    const { c } = createArmy(13),
      solo = newMarch(13);
    expect(new Set(c.roster.map((m) => m.id)).size).toBe(c.roster.length);
    for (let i = 1; i <= campaignLength(c); i++) {
      c.night = solo.night = i;
      const b = muster(c);
      expect(b.plan.total).toBeGreaterThan(battlePlan(solo).total);
      expect(b.c.difficulty).toBe('guard');
      expect(b.begin()).toBe(true);
      for (const seat of [0, 1]) expect(ids(seat).every((id) => b.squads[id].men.length > 0)).toBe(true);
      b.step();
    }
  });
  it('keeps camps, equipment and training separate', () => {
    const a = createArmy(41);
    const untouched = structuredClone(a.c.companies[0]);
    expect(improve(a, 1, { kind: 'build', id: 9, key: 'school' })).toBe(true);
    expect(improve(a, 1, { kind: 'gear', id: 9, key: 'muskets' })).toBe(true);
    expect(improve(a, 1, { kind: 'skill', id: 9, key: 'watch' })).toBe(true);
    expect(improve(a, 1, { kind: 'skill', id: 0, key: 'watch' })).toBe(false);
    expect(a.c.companies[0]).toEqual(untouched);
    expect(a.camps[0]).toMatchObject({ cash: 160, school: 0 });
    expect(a.camps[1]).toMatchObject({ cash: 78, school: 1 });
  });
  it('rejects mixed commands atomically and replays accepted moves identically', () => {
    const a = createArmy(83);
    const b = muster(a.c),
      mirror = muster(JSON.parse(JSON.stringify(a.c)));
    expect(command(b, 1, { kind: 'fire', key: 'hold', id: 9, group: [9, 0] })).toBe(false);
    expect(command(b, 0, { kind: 'move', x: 1, z: 1, id: 9 })).toBe(false);
    for (const game of [b, mirror]) {
      expect(command(game, 0, { kind: 'move', id: 0, group: [0, 1], x: -40, z: 12 })).toBe(true);
      game.begin();
      for (let n = 0; n < 72; n++) game.step();
      expect(command(game, 1, { kind: 'fire', key: 'hold', id: 9 })).toBe(true);
    }
    expect(b.squads.map((s) => s.at)).toEqual(mirror.squads.map((s) => s.at));
    expect(b.squads[9].fireMode).toBe('hold');
    expect(b.squads[0].fireMode).not.toBe('hold');
  });
  it('settles one victory once and preserves the camp checkpoint on defeat', () => {
    const a = createArmy(13);
    a.camps[0].depot = 1;
    const b = muster(a.c);
    b.begin();
    // Exercise native settlement without waiting for thousands of AI soldiers.
    b['finish'](true);
    settle(a, b);
    expect(a.c.night).toBe(2);
    expect(a.camps[0].cash - a.camps[1].cash).toBe(45);
    const checkpoint = JSON.stringify(a.c);
    const retry = muster(a.c);
    retry.begin();
    retry['finish'](false);
    settle(a, retry);
    expect(JSON.stringify(a.c)).toBe(checkpoint);
  });
});
