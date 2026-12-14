import { describe, expect, it } from 'vitest';
import { Battle, movement, STEP } from './battle';
import { progress, service, spend, validTraining } from './growth';
import { contracts, hireTypes, initialSize, capacity, mounted } from './units';
import { build, enlist, recruit, newCampaign, nextDay, validate } from './regiment';
import { buyBanner, raise, supply } from './quartermaster';
import { brook, crossings, dist2, water } from './world';
import { touches } from './engineering';

describe('A career in the field', () => {
  it('keeps attribute points, tree choices, free heroics and paid kit separate', () => {
    const c = newCampaign(42),
      co = c.companies[0];
    expect(spend(co, 3, 'march')).toBe(false);
    expect(spend(co, 4, 'march')).toBe(true);
    expect(spend(co, 4, 'grit')).toBe(false);
    expect(spend(co, 4, 'fury')).toBe(true);
    expect(spend(co, 4, 'iron')).toBe(false);
    expect(spend(co, 9, 'brace')).toBe(false);
    expect(spend(co, 10, 'steel')).toBe(false);
    expect(spend(co, 10, 'brace')).toBe(true);
    expect(spend(co, 31, 'steel')).toBe(true);
    expect(spend(co, 65, 'rally')).toBe(false);
    expect(spend(co, 65, 'shelter')).toBe(true);
    expect(spend(co, 115, 'rally')).toBe(true);
    expect(spend(co, 115, 'rally')).toBe(false);
    expect(progress(co, 115)).toMatchObject({ level: 9, stats: 7, perks: 0, next: 146 });
    expect(validTraining(co, 115)).toBe(true);
    expect(validate(c)).toBe(false);
    c.roster[0].kills = 115;
    expect(validate(c)).toBe(true);
    expect(c.stores).toBe(82);
    expect(c.roster[0].xp).toBe(0);
    co.training!.perks.shift();
    expect(validate(c)).toBe(false);
  });
  it('keeps a purchased banner through free switches, with no duplicate charge or XP', () => {
    const c = newCampaign(42),
      b = new Battle(c),
      s = b.squads[1];
    const speed = movement(c, s);
    expect(raise(c, 1, 'wing')).toBe(false);
    expect(b.equip(1, () => buyBanner(c, 1, 'wing'))).toBe(true);
    expect(movement(c, s)).toBeCloseTo(speed * 1.15);
    expect(raise(c, 1, 'eagle')).toBe(true);
    expect(buyBanner(c, 1, 'wing')).toBe(false);
    expect(raise(c, 1, 'wing')).toBe(true);
    expect(c.stores).toBe(58);
    expect(c.roster.every((m) => !m.xp)).toBe(true);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
  });
  it('updates kit and training in place without advancing, healing casualties or replacing the wave', () => {
    const c = newCampaign(160),
      co = c.companies[1];
    c.roster.find((m) => m.company === 1)!.kills = 19;
    c.stores = 600;
    const b = new Battle(c),
      s = b.squads[1],
      p = s.men[0],
      max = p.max;
    b.begin();
    b.step(3);
    const time = b.time,
      mob = b.mobs[0],
      reach = s.reach,
      cycle = s.cycle;
    p.hp = max * 0.4;
    expect(b.trainCompany(1, 'grit')).toBe(true);
    expect(p.hp / p.max).toBeCloseTo(0.4);
    expect(p.max).toBeGreaterThan(max);
    expect(b.trainCompany(1, 'renewal')).toBe(true);
    expect(b.focus(1)).toBe(true);
    expect(p.hp / p.max).toBeCloseTo(0.9);
    expect(b.trainCompany(1, 'tempo')).toBe(true);
    for (let i = 0; i < 5; i++) expect(b.equip(1, () => supply(c, 1, 'muskets'))).toBe(true);
    expect(s.cycle).toBeLessThan(cycle * 0.64);
    expect(s.reach).toBeCloseTo(reach + 4);
    expect(supply(c, 1, 'muskets')).toBe(false);
    for (let i = 0; i < 2; i++) expect(b.equip(1, () => supply(c, 1, 'bayonets'))).toBe(true);
    expect(supply(c, 1, 'bayonets')).toBe(false);
    expect(b.time).toBe(time);
    expect(b.mobs[0]).toBe(mob);
    expect(c.stores + b.spent).toBe(600);
    expect(b.spent).toBe(282);
    expect(co.gear).toMatchObject({ muskets: 5, bayonets: 2 });
    expect(validate(c)).toBe(true);
  });
  it('enlists nine different contracts, keeps only two cavalry choices and caps their sizes', () => {
    const c = newCampaign(167);
    c.stores = 5000;
    for (const x of [-45, -34, -23]) expect(build(c, { x, z: 10 }, 'barracks')).toBe(true);
    expect(hireTypes).toHaveLength(9);
    expect(hireTypes.filter(mounted).sort()).toEqual(['cuirassier', 'hussar']);
    for (const type of hireTypes) {
      const purse = c.stores;
      const i = enlist(c, type);
      expect(i).toBeGreaterThanOrEqual(6);
      expect(c.stores).toBe(purse - contracts[type]);
      expect(recruit(c, i, 50)).toBe(capacity(type) - initialSize(type));
      expect(recruit(c, i, 1)).toBe(0);
      expect(c.companies[i].arm).toBe(type);
      expect(validate(c)).toBe(true);
    }
    expect(enlist(c, 'light')).toBe(15);
    expect(enlist(c, 'line')).toBe(-1);
    expect(validate(c)).toBe(true);
    expect(c.roster.every((m) => !m.xp)).toBe(true);
  });
  it('raises companies only in camp, earns bounties and remembers orders after dawn', () => {
    const c = newCampaign(2),
      b = new Battle(c);
    const target = { x: -28, z: 1, angle: -0.4, files: 5 };
    const i = b.hire(0, 'hussar');
    expect(i).toBe(6);
    const money = c.stores;
    b.begin();
    expect(b.hire(0, 'hussar')).toBe(-1);
    expect(c.stores).toBe(money);
    const size = b.squads[i].men.length;
    expect(b.move(i, target)).toBe(true);
    expect(b.hire(i, 'reinforce')).toBe(i);
    expect(b.hired).toBe(b.squads[i].men.length - size);
    expect(b.hired).toBeGreaterThan(0);
    expect(b.squads[i].men.slice(size).every((m) => m.z > 12)).toBe(true);
    expect(b.setFire(i, 'volley')).toBe(true);
    expect(b.squads[i].fireMode).toBe('free');
    for (let j = 0; j < 480 && b.state === 'fight' && b.kills < 80; j++) b.step(STEP * 4);
    const best = b.squads.slice().sort((a, b) => b.kills - a.kills)[0];
    expect(best.merit).toBeGreaterThanOrEqual(10);
    expect(b.bounty).toBeGreaterThanOrEqual(16);
    expect(c.stores).toBe(money + b.bounty - b.spent);
    expect(c.roster.reduce((n, m) => n + m.xp, 0)).toBe(2 * b.kills);
    expect(b.trainCompany(best.id, 'watch')).toBe(true);
    expect(b.trainCompany(best.id, 'grit')).toBe(true);
    expect(b.trainCompany(best.id, 'fury')).toBe(true);
    while (b.state === 'fight' && b.time < 220) b.step(STEP * 4);
    expect(b.report?.won).toBe(true);
    expect(c.history[0].bounty).toBe(b.bounty);
    expect(service(c, best.id)).toBe(best.merit);
    expect(nextDay(c)).toBe(true);
    const saved = JSON.parse(JSON.stringify(c));
    expect(validate(saved)).toBe(true);
    expect(saved.companies[i].order).toMatchObject({ ...target, spread: 1.66 });
    const next = new Battle(saved);
    expect(next.squads[i].order).toEqual(saved.companies[i].order);
    expect(next.squads[best.id].merit).toBe(best.merit);
    expect(next.squads[i].men.every((p) => dist2(p, p.goal) === 0)).toBe(true);
    expect(saved.companies[best.id].training.hero).toBe('fury');
  });
  it('moves friendlies clear of a new wall, reroutes marchers and excludes active enemies', () => {
    const c = newCampaign(72),
      b = new Battle(c);
    b.plan.waveCounts[0] = 0;
    b.begin();
    b.countdown = 60;
    const s = b.squads[1];
    const wall = { kind: 'rampart' as const, x: -7, z: -6, angle: -0.13 };
    const here = { ...wall, x: s.at.x, z: s.at.z };
    const covered = s.men.filter((p) => touches(here, p));
    expect(covered.length).toBeGreaterThan(0);
    expect(b.build([here])).toBe('');
    expect(s.men.every((p) => !touches(here, p))).toBe(true);
    expect(b.maintain(here, 'remove')).toBe('');
    expect(b.move(1, { x: -7, z: -13, angle: 0, files: 10 })).toBe(true);
    expect(b.build([wall])).toBe('');
    expect(b.build([wall])).toBeTruthy();
    let clipped = 0;
    for (let i = 0; i < 240; i++) {
      b.step();
      for (const p of s.men) if (touches(wall, p) || water(p.x, p.z, b.map)) clipped++;
    }
    expect(clipped).toBe(0);
    expect(s.men.every((p) => dist2(p, p.goal) < 0.02)).toBe(true);
    expect(b.maintain(wall, 'remove')).toBe('');
    const a = new Battle(newCampaign(93));
    a.begin();
    a.step(3);
    const m = a.mobs.find((m) => m.z > -50)!;
    expect(a.build([{ kind: 'barricade', x: m.x, z: m.z }])).toContain('Drive');
  });
  it.each([1, 3, 5])(
    'turns three blocked crossings into breaches without a river shortcut on night %i',
    (night) => {
      const c = newCampaign(83);
      c.night = night;
      c.works = [];
      c.stores = 900;
      const b = new Battle(c);
      b.plan.waveCounts = [160];
      b.plan.total = 160;
      b.begin();
      for (const mid of crossings[b.map]) {
        expect(b.build([{ kind: 'barricade', x: mid, z: brook(mid, b.map) - 5.8 }])).toBe('');
      }
      let wet = 0,
        through = 0;
      const crossed = new Set<number>();
      while (b.state === 'fight' && b.time < 130) {
        b.step();
        for (const m of b.mobs) {
          if (water(m.x, m.z, b.map)) wet++;
          if (c.works.some((w) => w.life > 0 && touches(w, m))) through++;
          if (Math.abs(m.z - brook(m.x, b.map)) < 0.63) crossed.add(m.id);
        }
      }
      expect(wet).toBe(0);
      expect(through).toBe(0);
      expect(c.works.every((w) => w.life <= 0)).toBe(true);
      expect(crossed.size).toBe(160);
      expect(b.state).toBe('over');
    },
  );
});
