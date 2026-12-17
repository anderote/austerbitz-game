import { march } from './maneuver';
import { platforms, boards } from './gallery';
import { deployLine } from './deployment';
import { fieldIndex, dist2 } from './world';
import { describe, expect, it } from 'vitest';
import { Battle, protection, STEP } from './battle';
import {
  isPost,
  doctrines,
  paths,
  wings,
  postTitle,
  topTier,
  upgradeCost,
  positions,
  positionKinds,
  stationBonus,
  type Position,
} from './defences';
import { build, newMarch, validate, recruit, oldForts, plan } from './regiment';
import { supply } from './quartermaster';
import { touches, parapet } from './engineering';

function stage(kind: Position = 'riflePit') {
  const c = newMarch(11);
  c.stores = 1000;
  expect(build(c, { x: kind === 'redoubt' ? -31 : -44, z: -9 }, kind)).toBe(true);
  const w = c.works.at(-1)!;
  if (!isPost(w)) throw Error('No post built');
  return { c, w, b: new Battle(c) };
}
describe('Regimental positions', () => {
  it('keeps all 144 soldiers in formation in every campaign redoubt', () => {
    const c = newMarch(1);
    c.stores = 500;
    expect(recruit(c, 1, 24)).toBe(24);
    for (let day = 1; day <= 12; day++) {
      c.night = day;
      c.works = oldForts(fieldIndex(c));
      for (const w of c.works) {
        if (!isPost(w)) throw Error('Redoubt missing');
        expect(
          plan({ ...c, works: c.works.filter((x) => x !== w) }, [w], [], true).reason,
          'Map ' + day,
        ).toBe('');
        expect(deployLine(c)).toBe(true);
        const b = new Battle(c),
          s = b.squads[1];
        expect(b.occupy(1, w)).toBe('');
        expect(s.men).toHaveLength(144);
        expect(s.men.every((m) => touches(w, m, -0.75) && !parapet(w, m) && dist2(m, m.goal) < 0.0001)).toBe(
          true,
        );
      }
    }
  });
  it('raises real defenders facing four directions, and drops their height on leaving', () => {
    const { b, c, w } = stage('redoubt'),
      s = b.squads[1],
      previous = s.order;
    expect(b.occupy(1, w)).toBe('');
    for (let n = 1; n <= 8; n++) {
      if (n > 1) expect(b.improvePost(w, n === 4 ? 'blue' : undefined)).toBe(true);
      expect(s.men.filter((p) => p.lift).length).toBe(platforms(w));
      expect(s.men.filter((p) => p.lift).every((p) => p.ranged)).toBe(true);
    }
    expect(new Set(s.men.map((p) => p.face)).size).toBe(4);
    expect(s.men.filter((p) => p.lift)).toHaveLength(100);
    const saved = new Battle(structuredClone(c));
    expect(saved.squads[1].men.map((p) => [p.x, p.z, p.lift])).toEqual(s.men.map((p) => [p.x, p.z, p.lift]));
    b.move(1, previous);
    expect(s.men.every((p) => !p.lift)).toBe(true);
  });
  it('uses the rear opening with 144 soldiers while fighting', () => {
    const c = newMarch(5);
    expect(recruit(c, 1, 24)).toBe(24);
    const w = c.works[0];
    if (!isPost(w)) throw Error('Redoubt missing');
    const b = new Battle(c),
      s = b.squads[1];
    b.plan.waveCounts[0] = 0;
    b.begin();
    b.countdown = 200;
    expect(b.occupy(s.id, w)).toBe('');
    const entered = new Set<number>();
    let clipped = false;
    for (let j = 0; j < 25 / STEP; j++) {
      b.step(STEP);
      for (const p of s.men) {
        if (touches(w, p)) entered.add(p.man.id);
        if (parapet(w, p)) clipped = true;
      }
      if (s.men.every((p) => dist2(p, p.goal) < 0.015)) break;
    }
    expect(clipped).toBe(false);
    expect(entered.size).toBe(144);
    expect(s.men.every((p) => touches(w, p, -0.75))).toBe(true);
    expect(s.sheltered).toBe(true);
  });

  for (const k of positionKinds)
    it('admits a single compatible company into the ' + k, () => {
      const { c, w, b } = stage(k),
        role = positions[k].arm;
      const i = k === 'redoubt' || role === 'Infantry' ? 0 : role === 'Artillery' ? 8 : 6;
      if (k !== 'redoubt') expect(b.occupy(i === 0 ? 6 : 0, w)).toContain('compatible');
      expect(b.occupy(i, w)).toBe('');
      expect(b.tenant(w)?.id).toBe(i);
      expect(b.occupy(1, w)).toContain('already');
      expect(b.squads[i].position).toBe(w);
      expect(b.squads[i].men.filter((p) => touches(w, p)).length).toBe(b.squads[i].men.length);
      const gold = c.stores;
      w.life -= 35;
      expect(b.improvePost(w)).toBe(true);
      expect(b.improvePost(w)).toBe(true);
      expect(b.improvePost(w)).toBe(false);
      expect(w.max - w.life).toBeCloseTo(35);
      expect(c.stores).toBe(gold - positions[k].prices[0] - positions[k].prices[1]);
      expect(validate(c)).toBe(true);
      const reloaded = new Battle(JSON.parse(JSON.stringify(c)));
      expect(reloaded.squads[i].position?.tier).toBe(3);
      expect(stationBonus(reloaded.squads[i].position)).toEqual(stationBonus(w));
    });
  for (const kind of positionKinds)
    for (const path of doctrines) {
      it('keeps the ' + paths[kind][path].name + ' upgrades and rejects mixing paths', () => {
        const { b, c, w } = stage(kind);
        expect(b.improvePost(w, path)).toBe(false);
        b.improvePost(w);
        b.improvePost(w);
        expect(b.improvePost(w)).toBe(false);
        const pre = stationBonus(w);
        w.life -= 43;
        for (const n of [4, 5, 6, 7, 8]) {
          const cost = upgradeCost(w),
            gold = c.stores;
          c.stores = cost - 1;
          expect(b.improvePost(w, path)).toBe(false);
          expect(w.tier).toBe(n - 1);
          c.stores = gold;
          expect(b.improvePost(w, n === 4 ? path : undefined)).toBe(true);
          expect(w.max - w.life).toBeCloseTo(43);
          expect(w.path).toBe(path);
          expect(w.tier).toBe(n);
          expect(c.stores).toBe(gold - cost);
          if (n < 8) expect(b.improvePost(w, path === 'blue' ? 'gold' : 'blue')).toBe(false);
          expect(validate(c)).toBe(true);
          for (const [key, change] of Object.entries(paths[kind][path].add)) {
            const attr = key as keyof typeof pre;
            expect(stationBonus(w)[attr]).toBeCloseTo(pre[attr] + (n - 3) * change);
          }
        }
        expect(b.improvePost(w)).toBe(false);
        const saved = JSON.parse(JSON.stringify(c));
        expect(validate(saved)).toBe(true);
        for (const wing of doctrines) {
          const career = structuredClone(saved);
          const site = career.works.at(-1);
          // Before the new tariff, an old fort could cost nearly 700 crowns.
          site.cost = 692;
          const restored = new Battle(career);
          const atEight = stationBonus(site);
          const start = platforms(site);
          for (let step = 9; step <= topTier; step++) {
            const gold = career.stores,
              price = upgradeCost(site);
            expect(restored.improvePost(site, step === 9 ? wing : undefined)).toBe(true);
            expect(site.tier).toBe(step);
            expect(site.path).toBe(path);
            expect(site.wing).toBe(wing);
            expect(site.max - site.life).toBe(43);
            expect(career.stores).toBe(gold - price);
            expect(postTitle(site)).toBe(wings[kind][wing].tiers[step - 9]);
            for (const [stat, amount] of Object.entries(wings[kind][wing].add)) {
              const prop = stat as keyof typeof atEight;
              expect(stationBonus(site)[prop]).toBeCloseTo(atEight[prop] + amount * (step - 8));
            }
            expect(validate(career)).toBe(true);
          }
          if (kind !== 'remount' && kind !== 'bastion') expect(platforms(site)).toBeGreaterThan(start);
          expect(stationBonus(site).cover).toBeLessThan(1);
          expect(restored.improvePost(site, wing)).toBe(false);
          delete site.wing;
          expect(validate(career)).toBe(false);
        }
        delete saved.works.at(-1).path;
        expect(validate(saved)).toBe(false);
      });
    }
  it('adds protection and sight to existing training and equipment, then relinquishes them on leaving', () => {
    const { c, w } = stage();
    c.roster[0].kills = 31;
    supply(c, 0, 'armour');
    const b = new Battle(c),
      s = b.squads[0];
    expect(b.trainCompany(0, 'watch')).toBe(true);
    const before = s.reach,
      taken = protection(c, s),
      order = { ...s.order },
      gear = structuredClone(c.companies[0].gear);
    expect(b.occupy(0, w)).toBe('');
    expect(s.reach).toBeCloseTo(before + 3);
    expect(protection(c, s)).toBeCloseTo(taken * 0.93);
    b.improvePost(w);
    expect(s.reach).toBeCloseTo(before + 6);
    expect(b.move(0, order)).toBe(true);
    expect(s.reach).toBeCloseTo(before);
    expect(protection(c, s)).toBeCloseTo(taken);
    expect(c.companies[0].gear).toEqual(gear);
    expect(c.companies[0].training?.perks).toEqual(['watch']);
    expect(b.tenant(w)).toBeUndefined();
  });
  it('marches in through the opening, earns benefits after arrival and clears the assignment on salvage', () => {
    const { b, c, w } = stage();
    c.stores = 0;
    expect(b.improvePost(w)).toBe(false);
    b.begin();
    expect(b.occupy(0, w)).toBe('');
    const s = b.squads[0];
    expect(s.position).toBeUndefined();
    for (let i = 0; i < 22 / STEP && !s.position; i++) b.step(STEP);
    expect(s.position).toBe(w);
    expect(b.maintain(w, 'remove')).toBe('');
    expect(s.position).toBeUndefined();
    expect(s.order.station).toBeUndefined();
    expect(b.improvePost(w)).toBe(false);
  });
});

describe('Hold the wall under fire', () => {
  function standing(kind: Position = 'redoubt', id = 1) {
    const { c, w, b } = stage(kind);
    const s = b.squads[id];
    expect(b.occupy(id, w)).toBe('');
    b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
    b.begin();
    b.countdown = 200;
    const old = new Map(s.men.map((p) => [p, p.goal]));
    const moved = () => s.men.filter((p) => dist2(old.get(p)!, p.goal) > 0.001);
    return { b, c, w, s, old, moved };
  }
  for (const k of ['redoubt', 'riflePit', 'farmhouse', 'stockade'] as const) {
    it('relieves one fallen defender from the nearest free reserve in a ' + k, () => {
      const { b, s, old, moved } = standing(k);
      const fallen = s.men.find((p) => p.lift)!;
      const reserves = s.men
        .filter((p) => p.ranged && !p.lift)
        .sort((a, c) => dist2(a, fallen) - dist2(c, fallen));
      const nearest = reserves[0];
      const busy = s.men.find((p) => p.lift && p !== fallen)!;
      busy.recovery = 3;
      nearest.recovery = 2;
      fallen.hp = 0;
      b.step(STEP);
      expect(moved()).toHaveLength(0);
      let movingTime = 0;
      for (let k = 0; k < 24; k++) {
        b.step(STEP);
        if (nearest.moving) movingTime += STEP;
      }
      expect(moved()).toHaveLength(1);
      expect(moved()[0]).toBe(nearest);
      expect(nearest.goal).toBe(old.get(fallen));
      expect(movingTime).toBeGreaterThan(0);
      expect(nearest.recovery).toBeCloseTo(2 - b.time + movingTime * (1 - march.reload));
      expect(busy.recovery).toBeCloseTo(3 - b.time);
      expect(s.men.every((p) => p === nearest || !p.moving)).toBe(true);
      expect(new Set(s.men.map((p) => p.goal)).size).toBe(s.men.length);
    });
  }
  it('keeps every active shooter in place until the volley has left', () => {
    const { b, s, moved } = standing();
    const f = s.men.filter((p) => p.lift);
    f[0].hp = 0;
    const target = {
      id: 100012,
      kind: 'lost' as const,
      x: f[0].x,
      z: f[0].z - 6,
      vx: 0,
      vz: 0,
      claims: 0,
      health: 10000,
      max: 10000,
      speed: 0,
      face: 0,
      step: 0,
      goalX: f[0].x,
      attack: 0,
      hit: 0,
      stun: 100,
      contact: false,
      drift: 0,
      frenzy: false,
    };
    b.mobs.push(target);
    for (const p of s.men)
      if (p.ranged && p.hp > 0) {
        p.target = target;
        p.aim = 0.1;
        target.claims++;
      }
    b.step(STEP);
    expect(s.men.filter((p) => p.lift).every((p) => p.target === target && p.aim > 0.1)).toBe(true);
    expect(moved().length).toBe(0);
    b.step(0.85);
    expect(f.slice(1).every((p) => p.attacks > 0 && p.recovery > 0)).toBe(true);
    expect(f.slice(1).every((p) => !p.moving)).toBe(true);
  });
  it('leaves a rear vacancy open and sends only reinforcements to vacant places', () => {
    const { b, s, w, old } = standing();
    const reserve = s.men.find((p) => p.ranged && !p.lift)!;
    reserve.hp = 0;
    reserve.man.fallen = 1;
    b.step(1);
    expect(s.men.every((p) => p.goal === old.get(p))).toBe(true);
    expect(b.hire(s.id, 'reinforce')).toBe(s.id);
    expect(s.men.filter((p) => old.has(p)).every((p) => p.goal === old.get(p))).toBe(true);
    expect(new Set(s.men.map((p) => p.goal.x + ':' + p.goal.z)).size).toBe(s.men.length);
    expect(s.men.every((p) => touches(w, p.goal, -0.7))).toBe(true);
    expect(b.improvePost(w)).toBe(true);
    expect(s.men.filter((p) => old.has(p)).every((p) => dist2(old.get(p)!, p.goal) < 0.001)).toBe(true);
  });
  it('fills a volley of vacancies gradually without disturbing surviving files', () => {
    const { b, s, old, w } = standing('redoubt');
    for (let i = 1; i < 8; i++) expect(b.improvePost(w, i === 3 ? 'gold' : undefined)).toBe(true);
    b.step(1);
    const front = s.men.filter((p) => p.lift);
    expect(front.length).toBe(100);
    // Twelve vacancies still take just over four seconds to refill.
    const survivors = front.filter((_, i) => i % 9 !== 0);
    const vacant = front.filter((_, i) => i % 9 === 0);
    const relief = () => s.men.filter((p) => !front.includes(p) && !!p.goal.deck);
    for (const p of survivors) p.recovery = 7.2;
    for (const p of vacant) {
      p.hp = 0;
      p.man.fallen = 1;
    }
    b.step(0.42);
    expect(relief()).toHaveLength(0);
    b.step(0.45);
    expect(relief().length).toBeLessThanOrEqual(2);
    expect(relief().length).toBeGreaterThan(0);
    b.step(4.2);
    expect(relief()).toHaveLength(vacant.length);
    expect(
      survivors.every(
        (p) =>
          !p.moving && dist2(p.goal, old.get(p)!) < 0.001 && Math.abs(p.recovery - (8.2 - b.time)) < 0.001,
      ),
    ).toBe(true);
    const settled = new Map(s.men.map((p) => [p, p.goal]));
    expect(b.hire(s.id, 'reinforce')).toBe(s.id);
    b.step(1);
    expect(s.men.filter((p) => settled.has(p)).every((p) => p.goal === settled.get(p))).toBe(true);
    expect(new Set(s.men.map((p) => p.goal.x + ':' + p.goal.z)).size).toBe(s.men.length);
  });
  it('leaves the remaining guns in their bays if no reserve is available', () => {
    const { b, s, moved } = standing('bastion', 8);
    const front = s.men.filter((p) => p.lift);
    front[0].hp = 0;
    const reserve = s.men.filter((p) => p.ranged && !p.lift);
    for (const p of reserve) p.hp = 0;
    b.step(2);
    expect(moved().length).toBe(0);
    expect(s.men.filter((p) => p.lift).length).toBe(front.length - 1);
  });
  it('cancels a pending relief when the company marches out', () => {
    const { b, s, c } = standing();
    s.men.find((p) => p.lift)!.hp = 0;
    b.step(STEP);
    expect(b.move(s.id, { x: 14, z: 13, angle: 0, files: 20 })).toBe(true);
    b.step(1);
    expect(s.men.every((p) => !p.goal.deck)).toBe(true);
    expect(c.companies[s.id].name).toBeTruthy();
  });
});

it('buys three independent firing steps and leaves further masonry separate from company training', () => {
  const { b, c, w } = stage('redoubt');
  expect(b.occupy(1, w)).toBe('');
  for (let n = 1; n <= 3; n++) {
    const cash = c.stores,
      hp = w.max;
    expect(b.improvePost(w, 'steps')).toBe(true);
    expect(cash - c.stores).toBe(6);
    expect(w.max).toBe(hp);
    const raised = b.squads[1].men.filter((m) => m.lift);
    const deck = boards(w).filter(p => p.deck);
    expect(deck).toHaveLength([54, 100, 138][n - 1]);
    expect(new Set(deck.map(p => p.look)).size).toBe(4);
    expect(deck.some(p => p.v > 0 && Math.abs(p.u) < 4.64)).toBe(false);
    expect(raised).toHaveLength(Math.min(deck.length, b.squads[1].men.filter(p => p.ranged).length));
    expect(new Set(raised.map((m) => m.lift)).size).toBe(n);
  }
  expect(b.improvePost(w, 'steps')).toBe(false);
  for (let n = 1; n <= 9; n++) expect(b.improvePost(w, 'walls')).toBe(true);
  expect(b.improvePost(w, 'walls')).toBe(false);
  const max = w.max;
  expect(b.improvePost(w, 'blue')).toBe(true);
  expect(w.max).toBe(max);
  expect(validate(structuredClone(c))).toBe(true);
});

it('marches an expanded company into a redoubt with extra ranks behind the work', () => {
  const { c, w } = stage('redoubt');
  c.baggage!.rank.billets = 50;
  c.stores = 1000;
  expect(recruit(c, 1, 144)).toBe(144);
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  expect(b.occupy(1, w)).toBe('');
  const goals = b.squads[1].men.map((p) => p.goal);
  expect(goals).toHaveLength(264);
  expect(new Set(goals.map((p) => p.x + ',' + p.z)).size).toBe(264);
  expect(goals.filter((p) => p.deck)).toHaveLength(8);
});

it('prioritises threats outside each firing step, including at the rear gate', () => {
  const { b, w } = stage('redoubt');
  b.improvePost(w, 'steps');
  b.occupy(1, w);
  b.begin();
  const s = b.squads[1];
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const p = s.men.find(q => q.goal.deck && q.goal.look === angle)!;
    p.reach = 25;
    const spawn = (r: number) => b.revenant({
      x: p.x + Math.sin(angle) * r, z: p.z - Math.cos(angle) * r,
    }, 'lost', 0);
    const rear = spawn(-5), outside = spawn(10);
    b.hostiles.update(b.mobs);
    expect(b['pickTarget'](s, p, false)?.id).toBe(outside.id);
    rear.health = outside.health = 0;
  }
});
