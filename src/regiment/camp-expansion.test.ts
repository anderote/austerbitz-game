import { it, expect } from 'vitest';
import { newGrand, validate } from './regiment';
import { Battle, type Mob } from './battle';
import {
  type Detail,
  type Project,
  activeRank,
  issuePlan,
  packDetail,
  purchase,
  improvements,
  funded,
  restore,
} from './baggage';
import { pitch, strike } from './rear';
import { campPieces } from './camp-model';
import { mounted } from './units';

const service = (crew?: Detail) => {
  const c = newGrand(209);
  c.baggage!.supplies = 120;
  if (crew) {
    expect(purchase(c, crew)).toBe(true);
    expect(packDetail(c, crew)).toBe(true);
  }
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  expect(b.issue.detail).toBe(crew);
  return b;
};
it('adds teams and stores to the paid battle only, or boosts opening morale with musicians', () => {
  const base = service(),
    carts = service('teamsters'),
    band = service('musicians');
  expect(carts.duty!.loads).toBe(base.duty!.loads + 3);
  expect(carts.duty!.teams).toBe(base.duty!.teams + 1);
  expect(band.issue.morale).toBe(base.issue.morale + 7);
  expect(band.duty!.teams).toBe(base.duty!.teams);
  expect(carts.issue.morale).toBe(base.issue.morale);
});
it('increases strain for runners, eases it for remounts and improves rest with water', () => {
  const measure = (run: boolean, stables = false, water = false) => {
    const b = service(water ? 'water' : undefined);
    if (stables) b.c.baggage!.rank.remounts = 3;
    const s = b.squads.find((s) => mounted(s.kit.arm) && s.men.length)!;
    s.order = { ...s.order, run };
    s.marching = s.men.length;
    s.kit.update(b, s, b.duty!.air, 1);
    // Movement still recovers 0.12 fatigue each second, independent of exertion.
    const strain = s.kit.fatigue + 0.12;
    s.marching = 0;
    s.kit.fatigue = 50;
    b.time = 10;
    s.kit.update(b, s, b.duty!.air, 1);
    return { strain, rest: 50 - s.kit.fatigue };
  };
  const walk = measure(false),
    run = measure(true);
  expect(run.strain).toBeGreaterThan(2 * walk.strain);
  expect(measure(true, true).strain).toBeCloseTo(run.strain * (1 - 0.06 * (1 + 14 / 19)));
  expect(measure(false, false, true).rest).toBeCloseTo(walk.rest * 1.25);
});
it('keeps repairs behind a ten-second delay, persists condition and cannot revive destroyed sites', () => {
  const b = service('wrights'),
    ward = b.base.find((s) => s.id === 'ward')!,
    wagons = b.base.find((s) => s.id === 'wagons')!;
  ward.life = ward.max * 0.5;
  ward.last = b.time;
  wagons.life = 0;
  b['autoRepair'](1);
  expect(ward.life).toBe(ward.max * 0.5);
  b.time = 11;
  b['autoRepair'](1);
  expect(ward.life).toBeCloseTo(ward.max * 0.51);
  expect(b.c.baggage!.condition.ward).toBe(51);
  expect(wagons.life).toBe(0);
});
it('requires the base works, adds physical protection and loses the bell if the guardhouse falls', () => {
  const c = newGrand(207),
    t = c.baggage!;
  t.supplies = 120;
  const hp = (key: string) => pitch(c, 0).find((s) => s.id === key)!.max;
  expect(purchase(c, 'gabions')).toBe(false);
  expect(purchase(c, 'palisade')).toBe(false);
  expect(purchase(c, 'guard')).toBe(true);
  expect(funded(c, 'gabions')).toBe(false);
  const guard = hp('guard'),
    ward = hp('ward');
  for (const k of ['palisade', 'bell', 'walls', 'gabions', 'shelter'] as const)
    expect(purchase(c, k)).toBe(true);
  expect(hp('guard')).toBe(guard + 90);
  expect(hp('ward')).toBe(ward + 60);
  const b = new Battle(c);
  b.begin();
  expect(b.soundRally()).toBe(true);
  expect(b.rally).toBe(30);
  const left = b.base.find((s) => s.id === 'west')!;
  strike(b, { x: left.x, z: left.z } as Mob, 100);
  expect(left.life).toBeCloseTo(left.max - 92);
  t.condition.guard = 0;
  expect(activeRank(c, 'bell')).toBe(0);
  b.rally = 0;
  b.soundRally();
  expect(b.rally).toBe(32);
});
it('upgrades every workshop, preserves old saves, rejects corrupt ranks and rebuilds in camp', () => {
  const c = newGrand(403),
    t = c.baggage!;
  const keys: Project[] = [
    'water',
    'teamsters',
    'musicians',
    'wrights',
    'gabions',
    'bell',
    'shelter',
    'palisade',
    'remounts',
    'mess',
    'wheels',
    'dispensary',
    'laundry',
  ];
  const old = JSON.parse(JSON.stringify(c));
  for (const k of keys) delete old.baggage.rank[k];
  expect(validate(old)).toBe(true);
  new Battle(old);
  for (const k of keys) expect(old.baggage.rank[k]).toBe(0);
  const before = issuePlan(c).morale;
  for (const k of ['mess', 'laundry', 'wheels', 'dispensary', 'remounts'] as const) {
    for (const _fee of improvements[k].cost) {
      t.supplies = 320;
      expect(purchase(c, k)).toBe(true);
    }
    expect(purchase(c, k)).toBe(false);
  }
  expect(issuePlan(c).morale).toBe(before + 22);
  t.supplies = 120;
  t.condition.billets = 0;
  expect(issuePlan(c).morale).toBe(before);
  expect(restore(c, 'billets')).toBe(true);
  expect(issuePlan(c).morale).toBe(before + 22);
  for (const k of keys) t.rank[k] = 4;
  t.rank.guard = t.rank.walls = 1;
  const art = campPieces(new Battle(c));
  expect(art.index!.count).toBeGreaterThan(100);
  art.dispose();
  expect(validate(structuredClone(c))).toBe(true);
  t.rank.teamsters = 51;
  expect(validate(structuredClone(c))).toBe(false);
});
