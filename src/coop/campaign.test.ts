import { expect, it } from 'vitest';
import { combine, returns, companies } from './campaign';
import { newCampaign, newExpedition, validate, nextDay } from '../regiment/regiment';
import { muster, command } from './army';
import { battlePlan } from '../regiment/world';
import { continental } from '../regiment/itinerary';
for (const key of ['classic', 'europe', ...continental.chapters.map((c) => c.key)])
  it(
    'two original regiments ' + key,
    () => {
      const pair = [12, 34].map((seed) =>
        key === 'classic'
          ? newCampaign(seed)
          : newExpedition(seed, 'regular', key !== 'russia', key === 'russia' ? undefined : key),
      );
      pair[1].stores += 400;
      const c = combine(pair),
        b = muster(c);
      expect(b.plan.total).toBeGreaterThan(battlePlan(pair[0]).total);
      const [a, z] = [0, 1].map((seat) => companies(c, seat));
      expect(command(b, 0, { kind: 'halt', id: z[0] })).toBe(false);
      expect(b.squads[a[0]].at.x).toBeLessThan(b.squads[z[0]].at.x);
      expect(b.begin()).toBe(true);
      for (let i = 0; i < 12; i++) b.step();
      const victim = b.squads[z[0]].men[0];
      b.turnFromRot(victim);
      b['finish'](true);
      for (const [seat, out] of returns(pair, b).entries()) {
        expect(out.companies.length).toBe(pair[seat].companies.length);
        expect(out.stores).toBe(pair[seat].stores + out.history[0].stores);
        expect(out.history[0].lost.includes(victim.man.id - pair[0].nextId)).toBe(seat === 1);
        expect(validate(out)).toBe(true);
        if (out.status === 'dawn') {
          expect(nextDay(out)).toBe(true);
          expect(validate(out)).toBe(true);
        }
      }
    },
    30000,
  );
