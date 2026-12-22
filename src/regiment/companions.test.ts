import { expect, it } from 'vitest';
import { Battle, squadStats } from './battle';
import { foughtAt, recordField } from './companions';
import { temperament } from './distinctions';
import { newGrand, nextDay, validate, type Campaign } from './regiment';
import { newExpedition } from './regiment';
import { combine, returns } from '../coop/campaign';
import { muster } from '../coop/army';

function field(c: Campaign = newGrand(321)) {
  const b = new Battle(c);
  b.begin();
  b['spawns'].length = 0;
  b.countdown = 180;
  return b;
}
it('names the surviving sergeant on the field and decorates the actual drummer on the rally', () => {
  const b = field(),
    c = b.c,
    s = b.squads[1],
    old = s.men.find((p) => p.man.role === 'officer')!;
  const [next, drum] = s.men.filter((p) => p.man.role === 'private');
  next.man.role = 'sergeant';
  next.man.xp = 120;
  drum.man.role = 'drummer';
  Object.assign(next, s.at);
  Object.assign(drum, s.at);
  old.hp = 0;
  b.lost.push(old.man.id);
  b.duty!.stories.relieve(s, old);
  squadStats(c, s, b.plan.weather, b.squads);
  expect(s.acting).toBe(next);
  expect(s.kit.command).toBe(temperament(c, next.man));
  s.routing = 5;
  b['rallyCompany'](s);
  b['finish'](true);
  const mentions = b.report!.citations!.mentions!;
  expect(mentions.find((t) => t.kind === 'drum')?.who).toBe(drum.man.id);
  expect(mentions.find((t) => t.kind === 'command')?.other).toBe(old.man.id);
  expect(drum.man.personal?.medals).toContain('cadence');
  expect(next.man.role).toBe('officer');
  expect(validate(c)).toBe(true);
  mentions[0].who = 999999;
  expect(validate(c)).toBe(false);
});
it('keeps exact postings without backfilling a legacy soldier or counting detached days', () => {
  const m = newGrand(33).roster[0];
  m.served = 5;
  for (const day of [7, 8, 9, 9, 13, 14, 16]) recordField(m, day);
  expect(m.personal!.fields).toEqual([7, 9, 13, 14, 16, 16]);
  expect(foughtAt(m, 4)).toBe(false);
  expect(foughtAt(m, 7)).toBe(true);
  expect(foughtAt(m, 10)).toBe(false);
  expect(foughtAt(m, 16)).toBe(true);
});
it('forms stable pairs, records a loss and keeps the old comrade on the roll', () => {
  const c = newGrand(33);
  for (let i = 0; i < 2; i++) {
    c.detail = { day: c.night, ids: [0, 1] };
    const b = field(c);
    b['finish'](true);
    expect(validate(c)).toBe(true);
    nextDay(c);
  }
  const live = structuredClone(c);
  const m = live.roster.find((m) => m.company === 1 && m.personal?.peer && !m.personal.rival)!;
  const peer = live.roster.find((n) => n.id === m.personal!.peer)!;
  expect(peer.personal?.peer).toBe(m.id);
  expect(live.roster.some((m) => m.personal?.rival)).toBe(true);
  live.detail = { day: live.night, ids: [0, 1] };
  const b = field(live);
  const fallen = b.men.find((p) => p.man.id === peer.id)!;
  fallen.hp = 0;
  b.lost.push(peer.id);
  b['finish'](true);
  expect(b.report!.citations!.mentions).toContainEqual(
    expect.objectContaining({ kind: 'loss', who: m.id, other: peer.id }),
  );
  expect(validate(live)).toBe(true);
  peer.personal!.peer = peer.id;
  expect(validate(live)).toBe(false);
});
it('returns both commanders’ partnerships and mentions to their original ID spaces', () => {
  let pair = [13, 72].map((seed) => newExpedition(seed, 'regular', true));
  for (let day = 1; day <= 3; day++) {
    for (const c of pair) c.detail = { day, ids: [0, 1] };
    const b = muster(combine(pair));
    b.begin();
    for (const s of b.squads) if (s.men.length) b.duty?.stories.gun(s.men[0]);
    b['finish'](true);
    pair = returns(pair, b);
    for (const c of pair) {
      expect(validate(c)).toBe(true);
      if (day === 2) expect(c.roster.some((m) => m.personal?.peer !== undefined)).toBe(true);
      expect(c.history.at(-1)!.citations?.mentions?.some((t) => t.kind === 'gun')).toBe(true);
      for (const t of c.history.at(-1)!.citations?.mentions ?? [])
        expect(c.roster.find((m) => m.id === t.who)?.company).toBe(t.company);
      nextDay(c);
    }
  }
});
