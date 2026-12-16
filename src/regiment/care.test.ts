import { describe, expect, it, vi } from 'vitest';
import { Battle, type Man } from './battle';
import { carePlan, conductResearch, purchase, setWardOrder } from './baggage';
import { newGrand, newMarch, validate, nextDay, fit, learn, strength } from './regiment';
import { researchBook } from './studies';
import { fieldReturns } from './dispatch';

function wound(b: Battle, p: Man) {
  vi.spyOn(b, 'rng').mockReturnValueOnce(0.01);
  b['hurtMan'](p, 1e4);
}
function start(b: Battle) {
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  expect(b.begin()).toBe(true);
  b.countdown = 400;
}
function trained() {
  const c = newMarch(14);
  researchBook(c).points = 12;
  expect(conductResearch(c, 'nursing')).toBe(true);
  expect(conductResearch(c, 'rounds')).toBe(true);
  return c;
}
describe('Field care', () => {
  it('uses the existing train and protects earned capacity in old saves just once', () => {
    const c = newGrand(5),
      h = new Battle(c);
    expect(h.hospital!.assign(h, 0)).toBe(false);
    expect(setWardOrder(c, 'staff')).toBe(false);
    expect(conductResearch(c, 'nursing')).toBe(true);
    c.glory = 20;
    expect(learn(c, 'hospital')).toBe(true);
    expect(learn(c, 'lodging')).toBe(true);
    expect(purchase(c, 'beds')).toBe(true);
    expect(carePlan(c).beds).toBe(16);
    delete c.baggage!.care;
    expect(validate(c)).toBe(true);
    const old = JSON.parse(JSON.stringify(c));
    new Battle(old);
    expect(carePlan(old).beds).toBe(29);
    expect(old.baggage.care.inherited).toBe(13);
    new Battle(old);
    expect(carePlan(old).beds).toBe(29);
    expect(validate(old)).toBe(true);
    for (const preference of [
      { company: 999 },
      { inherited: 18 },
      { priority: 'veteran' },
      { priority: 'bogus' },
    ]) {
      old.baggage.care = { priority: 'regular', ...preference };
      expect(validate(old)).toBe(false);
    }
  });
  it('saves a company until deployment, prioritises its area and keeps the third trip open', () => {
    const c = trained(),
      deployment = new Battle(c);
    expect(setWardOrder(c, 'staff')).toBe(true);
    expect(deployment.hospital!.assign(deployment, 2)).toBe(true);
    const checkpoint = JSON.parse(JSON.stringify(c));
    expect(validate(checkpoint)).toBe(true);
    const b = new Battle(checkpoint),
      h = b.hospital!;
    start(b);
    expect(h.post?.company).toBe(2);
    expect(b.c.baggage!.care!.company).toBeUndefined();
    expect(setWardOrder(b.c, 'regular')).toBe(false);
    const [a, other, s] = b.squads;
    const first = a.men[0],
      local = s.men.filter((p) => p.man.role === 'private').slice(0, 4),
      officer = s.men.find((p) => p.man.role === 'officer')!;
    for (const p of [first, ...local, officer]) wound(b, p);
    b.step(0.42);
    expect(h.teams.slice(0, 3).map((t) => t.casualty.man.man.id)).toEqual([
      officer.man.id,
      local[0].man.id,
      first.man.id,
    ]);
    const before = h.teams.map((t) => t.casualty);
    expect(h.assign(b, other.id)).toBe(true);
    expect(h.teams.map((t) => t.casualty)).toEqual(before);
    expect(h.assign(b, undefined)).toBe(true);
    expect(h.post).toBeUndefined();
    b.c.baggage!.condition.ward = 0;
    expect(h.assign(b, 0)).toBe(false);
    b['finish'](true);
    expect(b.report?.care).toMatchObject({ awaiting: 6, carried: 0, admitted: 0, rescued: 0 });
    expect(validate(b.c)).toBe(true);
    b.report!.care!.awaiting = 8;
    expect(validate(b.c)).toBe(false);
  });
  it('counts people once for the tradition, records names and keeps veterans in their old places', () => {
    const c = trained();
    c.glory = 20;
    learn(c, 'hospital');
    learn(c, 'lodging');
    const b = new Battle(c),
      h = b.hospital!;
    start(b);
    const men = b.squads[2].men.slice(10, 13);
    const before = c.glory;
    for (const p of men) wound(b, p);
    b.step(75);
    expect(h.returned).toBe(3);
    expect(h.report(c, false)?.renown).toBe(0);
    wound(b, men[0]);
    b.step(73);
    expect(h.report(c, true)?.rescued).toBe(3);
    expect(h.returned).toBe(4);
    b['finish'](true);
    expect(b.report!.care).toMatchObject({ renown: 1, rescued: 3, awaiting: 0, admitted: 0, carried: 0 });
    expect(b.report!.care!.names).toContain(men[0].man.id);
    expect(fieldReturns(c, b.report!, false)).toContain('Convalescents');
    expect(c.glory - before).toBe(b.report!.glory);
    expect(nextDay(c)).toBe(true);
    expect(men.every((p) => fit(c, p.man) && p.man.company === 2)).toBe(true);
    expect(strength(c, 2)).toBe(120);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
  });
  it('skips a blocked pickup, honours experience order and retries without using a team', () => {
    const c = trained();
    expect(setWardOrder(c, 'veteran')).toBe(true);
    const b = new Battle(c),
      h = b.hospital!;
    start(b);
    const [first, leader, senior] = b.squads[0].men.slice(10, 13);
    leader.man.xp = 222;
    senior.man.xp = 127;
    for (const soldier of [first, leader, senior]) wound(b, soldier);
    const route = vi.spyOn(b.roads, 'via').mockReturnValueOnce(undefined);
    const dispatch = () => h.update(b, b.roads, 0, () => false);
    dispatch();
    expect(route).toHaveBeenCalled();
    expect(h.teams).toHaveLength(0);
    b.time += 0.2;
    dispatch();
    expect(h.teams[0].casualty.man).toBe(senior);
    b.time += 2;
    dispatch();
    expect(h.teams[1].casualty.man).toBe(leader);
    route.mockRestore();
  });
  it('separates collection, transport and care when a battle ends mid-trip', () => {
    const c = trained(),
      b = new Battle(c),
      h = b.hospital!;
    start(b);
    const men = b.squads[2].men.slice(12, 15);
    wound(b, men[0]);
    for (let i = 0; i < 50 && !h.teams[0]?.loaded; i++) b.step(0.25);
    expect(h.teams[0].loaded).toBe(true);
    wound(b, men[1]);
    for (let i = 0; i < 90 && !h.beds.length; i++) b.step(0.25);
    wound(b, men[2]);
    b['finish'](true);
    expect(b.report!.care).toMatchObject({ awaiting: 1, carried: 1, admitted: 1 });
    expect(b.report!.hurt).toHaveLength(3);
    expect(validate(c)).toBe(true);
  });
  it('uses the chosen priority at dawn even when the draft is closed', () => {
    const c = trained();
    expect(setWardOrder(c, 'staff')).toBe(true);
    const b = new Battle(c);
    start(b);
    const file = b.squads[0].men;
    const officer = file.find((p) => p.man.role === 'officer')!;
    const privates = file.filter((p) => p.man.role === 'private').slice(0, 11);
    for (const p of privates) p.man.xp = 250;
    for (const p of [...privates, officer]) wound(b, p);
    b['finish'](true);
    expect(nextDay(c)).toBe(true);
    expect(fit(c, officer.man)).toBe(true);
    expect(privates.filter((p) => fit(c, p.man))).toHaveLength(7);
    expect(strength(c, 0)).toBe(120);
    expect(validate(c)).toBe(true);
  });
});
