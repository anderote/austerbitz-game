import { describe, expect, it } from 'vitest';
import { practiceRoll, practicePage, foldTitle } from './practice-roll';
import { practiceField } from './scenarios';
import { Battle } from './battle';
import { continental } from './itinerary';
import { stageOf } from './road';
import { historicalOrders } from './orders-book';
import { battalion, estimates, pitched } from './army-strength';
import { armyFields } from './field-party';
import { arena, water } from './world';

describe('Independent exercises', () => {
  it('keeps the old short addresses distinct from the town and later siege', () => {
    expect(foldTitle('LÜTZEN · Sant’Eufemia')).toBe('lutzen santeufemia');
    expect(practiceRoll.length).toBe(continental.grandLength);
    expect(practicePage.size).toBe(practiceRoll.length);
    expect(practicePage.get('#battle-burgos')?.field.name).toBe('Burgos castle');
    expect(practicePage.get('#battle-burgos-town')?.field.name).toBe('Burgos');
    expect(practiceField('#battle-unknown')).toBeUndefined();
  });
  it('musters the expected field, orders and deployment for every address', () => {
    for (const { field, hash } of practiceRoll) {
      const c = practiceField(hash)!;
      expect(stageOf(c)?.name, hash).toBe(field.name);
      const b = new Battle(c);
      expect(b.orders?.script.path[0].name, hash).toBe(historicalOrders[field.mapId].path[0].name);
      const estimate = estimates[field.mapId];
      expect(estimate.name, hash).toBe(field.name);
      expect(estimate.sources.length, hash).toBeGreaterThan(0);
      const large = pitched(field.mapId, historicalOrders[field.mapId]);
      expect(!!b.plan.army, hash).toBe(large);
      if (large) {
        const bounds = arena(b.map);
        const line = b.allies.filter(p => p.wing?.formation);
        expect(line.length, hash).toBe(b.plan.army!.positions.length * battalion);
        const muster = [...b.men, ...b.allies];
        expect(new Set(muster.map(m => m.x + '/' + m.z)).size, hash).toBe(muster.length);
        expect(line.some(p => b.roads.solid(p) || water(p.x, p.z, b.map) ||
          Math.abs(p.x) > bounds.right || p.z > bounds.rear || p.z < bounds.front), hash).toBe(false);
      }
      expect(b.begin(), hash).toBe(true);
      if (large) {
        expect(b.plan.total, hash).toBe(b.plan.waveCounts.reduce((sum, n) => sum + n, 0));
        expect(b.pending, hash).toBe(b.plan.waveCounts[0]);
        expect(b['spawns'].filter(s => s.troop).length, hash).toBe(b.plan.regiments[0]);
      }
    }
  }, 45000);
  it('offers every grand battle at full strength without replacing ordinary drills', () => {
    const fields = practiceRoll.filter(f => armyFields.has(f.field.name));
    expect(fields).toHaveLength(21);
    for (const {hash: base} of fields) {
      const original = practiceField(base)!;
      const standard = practiceField(base + '-army')!;
      const imperial = practiceField(base + '-imperial')!;
      expect(original.companies.length).toBeLessThan(standard.companies.length);
      const b = new Battle(standard);
      expect(stageOf(standard)?.name).toBe(stageOf(original)?.name);
      expect(standard.roster).toHaveLength(6144);
      expect(b.party?.ids).toHaveLength(24);
      expect(b.reinforcements).toHaveLength(26);
      expect(imperial.difficulty).toBe('imperial');
      expect(new Battle(imperial).plan.total).toBeGreaterThanOrEqual(b.plan.total);
      expect(b.begin()).toBe(true);
    }
    expect(practiceField('#battle-acre-army')).toBeUndefined();
    expect(practiceField('#battle-fake-imperial')).toBeUndefined();
  }, 45000);
  it('loans torches to a fresh army without carrying changes into the next drill', () => {
    const a = practiceField('#battle-mdina')!;
    for (const n of [0, 2]) {
      expect(a.companies[n].gear.torches).toBe(1);
      a.companies[n].gear.torches = 0;
      expect(practiceField('#battle-mdina')!.companies[n].gear.torches).toBe(1);
    }
    for (const address of ['#battle-smolensk', '#battle-leipzig-south', '#battle-genappe']) {
      const c = practiceField(address)!;
      expect(c.roster.length, address).toBeGreaterThan(1800);
    }
  });
});
