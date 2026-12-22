import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { campaignLength } from './road';
import { newExpedition, oldForts } from './regiment';
import { battlePlan, brook, crossings, fieldIndex, ground, pace } from './world';
import { deployLine } from './deployment';
import { atlasSurvey, sheetFor, surveyOf, surveyPoint } from './survey';
import { historicalOrders } from './orders-book';

describe('Paper field plans', () => {
  it('projects the first orders and the right number of troops on every campaign field without changing the save', () => {
    let rotated = 0,
      count = 0;
    for (const grand of [false, true]) {
      const c = newExpedition(17, 'regular', grand);
      const before = JSON.stringify(c);
      for (let day = 1; day <= campaignLength(c); day++) {
        const route = { ...c.route!, replay: { day, trial: 'standard' as const } };
        const plan = battlePlan({ ...c, route });
        const s = surveyOf(c, day, plan),
          page = sheetFor(s.map);
        if (page.turn) rotated++;
        expect(s.approaches.reduce((sum, a) => sum + a.total, 0)).toBe(plan.total);
        expect(s.wings.map((w) => w.x)).toEqual(plan.wings);
        expect(s.posts[0].detail).toBe(historicalOrders[s.number - 1].path[0].name);
        expect(s.tour.length).toBeGreaterThanOrEqual(s.posts.length);
        expect(s.tour[0]).toEqual(s.posts[0]);
        for (const mark of s.tour) {
          const pt = page.toPaper(mark),
            q = page.toGround(pt.x, pt.y)!;
          expect(q.x).toBeCloseTo(mark.x, 7);
          expect(q.z).toBeCloseTo(mark.z, 7);
          expect(surveyPoint(s, mark).h).toBeCloseTo(ground(mark.x, mark.z, s.map), 7);
        }
        expect(page.toGround(0, 0)).toBeUndefined();
        expect(s.companies.length).toBe(day === 1 ? c.companies.length : 0);
        count++;
      }
      expect(JSON.stringify(c)).toBe(before);
    }
    expect(count).toBe(156);
    expect(rotated).toBeGreaterThan(10);
  });
  it('lets the commander inspect the gate and hill without crowding the initial map with later orders', () => {
    const c = newExpedition(171, 'regular');
    const s = surveyOf(c, 1, battlePlan(c));
    expect(s.posts.filter(p => p.kind === 'orders').map(p => p.name)).toEqual(['Cemetery', 'River road']);
    expect(s.tour.slice(2, 4).map(p => p.name)).toEqual(['Mstislavl Gate', 'Cathedral Hill']);
    const last = atlasSurvey(149);
    const exit = last.tour.find(p => p.name === 'Zembin road')!;
    expect(exit.x).toBeLessThan(-20);
    expect(exit.z).toBeGreaterThan(12);
  });
  it('draws the same terrain in the companion atlas with no invented army strength', () => {
    const c = newExpedition(201, 'regular', true, 'europe');
    for (const n of [1, 7, 10, 37, 49, 84, 102, 105, 113, 138, 141, 149, 179, 180]) {
      const guide = atlasSurvey(n);
      const plan = battlePlan({ ...c, route: { ...c.route!, replay: { day: n, trial: 'standard' } } });
      const actual = surveyOf(c, n, plan);
      expect(guide.map).toBe(actual.map);
      expect(guide.page).toBe(n);
      expect(actual.number).toBe(guide.number);
      expect(guide.posts[0].detail).toBe(historicalOrders[guide.number - 1].path[0].name);
      expect(guide.land).toBe(actual.land);
      expect(guide.approaches.every((a) => a.total === 0)).toBe(true);
      expect(guide.current).toBe(false);
      expect(guide.companies).toHaveLength(0);
      expect(guide.posts).toEqual(actual.posts);
    }
  });
  it('agrees with live formations, sectors, attached armies and mission positions', () => {
    for (const [grand, day] of [
      [false, 1],
      [false, 4],
      [false, 8],
      [false, 10],
      [false, 12],
      [true, 10],
      [true, 37],
      [true, 49],
      [true, 84],
      [true, 113],
      [true, 143],
    ] as const) {
      const c = newExpedition(71, 'regular', grand);
      c.night = day;
      c.works = oldForts(fieldIndex(c));
      deployLine(c);
      const b = new Battle(c);
      for (let i = 0; i < (b.orders!.script.posts?.length ?? 1); i++) {
        c.route!.posting = i;
        expect(b.orders!.pick(i)).toBe(true);
        const s = surveyOf(c, day, b.plan);
        expect(s.entries).toEqual(b.orders!.approaches);
        expect(s.companies.reduce((sum, q) => sum + q.count, 0)).toBe(b.fit);
        expect(s.wings.map((w) => w.name)).toEqual(b.wings.map((w) => w.name));
        expect(s.posts.filter((p) => p.kind === 'orders').map(({ name, x, z }) => [name, x, z])).toEqual(
          b.orders!.marks.map(({ name, x, z }) => [name, x, z]),
        );
        expect(s.support).toBe(b.support);
        if (b.hasCamp) expect(s.posts.at(-1)).toMatchObject({ x: b.ward.x, z: b.ward.z });
        else expect(s.posts.some((p) => p.kind === 'ward')).toBe(false);
      }
    }
  });
  it('distinguishes bridge decks, water, ice, solid obstacles, and the permitted deployment area', () => {
    const c = newExpedition(11);
    const s = surveyOf(c, 1, battlePlan(c));
    const x = crossings[s.map][1];
    expect(surveyPoint(s, { x, z: brook(x, s.map) })).toMatchObject({ land: 'Bridge', blocked: false });
    expect(surveyPoint(s, { x: 10, z: brook(10, s.map) })).toMatchObject({ land: 'River', blocked: true });
    expect(surveyPoint(s, s.land.features.find((a) => a.kind === 'house')!).blocked).toBe(true);
    expect(surveyPoint(s, { x: 0, z: -45 }).sector).toBe('Beyond deployment');
    expect(surveyPoint(s, { x: 0, z: 5 }).sector).toBe('Deployment zone');
    c.night = 12;
    c.works = oldForts(fieldIndex(c));
    deployLine(c);
    const b = surveyOf(c, 12, battlePlan(c)),
      l = b.land.lakes![0];
    expect(surveyPoint(b, l)).toMatchObject({ land: 'Ice', movement: pace(l.x, l.z, b.map) });
  });
});
