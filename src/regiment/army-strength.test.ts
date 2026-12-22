import { describe, expect, it } from 'vitest';
import { battalion, bodyFor, withArmies } from './army-strength';
import { Battle } from './battle';
import { newExpedition, validate } from './regiment';
import { practiceField } from './scenarios';
import { battlePlan } from './world';

describe('Field armies', () => {
  it('keeps the smaller drills and old campaign saves playable', () => {
    const old = newExpedition(177, 'regular');
    const original = battlePlan(old);
    expect(original.army).toBeUndefined();
    expect(battlePlan(JSON.parse(JSON.stringify(old)))).toEqual(original);
    const column = withArmies(structuredClone(old));
    const full = battlePlan(column);
    expect(full.army?.positions.length).toBeGreaterThan(0);
    expect(full.waveCounts[0]).toBeGreaterThan(original.waveCounts[0]);
    expect(full.waveCounts.slice(1)).toEqual(original.waveCounts.slice(1));
    const drill = practiceField('#battle-the-pyramids-regiment')!;
    expect(battlePlan(drill).army).toBeUndefined();
    expect(battlePlan(practiceField('#battle-the-pyramids')!).army).toBeDefined();
    expect(battlePlan(practiceField('#battle-jemappes')!).army).toBeUndefined();
    expect(battlePlan(practiceField('#battle-jemappes')!).waveCounts).toHaveLength(3);
    expect(battlePlan(practiceField('#endless')!).army).toBeUndefined();
  });
  it('saves supporting regiments separately from the campaign roster', () => {
    const c = withArmies(newExpedition(177, 'regular'));
    const own = c.roster.length;
    const b = new Battle(c);
    const friendly = b.allies.length;
    expect(friendly).toBeGreaterThan(960);
    expect(b.begin()).toBe(true);
    expect(b.withdraw()).toBe(true);
    expect(c.history.at(-1)?.support?.fielded).toBe(friendly);
    expect(c.roster.length).toBe(own);
    const copy = JSON.parse(JSON.stringify(c));
    expect(validate(copy)).toBe(true);
    copy.route.armies = 'yes';
    expect(validate(copy)).toBe(false);
  });
  it('holds the deployed front fixed when buying replacements', () => {
    const initial = () => ({
      waveCounts: [480, 150],
      regiments: [400, 0],
      total: 630,
      wings: [] as number[],
    });
    const p = initial();
    const formation = bodyFor(p, 27, 250, 1560, false)!;
    expect(formation.positions.length * battalion).toBeGreaterThan(0);
    expect(p.total).toBe(630 + formation.attackers);
    expect(p.regiments).toEqual([400 + formation.attackers, 0]);
    const second = initial();
    const unchanged = bodyFor(second, 27, 250, 2700, false, undefined, formation)!;
    expect(unchanged.positions).toEqual(formation.positions);
    const light = bodyFor(initial(), 27, 250, 1560, true)!;
    expect(light.attackers).toBeLessThan(formation.attackers);
    const undead = initial();
    undead.regiments[0] = 0;
    expect(bodyFor(undead, 27, 250, 1560, false)?.living).toBe(false);
    expect(undead.regiments[0]).toBe(0);
  });
  it('sends supporting battalions to cover a breach without moving the player', () => {
    const b = new Battle(withArmies(newExpedition(177, 'regular')));
    b.begin();
    const o = b.orders!;
    const line = b.wings.filter((w) => w.formation);
    const before = line.map((w) => ({ ...w.station }));
    const player = b.men.map((s) => ({ ...s.goal }));
    o.index = 1;
    o['prepare'](true);
    expect(o.step?.action).toBe('breach');
    expect(line.filter((w, i) => w.station.x !== before[i].x || w.station.z !== before[i].z)).toHaveLength(4);
    expect(b.men.map((s) => s.goal)).toEqual(player);
  });
});
