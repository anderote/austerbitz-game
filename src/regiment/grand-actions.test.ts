import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { appoint } from './baggage';
import { specialists } from './attaches';
import { intelligence } from './intelligence';
import { practiceField } from './scenarios';
import { dist2 } from './world';

function opening(slug: string) {
  const b = new Battle(practiceField('#battle-' + slug)!);
  expect(b.begin()).toBe(true);
  return b;
}

describe('Grand battle manoeuvres', () => {
  it.each(['jena', 'eylau', 'borodino', 'jena-imperial', 'eylau-army', 'borodino-army'])(
    'draws only one screen of horse at %s including the flanks and forward posts',
    (slug) => {
      const c = practiceField('#battle-' + slug)!;
      const spy = specialists.findIndex((p) => p.role === 'Spy');
      c.baggage!.supplies = 200;
      for (const i of [0, 2, 4, 1, 3, 5]) expect(appoint(c, spy, i)).toBe(true);
      const b = new Battle(c);
      expect(b.begin()).toBe(true);
      const detail = intelligence(c, b.plan)!.waves[0].detail!;
      const troops = [...b.mobs, ...b['spawns']];
      expect(detail.horses).toBeGreaterThan(0);
      expect(troops.filter((m) => m.troop?.role === 'horse')).toHaveLength(detail.horses);
    },
  );
  it.each([0, 1])('directs a real wing once and leaves Vierzehnheiligen open at dawn (%i)', (i) => {
    const b = opening('jena'),
      o = b.orders!,
      plan = o.actionPlan!;
    const p = o.sites;
    expect(b.mobs.some((m) => m.troop?.unit.post && dist2(m.troop.unit.post, p.upper) < 1)).toBe(false);
    expect(plan.command!(i)).toBeUndefined();
    b.time = 11;
    o.update(0.25);
    const target = i ? p.gate : p.orchard;
    const count = b.allies.length;
    expect(plan.command!(i)).toEqual(target);
    const wing = b.wings.find((w) => dist2(w.station, target) < 1)!;
    expect(dist2(wing.at, target)).toBeGreaterThan(54 ** 2);
    expect(wing.men.some((m) => m.path.length)).toBe(true);
    expect(plan.command!(1 - i)).toBeUndefined();
    plan.taken!(o.marks[0]);
    expect(b.wings.filter((w) => !w.independent)).toHaveLength(2);
    expect(b.allies).toHaveLength(count);
    b.time = 95;
    expect(plan.unguarded!(p.upper)).toBe(false);
  });
  it.each([0, 1])(
    'brings the grenadiers through the squall and only commits cavalry still in the ranks (%i)',
    (i) => {
      const b = opening('eylau'),
        o = b.orders!,
        plan = o.actionPlan!;
      const arrivals = b['spawns'].filter((a) => a.troop?.unit.rival === 'Prussian');
      expect(arrivals.length).toBeGreaterThan(30);
      expect(Math.min(...arrivals.map((a) => a.time))).toBe(137);
      b.squads[6].routing = 9;
      const old = { ...b.squads[6].order };
      const foot = b['spawns'].find((a) => a.troop?.unit.post?.z === -129)!.troop!.unit;
      b.time = 52;
      o.update(0.25);
      expect(b.weather.precipitation).toBeGreaterThan(0.7);
      expect(foot.post).toEqual(o.sites.line);
      const target = i ? o.sites.upper : o.sites.drum;
      expect(plan.command!(i)).toEqual(target);
      expect(b.squads[6].order).toEqual(old);
      const horse = b.squads[7];
      expect(dist2(horse.order, target)).toBeLessThan(36 ** 2);
      expect(horse.marked).toBeDefined();
      expect(dist2(horse.at, target)).toBeGreaterThan(35 ** 2);
      const line = b.squads[0];
      line.at = { ...o.sites.line };
      line.morale = 41;
      const move = (n: number) => {
        for (const m of horse.men.slice(0, n)) Object.assign(m, target);
        plan.update();
      };
      move(4);
      expect(line.morale).toBe(41);
      move(5);
      expect(line.morale).toBe(53);
      move(6);
      expect(line.morale).toBe(53);
    },
  );
});

describe('The Raevsky battery', () => {
  it.each([0, 1])('requires twelve men to reach the chosen flank before the Russians turn (%i)', (side) => {
    const b = opening('borodino'),
      o = b.orders!,
      p = o.sites,
      a = o.actionPlan!;
    const ranks = b['spawns'];
    const guns = ranks.filter((m) => m.troop?.role === 'crew');
    expect(guns).toHaveLength(b.plan.guns[0]);
    for (const at of [p.upper, p.east])
      expect(guns.some((m) => dist2(m, at) < 7 ** 2 && m.time === 0)).toBe(true);
    const horse = ranks.find((m) => m.troop?.role === 'horse')!;
    const reserves = [-95, 146].map((x) => ranks.find((m) => m.troop?.unit.post?.x === x)!.troop!.unit);
    const before = { ...reserves[side].post! };
    expect(horse.time).toBe(18);
    expect(horse.troop!.unit.post).toEqual(p.west);
    a.update();
    const target = side ? p.gate : p.orchard;
    expect(a.command!(side)).toEqual(target);
    const wing = b.wings.find((w) => dist2(w.station, target) < 1)!;
    expect(dist2(wing.at, target)).toBeGreaterThan(60 ** 2);
    const arrive = (n: number) => {
      for (const m of wing.men.slice(0, n)) Object.assign(m, target);
      a.update();
    };
    arrive(11);
    expect(reserves[side].post).toEqual(before);
    arrive(12);
    expect(reserves[side].post).toEqual(target);
    expect(horse.troop!.unit.post).toEqual(side ? p.west : p.orchard);
    expect(horse.time).toBe(18);
    a.taken!(o.marks[0]);
    expect(guns[0].troop!.unit.avenue).toEqual(p.west);
    o.index = 1;
    a.update();
    expect(dist2(reserves[1 - side].post!, p.upper)).toBeLessThan(17 ** 2);
    expect(reserves[side].post).toEqual(target);
    expect(b.pending).toBe(b.plan.waveCounts[0]);
    b.wave = 2;
    a.update();
    expect(guns[0].troop!.unit.avenue).toBeUndefined();
  });
});
