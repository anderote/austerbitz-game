import { describe, it, expect } from 'vitest';
import {
  absentCaptain,
  appointment,
  available,
  build,
  commission,
  dismantle,
  expedition,
  experience,
  fit,
  learn,
  MAX_COMPANY,
  newCampaign,
  nextDay,
  nominee,
  recruit,
  standDown,
  strength,
  train,
  treat,
  validate,
  wounded,
} from './regiment';
import { expand, hospitals, raise, supply } from './quartermaster';
import { Battle, movement, protection, recovery, squadStats, steadiness } from './battle';
import { initialOrders } from './world';
import { safe } from './state';

describe('The muster book', () => {
  it('names 240 distinct individuals, preserves their records and starts at zero XP', () => {
    const c = newCampaign(1812);
    expect(c).toEqual(newCampaign(1812));
    expect(new Set(c.roster.map((m) => m.name)).size).toBe(240);
    expect(c.roster.every((m) => m.xp === 0 && m.served === 0)).toBe(true);
    for (const [i] of c.companies.entries()) {
      const group = available(c, i);
      expect(group.length).toBe(40);
      expect(group.filter((m) => m.role === 'officer')).toHaveLength(1);
      expect(group.filter((m) => m.role === 'bearer')).toHaveLength(1);
    }
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
  });
  it('never sells veterancy or changes the XP of men fitted with better kit', () => {
    const c = newCampaign(23);
    c.stores = 1000;
    c.glory = 10;
    expect(learn(c, 'drill')).toBe(true);
    expect(train(c, 0, 'grenadier')).toBe(true);
    expect(supply(c, 0, 'muskets')).toBe(true);
    expect(supply(c, 0, 'armour')).toBe(true);
    expect(c.companies[0].gear).toEqual({ armour: 1, muskets: 1, boots: 0, coats: 0, torches: 0, bayonets: 0 });
    expect(c.companies[1].gear.muskets).toBe(0);
    expect(recruit(c, 0, 50)).toBe(12);
    expect(recruit(c, 0, 5)).toBe(0);
    expect(strength(c, 0)).toBe(MAX_COMPANY);
    expect(c.roster.every((m) => m.xp === 0 && experience(m) === 0)).toBe(true);
    expect(commission(c, c.roster[0], 'sergeant')).toBe(false);
    expect(commission(c, c.roster[0], 'drummer')).toBe(true);
    expect(standDown(c, c.roster[0])).toBe(true);
    expect(c.roster[0].xp).toBe(0);
    expect(validate(c)).toBe(true);
  });
  it('enforces the two sergeant posts and earned ranks while preserving a wounded officer unless replaced', () => {
    const c = newCampaign(1812);
    const [first, second, third, captain] = c.roster;
    expect(appointment(c, first, 'sergeant')).toBe('10 XP needed');
    first.xp = second.xp = third.xp = 10;
    expect(commission(c, first, 'sergeant')).toBe(true);
    expect(commission(c, second, 'sergeant')).toBe(true);
    expect(commission(c, third, 'sergeant')).toBe(false);
    expect(commission(c, third, 'officer')).toBe(false);
    captain.returnDay = 3;
    expect(absentCaptain(c, 0)).toBe(captain);
    expect(appointment(c, first, 'officer')).toBe('12 XP needed');
    expect(treat(c, captain)).toBe(true);
    expect(absentCaptain(c, 0)).toBeUndefined();
    expect(new Battle(c).squads[0].officer).toBe(true);
    captain.returnDay = 3;
    first.xp = 12;
    expect(commission(c, first, 'officer')).toBe(true);
    expect(treat(c, captain)).toBe(true);
    expect(captain.role).toBe('sergeant');
    expect(available(c, 0).filter((m) => m.role === 'officer')).toEqual([first]);
    expect(available(c, 0).filter((m) => m.role === 'sergeant')).toHaveLength(2);
    expect(validate(c)).toBe(true);
  });
  it('suggests qualified candidates without spending stores or assigning a post prematurely', () => {
    const c = newCampaign(65);
    const [man] = c.roster;
    expect(nominee(c, 0, 'sergeant')).toBeUndefined();
    man.xp = 12;
    expect(nominee(c, 0, 'sergeant')).toBe(man);
    expect(man.role).toBe('private');
    expect(c.stores).toBe(82);
    expect(commission(c, man, 'sergeant')).toBe(true);
    expect(nominee(c, 0, 'officer')).toBe(man);
    expect(commission(c, man, 'officer')).toBe(false);
  });
  it('keeps a dead bearer on the memorial, and only an eligible successor restores the flag', () => {
    const c = newCampaign(42);
    const [man, , , , bearer] = c.roster;
    bearer.fallen = 1;
    expect(fit(c, bearer)).toBe(false);
    expect(treat(c, bearer)).toBe(false);
    expect(commission(c, man, 'bearer')).toBe(false);
    man.xp = 6;
    expect(commission(c, man, 'bearer')).toBe(true);
    expect(available(c, 0).find((m) => m.role === 'bearer')).toBe(man);
    expect(standDown(c, bearer)).toBe(false);
    expect(strength(c, 0)).toBe(39);
  });
});
describe('Regimental command', () => {
  it('uses living bearers, musicians in reach and unique flags, and silences a routing company', () => {
    const c = newCampaign(91);
    c.companies.forEach((co) => {
      co.order = { ...initialOrders[1] };
    });
    const b = new Battle(c),
      line = b.squads[0];
    const refresh = () => squadStats(c, line, b.plan.weather, b.squads);
    expect(line.drums).toBe(2);
    expect(line.fifes).toBe(2);
    expect(line.flags).toEqual(['eagle']);
    expect(line.sources[0].man.company).toBe(0);
    const speed = movement(c, line);
    const courage = steadiness(line);
    const timing = line.cycle;
    for (const s of b.squads) {
      for (const p of s.men) {
        if (p.man.role === 'drummer') p.hp = 0;
        if (p.man.role === 'fifer' || p.man.role === 'bearer') p.x = line.at.x + 17;
      }
    }
    refresh();
    expect(line.sources).toHaveLength(0);
    expect(steadiness(line)).toBeCloseTo(courage - 1.7);
    expect(movement(c, line) * 1.2).toBeCloseTo(speed);
    expect(line.cycle * 0.94).toBeCloseTo(timing);
    const flag = b.squads[1].men.find((p) => p.man.role === 'bearer')!;
    flag.x = line.at.x;
    flag.z = line.at.z + 16;
    refresh();
    expect(line.flags).toEqual(['eagle']);
    b.squads[1].routing = 2;
    refresh();
    expect(line.flags).toEqual([]);
  });
  it('unlocks banners through holding nights and applies each distinct advantage', () => {
    const c = newCampaign(27);
    c.companies.forEach((co) => {
      co.order = { ...initialOrders[1] };
    });
    expect(raise(c, 1, 'dawn')).toBe(false);
    expect(train(c, 1, 'guard')).toBe(false);
    const base = new Battle(c).squads[0];
    c.companies.forEach((co) => (co.ribbons = 3));
    expect(raise(c, 1, 'dawn')).toBe(true);
    expect(raise(c, 2, 'lion')).toBe(true);
    expect(raise(c, 3, 'veteran')).toBe(true);
    expect(raise(c, 4, 'lion')).toBe(true);
    const improved = new Battle(c).squads[0];
    expect(new Set(improved.flags).size).toBe(4);
    expect(improved.flags).toHaveLength(4);
    expect(improved.reach).toBe(base.reach + 2);
    expect(protection(c, improved)).toBeCloseTo(0.9);
    expect(improved.cycle).toBeCloseTo(base.cycle * 0.92);
  });
  it('applies each captain, sergeant and surgeon to his own company and sappers to new works', () => {
    const c = newCampaign(343);
    const a = new Battle(c).squads[0];
    const { roster } = c;
    const [man, doctor, , captain] = roster;
    man.xp = 10;
    expect(commission(c, man, 'sergeant')).toBe(true);
    expect(commission(c, doctor, 'medic')).toBe(true);
    const b = new Battle(c);
    expect(b.squads[0].support).toBe(1);
    expect(b.squads[1].support).toBe(0);
    expect(steadiness(b.squads[0])).toBeCloseTo(steadiness(a) + 0.25);
    expect(recovery(c, b.squads[0])).toBeCloseTo(recovery(c, a) + 0.1);
    const s = b.squads[0];
    const current = s.cycle;
    s.men.find((p) => p.man === captain)!.hp = 0;
    squadStats(c, s, b.plan.weather, b.squads);
    expect(s.officer).toBe(false);
    expect(s.cycle).toBeGreaterThan(current * 1.1);
    expect(build(c, { x: 0, z: 0 }, 'barricade')).toBe(true);
    expect(c.works.filter((w) => w.built > 0)[0].max).toBe(Math.round(315 * 1.18));
    c.roster.filter((m) => m.role === 'sapper').forEach((m) => (m.returnDay = 3));
    expect(build(c, { x: 10, z: 0 }, 'barricade')).toBe(true);
    expect(c.works.filter((w) => w.built > 0)[1].max).toBe(315);
  });
});
describe('Quartermaster and hospital', () => {
  it('limits purchases, correctly charges and applies equipment tiers', () => {
    const c = newCampaign(56);
    const before = new Battle(c).squads[1];
    const oldSpeed = movement(c, before);
    expect(supply(c, 1, 'armour')).toBe(true);
    expect(protection(c, before)).toBeCloseTo(0.84);
    expect(supply(c, 1, 'armour')).toBe(true);
    expect(supply(c, 1, 'armour')).toBe(false);
    expect(protection(c, before)).toBeCloseTo(0.68);
    expect(movement(c, before)).toBeCloseTo(0.91 * oldSpeed);
    expect(c.stores).toBe(35);
    expect(supply(c, 1, 'muskets')).toBe(true);
    expect(supply(c, 1, 'muskets')).toBe(false);
    expect(c.stores).toBe(15);
    expect(supply(c, 1, 'boots')).toBe(true);
    expect(movement(c, before)).toBeGreaterThan(oldSpeed);
  });
  it('prioritizes long stays and then experience, and never returns the dead to duty', () => {
    const c = newCampaign(501);
    expect(expand(c)).toBe(true);
    expect(c.stores).toBe(50);
    expect(expand(c)).toBe(false);
    const [serious, brief, green, veteran, other, fallen, natural] = c.roster;
    serious.returnDay = 4;
    brief.returnDay = green.returnDay = veteran.returnDay = other.returnDay = 3;
    veteran.xp = 50;
    brief.xp = 40;
    natural.returnDay = 2;
    fallen.fallen = 1;
    fallen.returnDay = 4;
    expect(wounded(c)).toHaveLength(6);
    c.status = 'dawn';
    expect(nextDay(c)).toBe(true);
    expect(wounded(c)).toEqual([green, other]);
    expect(fit(c, fallen)).toBe(false);
    expect(fit(c, natural)).toBe(true);
    expect(treat(c, green)).toBe(true);
    expect(treat(c, green)).toBe(false);
    expect(c.stores).toBe(48);
    expect(treat(c, fallen)).toBe(false);
    c.status = 'dawn';
    expect(nextDay(c)).toBe(true);
    expect(wounded(c)).toHaveLength(0);
    expect(available(c).length).toBe(239);
  });
  it('limits upgrades and combines surgeons, beds and the ambulance corps', () => {
    const c = newCampaign(284);
    c.stores = 500;
    c.glory = 6;
    const s = new Battle(c).squads[1];
    expect(recovery(c, s)).toBeCloseTo(0.52);
    for (const level of [1, 2, 3]) {
      expect(expand(c)).toBe(true);
      expect(hospitals[c.hospital].beds).toBe([0, 3, 7, 14][level]);
      expect(recovery(c, s)).toBeCloseTo(0.52 + 0.08 * level);
    }
    expect(expand(c)).toBe(false);
    expect(learn(c, 'hospital')).toBe(true);
    expect(learn(c, 'hospital')).toBe(true);
    expect(learn(c, 'hospital')).toBe(false);
    expect(recovery(c, s)).toBeCloseTo(0.86);
  });
  it('charges for valid works once and returns salvage on the march', () => {
    const c = newCampaign(16);
    const p = { x: 0, z: -5 };
    expect(build(c, { x: 0, z: 15.5 }, 'wire')).toBe(false);
    expect(build(c, { x: NaN, z: 1 }, 'wire')).toBe(false);
    expect(build(c, initialOrders[1], 'barricade')).toBe(true);
    expect(dismantle(c, initialOrders[1])).toBe(true);
    expect(c.stores).toBe(82);
    expect(build(c, p, 'barricade')).toBe(true);
    expect(build(c, p, 'wire')).toBe(false);
    expect(build(c, { x: -62, z: 0 }, 'barricade')).toBe(false);
    expect(dismantle(c, p)).toBe(true);
    expect(c.stores).toBe(82);
    expect(dismantle(c, p)).toBe(false);
    expect(build(c, p, 'wire')).toBe(true);
    c.status = 'dawn';
    nextDay(c);
    expect(c.works.filter((w) => w.built > 0)).toHaveLength(1);
    c.status = 'dawn';
    nextDay(c);
    expect(c.works.filter((w) => w.built > 0)).toHaveLength(0);
    expect(c.stores).toBe(79);
  });
  it('limits expeditions to one per day, respects capacity and gives no unearned XP', () => {
    const c = newCampaign(173);
    expect(expedition(c, 4)).toBe(false);
    expect(expedition(c, 1)).toBe(true);
    expect(c.roster.length).toBe(250);
    expect(c.roster.every((m) => !m.xp)).toBe(true);
    expect(expedition(c, 0)).toBe(false);
    c.status = 'dawn';
    nextDay(c);
    expect(expedition(c, 0)).toBe(true);
    expect(c.stores).toBe(117);
  });
  it('rejects invalid saves and escapes customized text', () => {
    const c = newCampaign(55);
    expect(validate(c)).toBe(true);
    expect(validate({ ...c, hospital: 4 })).toBe(false);
    expect(validate({ ...c, difficulty: 'toString' as typeof c.difficulty })).toBe(false);
    expect(validate({ ...c, roster: [...c.roster, c.roster[0]] })).toBe(false);
    expect(validate({ ...c, status: 'victory' })).toBe(false);
    expect(safe('<b>"la Garde" & Co.</b>')).toBe('&lt;b&gt;&quot;la Garde&quot; &amp; Co.&lt;/b&gt;');
    c.companies[0].order.z = Infinity;
    expect(validate(c)).toBe(false);
  });
});
