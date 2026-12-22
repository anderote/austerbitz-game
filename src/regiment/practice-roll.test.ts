import { describe, expect, it } from 'vitest';
import { practiceRoll, practicePage, foldTitle } from './practice-roll';
import { practiceField } from './scenarios';
import { Battle } from './battle';
import { continental } from './itinerary';
import { stageOf } from './road';
import { historicalOrders } from './orders-book';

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
      expect(b.begin(), hash).toBe(true);
    }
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
