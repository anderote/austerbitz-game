import { it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import { gunSections } from './columns';
import { newGrand, newExpedition, newMarch, nextDay, validate, type Campaign } from './regiment';
import { choosePrize, forcedMarch, prizeReturn, valueOfPiece } from './field-prizes';
import { prediction } from './column';
import { arena } from './world';

function field(c: Campaign) {
  const b = new Battle(c);
  b.begin();
  b['spawns'].length = 0;
  b.mobs.length = 0;
  b.countdown = 300;
  return b;
}

function take(c: Campaign = newMarch(19)) {
  const b = field(c),
    s = b.squads.find((q) => q.men.some((p) => b.guns.canTow(p)))!,
    p = s.men.find((m) => b.guns.canTow(m))!;
  b['spawn']({ ...gunSections(b.map, 1, 1, 42)[0], x: p.x, z: p.z, kind: 'lost' });
  const m = b.mobs.at(-1)!;
  Object.assign(m, { x: p.x, z: p.z });
  b['damageMob'](m, 1e4);
  const gun = b.guns.at(m)!;
  expect(gun).toMatchObject({ arm: 'twelve', foreign: true, spiked: false });
  expect(b.guns.order(s, gun)).toBe(true);
  b.step(4.5);
  const q = s.men.find((q) => q.gun)!;
  expect(q).toMatchObject({ gun: 'twelve', foreignGun: true });
  return { b, s, q, c };
}
it('keeps a captured gun through a real march, then loses it if the crew spikes it', () => {
  const { b, c } = take();
  b['finish'](true);
  expect(b.report!.prizes).toHaveLength(1);
  expect(validate(c)).toBe(true);
  const next = structuredClone(c);
  expect(nextDay(next)).toBe(true);
  const before = next.roster.length;
  const again = field(next);
  const crew = again.men.filter((q) => q.gun);
  expect(crew).toHaveLength(1);
  expect(crew[0].gun).toBe('twelve');
  expect(next.roster).toHaveLength(before);
  const s = again.squads[crew[0].man.company];
  expect(again.guns.spike(s)).toBe(true);
  again.step(4.3);
  expect(prizeReturn(again, true)).toBeUndefined();
  expect(again.guns.pieces.some((q) => q.spiked)).toBe(true);
});
it('credits a sale at departure, never on inspection, redrawing orders, or a lost field', () => {
  const { b, c } = take();
  expect(prizeReturn(b, false)).toBeUndefined();
  b['finish'](true);
  const home = structuredClone(c);
  const before = c.stores;
  for (const choice of ['sell', 'keep', 'sell']) expect(choosePrize(c, 0, choice)).toBe(true);
  expect(c.stores).toBe(before);
  expect(validate(c)).toBe(true);
  expect(nextDay(c) && nextDay(home)).toBe(true);
  expect(choosePrize(c, 0, 'sell')).toBe(false);
  expect(c.stores - home.stores).toBe(valueOfPiece.twelve);
  expect(field(c).men.some((q) => q.gun)).toBe(false);
  expect(nextDay(c)).toBe(false);
  expect(c.stores - home.stores).toBe(valueOfPiece.twelve);
});
it('cannot sell a friendly carriage or an unclaimed piece and rejects contrived orders', () => {
  const { b, c, q } = take();
  q.foreignGun = false;
  expect(prizeReturn(b, true)).toBeUndefined();
  q.foreignGun = true;
  b.guns.drop(q);
  expect(prizeReturn(b, true)).toBeUndefined();
  b['finish'](true);
  expect(choosePrize(c, 0, 'keep')).toBe(false);
  c.history.at(-1)!.prizes = [{ order: 'lend', man: q.man.id, company: 0, arm: 'twelve' }];
  expect(validate(c)).toBe(false);
});
it('uses teams for eight extra patients in Russia, without importing replacements', () => {
  const { b, c } = take(newExpedition(19));
  b['finish'](true);
  const order = prediction(c);
  expect(choosePrize(c, 0, 'lend')).toBe(false);
  expect(choosePrize(c, 0, 'ward')).toBe(true);
  expect(prediction(c).extra - order.extra).toBe(8);
  expect(validate(c)).toBe(true);
  expect(nextDay(c)).toBe(true);
  expect(field(c)['reliefFromCorps']).toEqual([]);
});
it('brings a corps reserve in from a flank after the delay and keeps its men off the roll', () => {
  const { b, c } = take(newGrand(51));
  b['finish'](true);
  expect(choosePrize(c, 0, 'ward')).toBe(false);
  expect(choosePrize(c, 0, 'lend')).toBe(true);
  expect(validate(c)).toBe(true);
  nextDay(c);
  const fight = field(c);
  const n = fight.wings.length,
    size = c.roster.length;
  fight['clock'] = Math.floor(24 / STEP) - 2;
  fight.step(STEP);
  expect(fight.wings).toHaveLength(n);
  fight.step(STEP * 2);
  expect(fight.wings).toHaveLength(n + 1);
  const relief = fight.wings.at(-1)!;
  expect(relief.men).toHaveLength(36);
  expect(Math.abs(relief.at.x)).toBeGreaterThan(arena(fight.map).right - 32);
  expect(c.roster).toHaveLength(size);
});
it('advances the reserve only after a missed crossing and for one posting', () => {
  const { b, c } = take();
  b['finish'](true);
  const o = c.history.at(-1)!.orders!;
  o.lostCrossing = true;
  expect(validate(c)).toBe(true);
  nextDay(c);
  expect(forcedMarch(c)).toBe(true);
  const clean = structuredClone(c);
  delete clean.history.at(-1)!.orders!.lostCrossing;
  const pursuit = field(c),
    ordinary = field(clean);
  expect(ordinary.command!['decideAt'] - pursuit.command!['decideAt']).toBeCloseTo(5);
  pursuit['finish'](true);
  expect(forcedMarch(c)).toBe(false);
});
