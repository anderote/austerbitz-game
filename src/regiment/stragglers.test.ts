import { describe, it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import { newMarch, oldForts } from './regiment';
import { deployLine, lineLimit } from './deployment';
import { fixedPost, request } from './objectives';
import { obstruction } from './geography';
import { fieldIndex, dist2, order, water } from './world';
import { continental } from './itinerary';
import { campaignLength } from './road';

function start(day: number, long: boolean) {
  const c = long ? newMarch(177, 'regular', true, 'europe') : newMarch(177);
  c.night = day;
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  const b = new Battle(c);
  b.state = 'fight';
  b.wave = 1;
  b.objective = 'open';
  return b;
}
function bringHome(b: Battle, approach: number) {
  const o = b.sortie;
  const party = o.rescue!;
  const escort = b.squads
    .filter((s) => s.men.length > 10)
    .sort((a, b) => dist2(a.at, o.site) - dist2(b.at, o.site))[approach];
  const prev = party.people.map((p) => ({ x: p.x, z: p.z }));
  let sent = 0;
  let speed = 0,
    blocked = 0;
  // Test the actual navigator and rescue party in isolation from enemy attacks.
  for (let j = 0; j < 112 / STEP; j++) {
    if (!sent || (sent === 1 && o.waitingForReturn)) {
      expect(b.move(escort.id, order(o.target, escort.order, undefined, escort.men.length, b.map))).toBe(
        true,
      );
      sent++;
    }
    b.time += STEP;
    b['clock']++;
    b['updateSquad'](escort, STEP);
    o.update(STEP);
    for (let i = 0; i < party.people.length; i++) {
      const p = party.people[i];
      if (water(p.x, p.z, b.map) || obstruction(p.x, p.z, b.map, 0.01)) blocked++;
      speed = Math.max(speed, Math.sqrt(dist2(p, prev[i])) / STEP);
      prev[i].x = p.x;
      prev[i].z = p.z;
    }
    if (b.objective === 'held') break;
  }
  expect([b.c.night, b.objective, sent, blocked]).toEqual([b.c.night, 'held', 2, 0]);
  expect(speed).toBeLessThan(7.9);
  expect(party.together(o.target)).toBe(true);
}
describe('Optional rendezvous', () => {
  it('places fixed posts away from deployment and out of buildings on both marches', () => {
    for (const long of [true, false]) {
      const c = start(1, long).c;
      for (let day = 1; day <= campaignLength(c); day++) {
        const p = request(day, c);
        if (!fixedPost(p)) continue;
        const map = fieldIndex(c, day);
        expect(p.z, p.name).toBeLessThan(lineLimit(map, false, p.x, 6) - 8);
        expect(water(p.x, p.z, map) || !!obstruction(p.x, p.z, map, 2.9)).toBe(false);
      }
    }
  });
  it('walks every rescue route in both campaigns, including through the streets and past the mills', () => {
    for (const long of [true, false]) {
      const c = start(1, long).c;
      for (let day = 1; day <= campaignLength(c); day++) {
        if (request(day, c).kind !== 'escort') continue;
        for (let k = 0; k < 3; k++) bringHome(start(day, long), k);
      }
    }
  }, 60000);
  it('leaves an interrupted party on the road until relieved', () => {
    const day = continental.fields.findIndex((f) => f.name === 'Yelnya') + 1;
    const b = start(day, true),
      o = b.sortie,
      q = o.rescue!;
    const s = b.squads[0];
    s.at = { x: o.site.x, z: o.site.z };
    for (const m of s.men) {
      m.x = o.site.x;
      m.z = o.site.z;
    }
    for (let n = 0; n < 4 / STEP; n++) o.update(STEP);
    expect(o.escort).toBe(0);
    for (const m of s.men) {
      m.x -= 12;
      m.z += 14;
    }
    for (let n = 0; n < 2 / STEP; n++) {
      b.time += STEP;
      o.update(STEP);
    }
    expect(q.lead.distance).toBeGreaterThan(6);
    const where = q.people.map(({ x, z }) => ({ x, z }));
    s.routing = 4;
    o.update(STEP);
    expect(o.escort).toBe(-1);
    expect(dist2(o.target, q.lead)).toBeLessThan(0.01);
    expect(dist2(o.target, q.shelter)).toBeGreaterThan(4);
    expect(q.people.map(({ x, z }) => ({ x, z }))).toEqual(where);
  });
});
