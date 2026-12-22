import { expect, it } from 'vitest';
import { combine, returns, companies } from './campaign';
import { newCampaign, newExpedition, validate, nextDay } from '../regiment/regiment';
import { muster, command } from './army';
import { battlePlan } from '../regiment/world';
import { continental } from '../regiment/itinerary';
import { choosePrize, valueOfPiece } from '../regiment/field-prizes';
import { blankCitation } from '../regiment/distinctions';

it('keeps the two captains’ captured standards on the right companies between joint battles', () => {
  const pair = [12, 34].map(seed => newExpedition(seed, 'regular', true));
  const c = combine(pair), field = muster(c);
  field.begin();
  field['finish'](true);
  const awards = field.report!.citations ??= blankCitation();
  const own = companies(c, 0)[0], guest = companies(c, 1)[0];
  for (const company of [own, guest, guest, guest]) {
    const man = field.squads[company].men[awards.colours.length].man.id;
    awards.colours.push({ company, man, day: 1, enemy: 'Prussian', number: 41 + awards.colours.length });
  }
  const back = returns(pair, field);
  for (const campaign of back) expect(nextDay(campaign)).toBe(true);
  const next = muster(combine(back));
  expect(next.squads[own].keptColours).toBe(1);
  expect(next.squads[guest].keptColours).toBe(3);
  expect(next.squads[guest + 1].keptColours).toBe(0);
  back[1].history[0].citations!.colours[0].exchanged = 2;
  expect(muster(combine(back)).squads[guest].keptColours).toBe(2);
});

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

it('returns each captured gun to its own commander, with independent orders for tomorrow', () => {
  const pair = [17, 38].map(seed => newExpedition(seed));
  const c = combine(pair), field = muster(c);
  field.begin();
  const volunteers = [0, 1].map(seat => {
    const company = companies(c, seat).find(i => field.squads[i].men.some(p => field.guns.canTow(p)))!;
    const man = field.squads[company].men.find(p => field.guns.canTow(p))!;
    man.gun = seat ? 'twentyFour' : 'six';
    man.foreignGun = true;
    return man;
  });
  field['finish'](true);
  const [home, guest] = returns(pair, field);
  for (const [seat, regiment] of [home, guest].entries()) {
    expect(validate(regiment)).toBe(true);
    expect(regiment.history[0].prizes).toEqual([{
      man: volunteers[seat].man.id - (seat ? pair[0].nextId : 0),
      company: volunteers[seat].man.company - (seat ? c.wing!.split : 0),
      arm: seat ? 'twentyFour' : 'six',
      order: 'keep'
    }]);
  }
  const comparison = structuredClone(home);
  expect(choosePrize(home, 0, 'sell')).toBe(true);
  for (const regiment of [home, guest, comparison]) expect(nextDay(regiment)).toBe(true);
  expect(home.stores - comparison.stores).toBe(valueOfPiece.six);
  const next = muster(combine([home, guest]));
  next.begin();
  const guns = next.men.filter(p => p.foreignGun);
  expect(guns).toHaveLength(1);
  expect(guns[0].gun).toBe('twentyFour');
  expect(companies(next.c, 1)).toContain(guns[0].man.company);
});
