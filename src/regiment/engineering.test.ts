import { describe, it, expect } from 'vitest';
import { Battle, Mob, STEP } from './battle';
import {
  commission,
  nextDay,
  salvage,
  buildRun,
  build,
  closestBuilding,
  dismantle,
  newCampaign,
  plan,
  repair,
  repairPrice,
  validate,
} from './regiment';
import { garrison, parapet, endpoint, design, overlaps, pointAt, touches } from './engineering';
import {
  bounds,
  brook,
  crossings,
  fordDepth,
  ground,
  initialOrders,
  order,
  pace,
  signalHills,
  slot,
} from './world';

describe('Field engineering', () => {
  it('fits all 32 slots in an occupied redoubt, guards three sides and leaves the gate open', () => {
    const c = newCampaign(9),
      fort = c.works[0],
      formation = garrison(fort);
    expect(fort.kind).toBe('redoubt');
    expect(parapet(fort, pointAt(fort, 0, 3.9))).toBe(false);
    for (const [x, z] of [
      [-5.7, 0],
      [5.7, 0],
      [2, -3.8],
      [-4, 3.8],
    ])
      expect(parapet(fort, pointAt(fort, x, z))).toBe(true);
    for (let i = 0; i < 32; i++) {
      const p = slot(formation, i, 32);
      expect(touches(fort, p)).toBe(true);
      expect(parapet(fort, p)).toBe(false);
    }
    const b = new Battle(c);
    expect(b.move(1, formation)).toBe(true);
    expect(b.squads[1].sheltered).toBe(true);
    expect(b.squads[1].highGround).toBe('Orchard Rise');
  });
  it('carries repairs through the stay, with no windfall from leaving an inherited fort', () => {
    const c = newCampaign(10),
      fort = c.works[0];
    expect(salvage(c, fort)).toBe(0);
    expect(repair(c, fort)).toBe(true);
    const cost = c.stores;
    c.status = 'dawn';
    nextDay(c);
    expect(c.works[0].life).toBe(fort.max);
    c.status = 'dawn';
    nextDay(c);
    expect(c.works[0].x).toBe(signalHills[1][0].x);
    expect(c.stores).toBe(cost);
  });
  it('places a rotated run as one purchase, joins the ends and salvages a single section', () => {
    const c = newCampaign(15);
    const start = { x: -24, z: -15 },
      end = { x: -6, z: -6 };
    const pieces = design(c.works, 'barricade', start, end);
    expect(pieces).toHaveLength(3);
    expect(pieces[0].angle).toBeCloseTo(Math.atan2(9, 18));
    expect(overlaps(pieces[0], pieces[1])).toBe(false);
    expect(plan(c, pieces)).toEqual({ cost: 24, reason: '' });
    expect(buildRun(c, pieces)).toBe(true);
    expect(c.stores).toBe(58);
    expect(validate(c)).toBe(true);
    const tip = endpoint(pieces[2]);
    expect(tip.x).toBeCloseTo(end.x);
    expect(tip.z).toBeCloseTo(end.z);
    const extension = design(c.works, 'wire', { x: tip.x + 0.2, z: tip.z - 0.22 }, pointAt(pieces[2], 10.4));
    const butt = endpoint(extension[0], -1);
    expect(butt.x).toBeCloseTo(tip.x);
    expect(butt.z).toBeCloseTo(tip.z);
    expect(buildRun(c, extension)).toBe(true);
    const point = pointAt(pieces[1], -3);
    expect(closestBuilding(c, point)).toBe(c.works.filter((w) => w.built)[1]);
    expect(dismantle(c, point)).toBe(true);
    expect(c.works.filter((w) => w.built)).toHaveLength(3);
    expect(c.stores).toBe(61);
  });
  it('turns a connected corner, refuses a reversal or crossing, and keeps exact lengths on reload', () => {
    const c = newCampaign(15);
    const a = { x: -20, z: -8 },
      b = { x: -9, z: -8 },
      d = { x: -9, z: 1 };
    expect(design(c.works, 'wire', a, a)).toHaveLength(0);
    const first = design(c.works, 'barricade', a, b);
    expect(buildRun(c, first)).toBe(true);
    expect(buildRun(c, design(c.works, 'rampart', b, a))).toBe(false);
    const next = design(c.works, 'wire', { ...b, x: b.x + 0.3 }, d);
    expect(endpoint(next[0], -1).x).toBeCloseTo(b.x);
    expect(buildRun(c, next)).toBe(true);
    expect(buildRun(c, design(c.works, 'wire', { x: -13, z: -4 }, { x: -5, z: -4 }))).toBe(false);
    const copy = JSON.parse(JSON.stringify(c));
    expect(validate(copy)).toBe(true);
    expect(endpoint(copy.works.at(-1)).z).toBeCloseTo(d.z);
    copy.works.at(-1).span = -2;
    expect(validate(copy)).toBe(false);
  });
  it('can load a save with fully upgraded redoubts and ten serving sappers', () => {
    const c = newCampaign(481);
    c.tech.works = 2;
    c.stores = 180;
    for (let i = 0; i < c.companies.length; i++) {
      const men = c.roster.filter((m) => m.company === i);
      while (
        c.roster.filter((m) => m.role === 'sapper').length < 10 &&
        men.filter((m) => m.role === 'sapper').length < 2
      ) {
        expect(commission(c, men.find((m) => m.role === 'private')!, 'sapper')).toBe(true);
      }
    }
    expect(build(c, { x: 0, z: -8 }, 'redoubt')).toBe(true);
    expect(c.works.at(-1)!.max).toBe(2024);
    const saved = JSON.parse(JSON.stringify(c));
    expect(validate(saved)).toBe(true);
    saved.works.at(-1).max = 1e7;
    expect(validate(saved)).toBe(false);
  });
  it('checks corners, walls, the river and cost while allowing occupied ground', () => {
    const c = newCampaign(5);
    const original = structuredClone(c);
    expect(build(c, { x: 0, z: -8, angle: Infinity }, 'rampart')).toBe(false);
    expect(build(structuredClone(c), initialOrders[0], 'aid')).toBe(true);
    expect(build(c, { x: 62, z: -8 }, 'barricade')).toBe(false);
    expect(build(c, { x: 11, z: brook(11, 0) }, 'aid')).toBe(false);
    const invalid = design(c.works, 'rampart', { x: -9, z: -7 }, { x: 13, z: -7 });
    expect(buildRun(c, invalid)).toBe(false);
    expect(c).toEqual(original);
    expect(build(c, { x: 62, z: -8, angle: Math.PI / 2 }, 'rampart')).toBe(true);
    expect(build(c, { x: 61, z: -8 }, 'wire')).toBe(false);
    expect(build(c, { x: -1, z: brook(-1, 0), angle: 0 }, 'beacon')).toBe(true);
    expect(validate(c)).toBe(true);
    c.works[0].angle = NaN;
    expect(validate(c)).toBe(false);
  });
  it('applies attacks to the same rotated footprint that gets drawn, and never heals a destroyed work', () => {
    const c = newCampaign(11);
    expect(build(c, { x: 0, z: -8, angle: Math.PI / 2 }, 'barricade')).toBe(true);
    const wall = c.works.at(-1)!,
      b = new Battle(c);
    for (const s of b.squads) b.setFire(s.id, 'hold');
    b.begin();
    b.step(4);
    const m: Mob = b.mobs[0];
    Object.assign(m, { x: 0.81, z: -10.7 });
    expect(touches(wall, m, 0.29)).toBe(true);
    const before = wall.life;
    b.step(STEP);
    expect(wall.life).toBeLessThan(before);
    expect(m.contact).toBe(true);
    expect(m.x).toBeCloseTo(0.81);
    wall.life = 0.01;
    b.step(STEP);
    expect(wall.life).toBe(0);
    expect(b.effects.some((e) => e.kind === 'break')).toBe(true);
    expect(repair(c, wall)).toBe(false);
  });
  it('charges in proportion to damage and keeps original durability when repaired', () => {
    const c = newCampaign(2);
    const site = { x: 9, z: -8, angle: 0.42 };
    expect(build(c, site, 'rampart')).toBe(true);
    const wall = c.works.at(-1)!;
    expect(repair(c, site)).toBe(false);
    wall.life = wall.max * 0.5;
    const stores = c.stores,
      cost = repairPrice(wall);
    expect(cost).toBe(9);
    expect(repair(c, site)).toBe(true);
    expect(c.stores).toBe(stores - cost);
    expect(wall.life).toBe(wall.max);
    c.stores = 0;
    wall.life = wall.max * 0.4;
    expect(repair(c, site)).toBe(false);
    expect(wall.life).toBe(wall.max * 0.4);
  });
  it('regenerates only injured survivors near an aid post after a quiet interval', () => {
    const c = newCampaign(8);
    expect(build(c, { x: -6, z: -1.5 }, 'aid')).toBe(true);
    const b = new Battle(c),
      near = b.squads[1].men[4],
      far = b.squads[3].men[0];
    near.hp = far.hp = 1;
    b.begin();
    b.step(2.9);
    expect(near.hp).toBe(1);
    b.step(2.1);
    expect(near.hp).toBeGreaterThan(1.25);
    expect(near.hp).toBeLessThanOrEqual(near.max);
    expect(far.hp).toBe(1);
    const previous = near.hp;
    c.works.at(-1)!.life = 0;
    b.step(0.7);
    expect(near.hp).toBe(previous);
  });
});

describe('Valley terrain', () => {
  it('keeps formations inside the expanded playable area, even with a reversed frontage', () => {
    expect((bounds.right - bounds.left) * (bounds.rear - bounds.front)).toBeGreaterThan(58 * 28 * 2.4);
    const placement = order({ x: 150, z: -150 }, initialOrders[0], { x: 105, z: -151 }, 32);
    expect(placement.x).toBeGreaterThan(30);
    expect(placement.z).toBeLessThan(-20);
    expect(Math.cos(placement.angle)).toBeLessThan(-0.99);
    for (let i = 0; i < 32; i++) {
      const pt = slot(placement, i, 32);
      expect(pt.x).toBeLessThan(bounds.right);
      expect(pt.z).toBeGreaterThan(bounds.front);
    }
  });
  it('distinguishes clear crossings, slow water, quick roads and command heights on all three maps', () => {
    for (let map = 0; map < 3; map++) {
      for (const x of crossings[map]) {
        expect(fordDepth(x, brook(x, map), map)).toBe(0);
        expect(pace(x, brook(x, map), map)).toBeGreaterThanOrEqual(1);
      }
      expect(fordDepth(11, brook(11, map), map)).toBe(1);
      expect(pace(11, brook(11, map), map)).toBeLessThan(0.6);
      const c = newCampaign(10);
      c.night = [1, 3, 5][map];
      const b = new Battle(c),
        s = b.squads[0],
        before = s.reach;
      const hill = signalHills[map][0];
      expect(ground(hill.x, hill.z, map)).toBeGreaterThan(1.6);
      b.move(0, { ...s.order, ...hill });
      expect(s.highGround).toBe(hill.name);
      expect(s.reach).toBeGreaterThanOrEqual(before + 3);
      expect(pace(0, 0, 0)).toBeGreaterThan(1);
    }
  });
});
