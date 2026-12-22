import { expect, it } from 'vitest';
import { Battle } from './battle';
import { newGrand } from './regiment';
import {
  cardParty,
  cardSeat,
  infirmaryStage,
  mess,
  rollCall,
  rounds,
  surgeries,
  quietPlot,
} from './camp-rounds';
import { campsKey, expansionSites } from './camp-model';
import { footway } from './bivouac-view';

it('reserves the table for real off-duty men and seats a pair of comrades together', () => {
  const c = newGrand(309);
  const fire = mess(c);
  const [a, b, d] = c.roster.filter((m) => !fire.includes(m));
  a.personal = { peer: b.id, since: 1 };
  b.personal = { peer: a.id, since: 1 };
  d.returnDay = c.night + 2;
  const seated = cardParty(c);
  expect(seated.slice(0, 2)).toEqual([a, b]);
  expect(new Set([...fire, ...seated]).size).toBe(12);
  expect(seated.includes(d)).toBe(false);
  expect(rounds(c)[0].detail).toContain(b.name);
  for (let i = 0; i < 4; i++) {
    const { x, z } = cardSeat(i);
    expect(footway(x, z)).toBe(false);
  }
  a.fallen = 1;
  expect(cardParty(c)).not.toContain(a);
  expect(rounds(c)[0].name).not.toMatch(/friends/);
});
it('counts casualties on the roll, never burying deserters, and takes down the burial party next morning', () => {
  const c = newGrand(77);
  c.night = 2;
  c.roster[0].fallen = 1;
  c.roster[0].struck = 'desertion';
  expect(rollCall(c).dead).toBe(0);
  expect(rounds(c).some((s) => s.link?.[0] === 'memorial')).toBe(false);
  c.roster[1].fallen = 1;
  c.roster[2].returnDay = 3;
  const roll = rollCall(c);
  expect([roll.dead, roll.recent, roll.wounded]).toEqual([1, 1, 1]);
  expect(rounds(c).find((s) => s.link?.[0] === 'memorial')?.detail).toContain(c.roster[1].name);
  expect(footway(quietPlot.x, quietPlot.z, expansionSites(c))).toBe(false);
  c.night = 3;
  expect(rollCall(c)).toMatchObject({ dead: 1, recent: 0, wounded: 0 });
  expect(rounds(c).map((s) => s.name)).toContain('The remembrance ground');
});
it('keeps growing the central hospital after the tent streets are built', () => {
  const b = new Battle(newGrand(771));
  const c = b.c;
  const stages = new Set<string>();
  [1, 2, 6, 12, 25, 40].forEach((rank, i) => {
    c.baggage!.rank.ward = rank;
    expect(infirmaryStage(c)).toBe(i);
    expect(rounds(c).some((s) => s.name === surgeries[i])).toBe(true);
    stages.add(campsKey(b));
  });
  expect(stages.size).toBe(6);
  c.baggage!.condition.ward = 0;
  expect(infirmaryStage(c)).toBe(-1);
  expect(rounds(c).some((s) => s.link?.[0] === 'inspect:ward')).toBe(false);
});
