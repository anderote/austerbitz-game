import { fieldProfile } from './exchange';
import { it, expect, describe } from 'vitest';
import { Battle } from './battle';
import { arms, newGrand, newMarch, validate, nextDay, experience, recruit, enlist } from './regiment';
import { campaignLength, canEnter, stageOf, phase, best } from './road';
import { dispatches, chapters, outbreak } from './career';
import {
  service,
  limitFor,
  treeLimit,
  companyTitle,
  firingDepth,
  bonus,
  accuracyRange,
  perkRank,
  spend,
  progress,
  intensity,
  attributes,
  branches,
  validTraining,
  longService,
  promotionSchedule,
} from './growth';
import { arena, fieldIndex, water } from './world';
import { country, obstruction } from './geography';
import { offLimits } from './deployment';
describe('Grand Campaign', () => {
  it('walks all 144 fields through the actual results screen transitions with the same soldiers', () => {
    const c = newGrand(991),
      first = c.roster[4],
      names = new Set(),
      maps = new Set(),
      shapes = new Set();
    expect(chapters.length).toBe(18);
    expect(campaignLength(c)).toBe(144);
    expect(outbreak).toBe(105);
    first.kills = 24;
    first.xp = 48;
    expect(spend(c.companies[first.company], service(c, first.company), 'grit')).toBe(true);
    for (let d = 1; d <= 144; d++) {
      const f = dispatches[d - 1],
        stage = stageOf(c)!;
      expect(c.night).toBe(d);
      expect(f.id).toBe(d - 1);
      expect(stage.name).toBe(f.name);
      names.add(f.name);
      expect(canEnter(c, d, 'regular', 'standard')).toBe(true);
      expect(canEnter(c, d + 1, 'regular', 'standard')).toBe(false);
      const b = new Battle(c),
        bounds = arena(b.map);
      expect(b.map).toBe(fieldIndex(c));
      expect(bounds.right - bounds.left).toBeGreaterThan(f.w);
      expect(bounds.rear - bounds.front).toBeGreaterThan(f.h);
      maps.add(b.map);
      shapes.add(JSON.stringify(country(b.map).features));
      expect(
        b.men.every((p) => !offLimits(b.map, false, p)),
        f.name,
      ).toBe(true);
      const o = b.objectiveSite;
      expect(water(o.x, o.z, b.map) || !!obstruction(o.x, o.z, b.map, 2.9), f.name).toBe(false);
      expect(phase(c) < 4).toBe(d < outbreak);
      if (d < outbreak) expect(b.plan.waveCounts).toEqual(b.plan.regiments);
      if (d === outbreak) expect(b.plan.waveCounts[1]).toBeGreaterThan(b.plan.regiments[1]);
      // Drive results only. Actual battles are exercised in the playthroughs.
      b['finish'](true);
      expect(c.status).toBe(d === 144 ? 'victory' : 'dawn');
      expect(best(c, d)).toBe(3);
      expect(validate(c), f.name).toBe(true);
      if (d < 144) expect(nextDay(c)).toBe(true);
    }
    expect(shapes.size).toBe(144);
    expect(maps.size).toBe(144);
    expect(names.size).toBeGreaterThan(140);
    expect(c.history).toHaveLength(144);
    expect(c.roster[4]).toBe(first);
    expect(first.served).toBe(144);
    expect(first.xp).toBe(48 + 144 * 4);
    const honours = { ...c.route!.scores };
    expect(nextDay(c)).toBe(true);
    const returnMarch = new Battle(c);
    expect(stageOf(c)?.name).toBe('Valmy');
    expect(returnMarch.plan.regiments.every((n) => n === 0)).toBe(true);
    expect(returnMarch.plan.total).toBeGreaterThan(6500);
    expect(returnMarch.plan.report).toContain('Valmy');
    returnMarch['finish'](true);
    expect(c.night).toBe(145);
    expect(c.status).toBe('dawn');
    expect(c.route!.scores).toEqual(honours);
    expect(nextDay(c)).toBe(true);
    expect(c.roster[4]).toBe(first);
    expect(c.history).toHaveLength(145);
    expect(c.companies[first.company].training?.points.grit).toBe(1);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
  }, 30000);
  it('honours all previously earned Grand Campaign ranks and keeps short scenario limits', () => {
    const c = newGrand(13),
      co = c.companies[0],
      legacy = newMarch(13);
    expect(progress(co, 23).stats).toBe(0);
    expect(progress(co, 24).stats).toBe(1);
    expect(progress(co, longService[2]).perks).toBe(0);
    expect(progress(co, longService[3]).perks).toBe(1);
    expect(progress(legacy.companies[0], 4).stats).toBe(1);
    expect(limitFor(legacy.companies[0])).toBe(20);
    expect(experience({ ...c.roster[0], xp: 27 })).toBe(0);
    expect(experience({ ...c.roster[0], xp: 1306 })).toBe(11);
    expect(experience({ ...legacy.roster[0], xp: 1306 })).toBe(4);
    const n = longService[350];
    c.roster.find((p) => p.company === 0)!.kills = n;
    for (const k of attributes) {
      for (let j = 0; j < 50; j++) expect(spend(co, n, k)).toBe(true);
    }
    expect(spend(co, n, 'power')).toBe(false);
    for (let r = 1; r <= 4; r++)
      for (const branch of branches) {
        expect(spend(co, n, branch.nodes[1])).toBe(false);
        for (const k of branch.nodes) {
          expect(spend(co, n, k)).toBe(true);
          expect(perkRank(co, k)).toBe(r);
        }
      }
    expect(progress(co, n)).toMatchObject({ level: 351, stats: 0, perks: 32 });
    expect(intensity(co, 'drill')).toBeCloseTo(1.36);
    expect(validTraining(co, n)).toBe(true);
    expect(validate(c)).toBe(true);
    co.training!.mastery!.watch = 1;
    expect(validate(c)).toBe(false);
  });
  it('lets old companies spend every promotion through 900 and 850 without changing early XP prices', () => {
    const c = newGrand(467);
    expect(longService[350]).toBe(76143);
    for (const [i, cap] of [
      [0, 900],
      [6, 850],
      [8, 850],
    ]) {
      const co = c.companies[i];
      const list = promotionSchedule(co);
      expect(list.length).toBe(cap);
      expect(list.slice(1).every((xp, n) => xp > list[n])).toBe(true);
      const n = list.at(-1)!;
      expect(progress(co, n - 1).level).toBe(cap - 1);
      expect(progress(co, n + 1)).toMatchObject({ level: cap, next: undefined, stats: cap - 1, fraction: 1 });
      expect(companyTitle(co, cap)).toBe('Immortals');
      c.roster.find((m) => m.company === i)!.kills = n;
      expect(limitFor(co)).toBe(150);
      expect(treeLimit(co)).toBe(15);
      let spent = 0;
      for (const k of attributes) {
        if (k === 'rank' && i !== 0) {
          expect(spend(co, n, k)).toBe(false);
          continue;
        }
        while (spend(co, n, k)) spent++;
      }
      expect(spent).toBe(cap - 1);
      // Max out one branch before spreading the remaining points between the others.
      for (const { nodes } of branches) for (let r = 1; r <= 15; r++) for (const k of nodes) spend(co, n, k);
      expect(progress(co, n)).toMatchObject({ stats: 0, perks: 0 });
      expect(perkRank(co, 'watch')).toBe(15);
      expect(intensity(co, 'watch')).toBeCloseTo(1.69);
      expect(spend(co, n, 'watch')).toBe(false);
      expect(validTraining(co, n)).toBe(true);
    }
    expect(firingDepth(c.companies[0])).toBe(1000);
    expect(accuracyRange(150)).toBe(26);
    expect(bonus(c.companies[0], 'power')).toBeGreaterThan(1);
    expect(bonus(c.companies[0], 'courage')).toBeLessThan(1);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    const b = new Battle(c);
    expect(b.squads.slice(0, 9).every((s) => s.cycle > 0 && s.reach > 0)).toBe(true);
    c.companies[0].training!.points.power = 151;
    expect(validate(c)).toBe(false);
  });
  it('validates promotions in the after-action report against each arm’s full career', () => {
    const c = newGrand(488);
    const battle = new Battle(c);
    for (const i of [0, 6, 8]) {
      const xp = promotionSchedule(c.companies[i]).at(-1)!;
      c.roster.find((m) => m.company === i)!.kills = xp;
      battle.squads[i].merit = battle.squads[i].kills = xp;
    }
    battle['finish'](true);
    const report = c.history[0].companies!;
    expect([report[0].levels, report[6].levels, report[8].levels]).toEqual([899, 849, 849]);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    report[6].levels = 850;
    expect(validate(c)).toBe(false);
  });
  it('spends up to ten ranks independently per company, stopping at prerequisites or the last point', () => {
    const c = newGrand(489);
    c.roster.find((m) => m.company === 0)!.kills = longService[50];
    c.roster.find((m) => m.company === 1)!.kills = longService[4];
    const b = new Battle(c);
    expect(b.trainCorps('Infantry', 'power', [0, 1, 2], true)).toEqual([0, 1]);
    expect(c.companies[0].training!.points.power).toBe(10);
    expect(c.companies[1].training!.points.power).toBe(4);
    expect(b.trainCompany(0, 'watch', true)).toBe(true);
    expect(perkRank(c.companies[0], 'watch')).toBe(10);
    expect(b.trainCompany(0, 'drill', true)).toBe(true);
    expect(perkRank(c.companies[0], 'drill')).toBe(6);
    expect(b.trainCompany(0, 'drill', true)).toBe(false);
    expect(validate(c)).toBe(true);
  });
  it('paces new field batteries over the full campaign while preserving trained veteran saves', () => {
    const c = newGrand(971),
      guns = c.companies[8];
    expect(guns.arm).toBe('twelve');
    expect(guns.career).toBe('battery');
    const schedule = promotionSchedule(guns);
    expect(schedule.slice(0, 11)).toEqual(longService.slice(0, 11));
    expect(schedule[11] - schedule[10]).toBe(3 * (longService[11] - longService[10]));
    expect(progress(guns, schedule[300] - 1).level).toBe(300);
    expect(progress(guns, schedule[300]).level).toBe(301);
    const crew = c.roster.find((m) => m.company === 8)!;
    crew.kills = longService[50];
    guns.career = true;
    for (let i = 0; i < 50; i++) expect(spend(guns, crew.kills, 'accuracy')).toBe(true);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    expect(progress(guns, crew.kills).level).toBe(51);
    c.companies[0].career = 'battery';
    expect(validate(c)).toBe(false);
  });
  it('extends the actual reach of infantry and batteries with Accuracy without changing cavalry pursuit', () => {
    const c = newGrand(1052);
    for (let i = 0; i < c.companies.length; i++)
      c.roster.find((p) => p.company === i)!.kills = promotionSchedule(c.companies[i])[50];
    const b = new Battle(c),
      before = b.squads.map((s) => s.reach);
    for (const i of [0, 1, 6, 8]) {
      const a = c.companies[i].arm;
      for (let j = 1; j <= 50; j++) {
        expect(b.trainCompany(i, 'accuracy')).toBe(true);
        const range = j <= 20 ? j * 0.005 : 0.1 + (j - 20) * 0.002;
        expect(b.squads[i].reach).toBeCloseTo(
          before[i] + (i === 6 ? 0 : range * (fieldProfile(c, a)?.[0] ?? arms[a].reach)),
          5,
        );
      }
    }
    expect(validate(c)).toBe(true);
  });
  it('marks newly raised regiments and replacements as eligible for long service', () => {
    const c = newGrand(382);
    c.stores = 1000;
    expect(recruit(c, 1, 2)).toBe(2);
    const i = enlist(c, 'line');
    expect(i).toBe(9);
    expect(c.companies.every((p) => p.career) && c.roster.every((p) => p.career)).toBe(true);
    expect(validate(c)).toBe(true);
  });
});
