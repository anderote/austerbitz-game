import { describe, it, expect, vi } from 'vitest';
import { Battle, companyFigures, type Man } from './battle';
import { build, placement, validate, newMarch, newGrand, workCap, troopCap } from './regiment';
import {
  activeRank,
  improvements,
  projects,
  projectCost,
  projectPower,
  levelForPower,
  carePlan,
  award,
  conductResearch,
  carrying,
  tentCount,
  equipTrain,
  purchase,
} from './baggage';
import { dist2 } from './world';
import { medicalTent } from './camp';

function clinic() {
  const c = newMarch(11);
  const centre = medicalTent(new Battle(c).map);
  const site = { x: centre.x + 6, z: centre.z - 26, angle: 0.4 };
  expect(placement(c, site, 'aid')).toMatch(/Field nursing/);
  expect(build(c, site, 'aid')).toBe(false);
  expect(conductResearch(c, 'nursing')).toBe(true);
  expect(build(c, site, 'aid')).toBe(true);
  const b = new Battle(c);
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  expect(b.begin()).toBe(true);
  b.countdown = 400;
  const hospital = b.hospital!;
  const post = hospital.facilities(b).find((s) => s.work)!;
  function wound(p: Man) {
    p.x = site.x;
    p.z = site.z + 4;
    vi.spyOn(b, 'rng').mockReturnValueOnce(0.01);
    b['hurtMan'](p, 1e4);
  }
  return { b, hospital, post, wound };
}
describe('Distributed treatment', () => {
  it('reserves independent beds and returns a patient from the field aid post to their own company', () => {
    const { b, hospital: h, post, wound } = clinic();
    expect(post.capacity).toBe(4);
    expect(post.seconds).toBe(30);
    expect(h.capacity(b)).toBe(h.plan.beds + 4);
    const p = b.squads[0].men[5];
    wound(p);
    b.step(0.25);
    expect(h.teams[0].clinic).toBe(post);
    b.step(6);
    expect(h.beds[0]?.clinic).toBe(post);
    b.step(20);
    expect(h.returned).toBe(0);
    for (let j = 0; j < 90 && !h.returned; j++) b.step(0.2);
    expect(h.returned).toBe(1);
    expect(b.squads[0].men.filter((q) => q === p)).toHaveLength(1);
    expect(dist2(p, post)).toBeLessThan(20);
    expect(b.hurt).toHaveLength(0);
  });
  it('spills over to rear tents and rescues patients from a lost aid post without duplication', () => {
    const { b, hospital: h, post, wound } = clinic();
    const men = b.squads[0].men.slice(1, 6);
    men.forEach(wound);
    b.step(5);
    expect(h.facilities(b).find((s) => s.work)?.used).toBe(4);
    expect(h.teams.some((t) => !t.clinic?.work)).toBe(true);
    post.work!.life = 0;
    b.step(1);
    expect(h.capacity(b)).toBe(h.plan.beds);
    expect(h.beds.some((p) => p.clinic === post)).toBe(false);
    b.step(55);
    expect(h.returned).toBe(men.length);
    expect(h.received).toBe(men.length);
    expect(b.hurt).toHaveLength(0);
  });
  it('splits rear beds between real entrances and diverts an incoming stretcher if the post falls', () => {
    const { b, hospital: h, post, wound } = clinic();
    wound(b.squads[0].men[0]);
    b.step(0.3);
    post.work!.life = 0;
    b.step(0.25);
    expect(h.teams[0].clinic?.work).toBeUndefined();
    b.step(50);
    expect(h.returned).toBe(1);
    const c = newMarch(15);
    c.hospital = c.baggage!.rank.ward = 12;
    const bat = new Battle(c),
      medical = bat.hospital!;
    const sites = medical.facilities(bat);
    expect(sites).toHaveLength(tentCount(c));
    expect(new Set(sites.map((s) => s.x)).size).toBe(4);
    expect(medical.capacity(bat)).toBe(medical.plan.beds);
    bat.plan.regiments[0] = bat.plan.waveCounts[0] = 0;
    bat.begin();
    bat.countdown = 400;
    for (const p of bat.squads[0].men.slice(0, 8)) {
      p.x = sites[1].x;
      p.z = sites[1].z - 24;
      vi.spyOn(bat, 'rng').mockReturnValueOnce(0.01);
      bat['hurtMan'](p, 1e4);
    }
    bat.step(1.7);
    expect(new Set(medical.teams.map((t) => t.clinic)).size).toBeGreaterThan(1);
  });
});
describe('Fifty-level camp', () => {
  it('scales all projects and keeps field counts, balances and saves valid at the cap', () => {
    const c = newGrand(50),
      t = c.baggage!;
    for (const k of projects) {
      expect(improvements[k].cost).toHaveLength(50);
      for (let level = 1; level <= 50; level++) {
        expect(projectPower(k, level)).toBeGreaterThan(projectPower(k, level - 1));
        t.rank[k] = level;
        if (k === 'ward') c.hospital = level;
        for (const n of [
          carePlan(c).beds,
          carePlan(c).bearers,
          carePlan(c).discharge,
          carrying(c),
          troopCap(c),
          workCap(c),
        ])
          expect(Number.isInteger(n)).toBe(true);
      }
      expect(projectCost(c, k)).toBeUndefined();
    }
    t.supplies = carrying(c);
    expect(carePlan(c).seconds).toBeGreaterThan(0);
    expect(tentCount(c)).toBe(7);
    expect(carrying(c)).toBe(1290);
    expect(troopCap(c)).toBeGreaterThan(6000);
    expect(workCap(c)).toBe(96);
    expect(validate(structuredClone(c))).toBe(true);
    const b = new Battle(c);
    expect(b.squads.every((s) => s.cycle > 0)).toBe(true);
    expect(b.base.every((site) => Number.isInteger(site.life))).toBe(true);
    expect(b.hospital!.facilities(b).every((s) => Number.isFinite(s.x))).toBe(true);
  });
  it('preserves fractional credit from level 20 saves exactly once', () => {
    const c = newGrand(50),
      t = c.baggage!;
    t.scale = 20;
    t.rank.wagons = 20;
    t.fractions = { market: 13 };
    equipTrain(c);
    equipTrain(c);
    expect(t.scale).toBe(50);
    expect(t.rank.wagons).toBe(20);
    expect(t.fractions.market).toBe(390);
    expect(validate(structuredClone(c))).toBe(true);
  });
  it('banks fractional awards only on collection and upgrades legacy levels once', () => {
    const c = newGrand(48),
      t = c.baggage!;
    delete t.scale;
    t.rank.billets = 8;
    t.rank.ward = c.hospital = 3;
    equipTrain(c);
    expect(t.rank.billets).toBe(levelForPower('billets', 8));
    expect(activeRank(c, 'ward')).toBeGreaterThanOrEqual(3);
    const copy = structuredClone(c);
    equipTrain(c);
    expect(c).toEqual(copy);
    t.supplies = 120;
    expect(purchase(c, 'market')).toBe(true);
    expect(purchase(c, 'market')).toBe(true);
    let total = 0;
    for (let i = 0; i < 19; i++) {
      const preview = award(c, 'market', 3);
      expect(award(c, 'market', 3, true)).toBe(preview);
      total += preview;
      expect(validate(structuredClone(c))).toBe(true);
    }
    expect(total).toBe(3 * (19 + 7));
  });
  it('shows the same damage as a mid-roll hit and does not advance RNG', () => {
    const c = newGrand(50),
      b = new Battle(c),
      s = b.squads[1];
    const random = vi.spyOn(b, 'rng').mockReturnValue(0.5);
    const before = companyFigures(b, s);
    expect(random).not.toHaveBeenCalled();
    expect(before.damage).toBeGreaterThan(0);
    const men = s.men.filter((p) => p.ranged);
    for (const p of men) b['fire'](s, p, { x: p.x, z: p.z - 15 }, false);
    const damage = b.projectiles.reduce((sum, q) => sum + q.power, 0) / men.length;
    expect(damage).toBeCloseTo(before.damage);
    c.companies[s.id].gear.muskets = 2;
    expect(companyFigures(b, s).damage).toBeGreaterThan(before.damage);
  });
});
