import { isPost } from './defences';
import { describe, expect, it, vi } from 'vitest';
import { Battle, STEP, type Man } from './battle';
import {
  carePlan,
  chooseRation,
  funded,
  issuePlan,
  projectCost,
  purchase,
  restore,
  standing,
} from './baggage';
import {
  newGrand,
  newMarch,
  validate,
  nextDay,
  workCap,
  plan,
  troopCap,
  available,
  strength,
} from './regiment';
import { arena, dist2, water } from './world';
import { expand } from './quartermaster';
import { strike } from './rear';

function safeField(c = newMarch(14)) {
  const b = new Battle(c);
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 400;
  return b;
}
function wound(b: Battle, p: Man, survives = true) {
  vi.spyOn(b, 'rng').mockReturnValueOnce(survives ? 0.01 : 0.999);
  b['hurtMan'](p, 1e4);
}
describe('The travelling camp', () => {
  it('buys hospital equipment and billets from supplies, with caps that survive a save', () => {
    const c = newGrand(41),
      t = c.baggage!,
      crowns = c.stores;
    expect(issuePlan(c).personnel).toBe(783);
    expect(purchase(c, 'billets')).toBe(true);
    expect(troopCap(c)).toBe(1176);
    expect(workCap(c)).toBe(27);
    expect(expand(c)).toBe(true);
    expect(t.rank.ward).toBe(1);
    expect(c.hospital).toBe(1);
    expect(purchase(c, 'bearers')).toBe(true);
    expect(purchase(c, 'beds')).toBe(true);
    expect(t.supplies).toBe(1);
    expect(funded(c, 'guard')).toBe(false);
    expect(purchase(c, 'guard')).toBe(false);
    expect(c.stores).toBe(crowns);
    const fresh = JSON.parse(JSON.stringify(c));
    expect(validate(fresh)).toBe(true);
    expect(carePlan(fresh)).toMatchObject({ beds: 20, bearers: 11 });
    expect(projectCost(fresh, 'ward')).toBe(36);
    fresh.baggage.rank.ward = 10;
    expect(validate(fresh)).toBe(false);
    expect(validate({ ...c, baggage: { ...t, condition: { ...t.condition, forge: -1 } } })).toBe(false);
    expect(validate({ ...c, baggage: { ...t, supplies: 1.2 } })).toBe(false);
    expect(validate({ ...c, baggage: { ...t, ration: 'nope' as never } })).toBe(false);
  });
  it('charges once at the start, keeps the deployment checkpoint intact, locks decisions during battle and earns new supplies', () => {
    const c = newMarch(34),
      t = c.baggage!;
    expect(chooseRation(c, 'hearty')).toBe(true);
    const initial = t.supplies;
    const b = new Battle(c);
    const checkpoint = structuredClone(c);
    const morale = b.squads[0].morale;
    expect(t.supplies).toBe(initial);
    b.begin();
    expect(b.issue.issued).toBe(b.issue.need * 2);
    expect(b.squads[0].morale).toBe(Math.min(100, morale + 8));
    expect(b.begin()).toBe(false);
    expect(purchase(c, 'bearers')).toBe(false);
    expect(expand(c)).toBe(false);
    expect(chooseRation(c, 'normal')).toBe(false);
    expect(t.supplies).toBe(initial - b.issue.issued);
    expect(checkpoint.baggage!.supplies).toBe(initial);
    b['finish'](true);
    expect(t.supplies).toBe(initial - b.issue.issued + 30);
    expect(validate(c)).toBe(true);
    nextDay(c);
    expect(chooseRation(c, 'normal')).toBe(true);
    expect(validate(c)).toBe(true);
  });
  it('upgrades an older save without losing the existing hospital and handles an empty train', () => {
    const c = newMarch(67);
    delete c.baggage;
    c.hospital = 2;
    expect(validate(c)).toBe(true);
    const b = new Battle(c);
    expect(b.c.baggage?.rank.ward).toBe(2);
    b.c.baggage!.supplies = 0;
    b.begin();
    expect(b.issue.ration).toBe('lean');
    expect(b.issue.issued).toBe(0);
  });
  it('loses services to raiders, carries damage forward and repairs them from supplies', () => {
    const c = newMarch(42);
    purchase(c, 'billets');
    purchase(c, 'forge');
    const b = safeField(c);
    const ward = b.base.find((w) => w.id === 'ward')!;
    b['spawn']({ x: ward.x, z: ward.z - 2.53, time: 0, goal: ward.x, kind: 'brute' });
    // Inspect first contact before the nearby reserve can kill this lone raider.
    b.step(STEP);
    expect(ward.life).toBeLessThan(ward.max);
    expect(b.mobs[0].contact).toBe(true);
    const m = b.mobs[0];
    for (const id of ['ward', 'billets', 'forge']) {
      const w = b.base.find((a) => a.id === id)!;
      m.x = w.x;
      m.z = w.z;
      expect(strike(b, m, id === 'forge' ? 30 : 1e5)).toBe(true);
    }
    expect(standing(c, 'ward')).toBe(false);
    expect(b.refit(0)).toBe(false);
    expect(b.reserves).toBe(0);
    expect(troopCap(c)).toBe(960);
    expect(restore(c, 'ward')).toBe(false);
    b['finish'](true);
    expect(b.report?.supply?.destroyed).toEqual(['ward', 'billets']);
    expect(b.report?.supply?.damaged).toEqual(['forge']);
    nextDay(c);
    const saved = JSON.parse(JSON.stringify(c));
    expect(validate(saved)).toBe(true);
    expect(new Battle(saved).base.find((w) => w.id === 'ward')?.life).toBe(0);
    expect(restore(saved, 'ward')).toBe(true);
    expect(restore(saved, 'ward')).toBe(false);
    expect(restore(saved, 'billets')).toBe(true);
    expect(troopCap(saved)).toBe(1176);
    expect(new Battle(saved).refit(0)).toBe(false);
    expect(safeField(saved).refit(0)).toBe(true);
  });
  it('deploys the two solid breastworks and sentries on the rear road of the following battle', () => {
    const c = newGrand(32);
    expect(purchase(c, 'guard')).toBe(true);
    expect(purchase(c, 'walls')).toBe(true);
    safeField(c)['finish'](true);
    expect(nextDay(c)).toBe(true);
    const b = safeField(c),
      r = arena(b.map).rear;
    expect(b.base.filter((w) => w.id === 'west' || w.id === 'east')).toHaveLength(2);
    b['spawn']({ x: -14, z: r - 0.22, time: 0, goal: -14, kind: 'lost' });
    b['spawn']({ x: 0, z: r - 7, time: 0, goal: 0, kind: 'lost' });
    b.step(STEP);
    expect(b.incoming.some((s) => s.picket)).toBe(true);
    expect(b.base.find((w) => w.id === 'west')!.life).toBeLessThan(330);
    expect(b.mobs[0].contact).toBe(true);
  });
});

describe('Stretcher teams and the field hospital', () => {
  it('evacuates the named veteran, fills one bed, returns to the moving company and only credits service once', () => {
    const b = safeField(),
      s = b.squads[0],
      p = s.men[19],
      h = b.hospital!,
      count = b.c.roster.length;
    p.man.xp = 32;
    const id = p.man.id;
    wound(b, p);
    b.step(0.75);
    expect(h.teams.length).toBe(1);
    expect(h.beds).toHaveLength(0);
    expect(s.men).not.toContain(p);
    expect(b.hurt).toEqual([id]);
    expect(b.corpses.some((m) => m.id === id && m.kind === 'man')).toBe(true);
    expect(b.move(0, { ...s.order, x: -8, z: 6 })).toBe(true);
    let load = false,
      bed = false;
    for (let i = 0; i < 120 && h.returned === 0; i++) {
      b.step(0.5);
      for (const t of h.teams) {
        load ||= t.loaded;
        expect(water(t.x, t.z, b.map)).toBe(false);
        if (t.loaded) expect(b.corpses.some((m) => m.id === id && m.kind === 'man')).toBe(false);
      }
      if (h.beds.length) bed = true;
    }
    expect([load, bed, h.returned]).toEqual([true, true, 1]);
    expect(s.men).toContain(p);
    expect(p.man.wounds).toBe(1);
    expect(p.hp).toBe(p.max);
    expect(b.nearWard(p)).toBe(true);
    expect(b.hurt).toEqual([]);
    expect(b.men.filter((m) => m.man.id === id)).toHaveLength(1);
    b.step(35);
    expect(dist2(p, p.goal)).toBeLessThan(0.15);
    expect(dist2(p, s.order)).toBeLessThan(200);
    expect(b.c.roster).toHaveLength(count);
    expect(strength(b.c, 0)).toBe(120);
    b['finish'](true);
    expect(p.man.served).toBe(1);
    expect(p.man.xp).toBe(36);
    expect(b.report!.companies![0].fielded).toBe(120);
    expect(b.report?.supply?.returned).toBe(1);
    nextDay(b.c);
    expect(available(b.c)).toContain(p.man);
    expect(validate(b.c)).toBe(true);
  });
  it('protects the way in and out, even for rotated works', () => {
    const b = safeField(),
      x = b.ward.x,
      z = arena(b.map).rear - 1.5;
    const site = { kind: 'barricade' as const, x, z, angle: 0 };
    expect(plan(b.c, [site], [], true).reason).toMatch(/hospital/);
    expect(plan(b.c, [{ ...site, angle: 0.3, z: z - 1 }], [], true).reason).toMatch(/hospital/);
    expect(plan(b.c, [{ ...site, x: x + 8 }], [], true).reason).toBe('');
  });
  it('returns to an open post after evacuation without displacing the other sentries, even if wounded twice', () => {
    const c = newMarch(10),
      b = new Battle(c),
      s = b.squads[1],
      w = c.works.find(isPost)!;
    expect(b.occupy(s.id, w)).toBe('');
    b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
    b.begin();
    b.countdown = 400;
    const p = s.men.find((m) => m.goal.deck)!;
    const original = new Map(s.men.map((m) => [m, m.goal]));
    wound(b, p);
    b.step(75);
    expect(b.hospital!.returned).toBe(1);
    expect(s.men).toContain(p);
    expect(s.position).toBe(w);
    expect(dist2(p, p.goal)).toBeLessThan(0.2);
    expect(dist2(p, w)).toBeLessThan(175);
    expect(s.men.filter((m) => m !== p && dist2(m.goal, original.get(m)!) > 0.02).length).toBeLessThanOrEqual(
      1,
    );
    expect(s.men.filter((m) => dist2(m.goal, p.goal) < 0.01)).toEqual([p]);
    wound(b, p, false);
    b.step(2);
    b['finish'](true);
    expect(b.hurt).toHaveLength(0);
    expect(b.lost).toEqual([p.man.id]);
    const report = b.report!.companies![s.id];
    expect([report.fielded, report.fallen, report.hurt, report.discipline!.holding]).toEqual([120, 1, 0, 2]);
    expect(p.man.served).toBe(1);
    expect(p.man.fallen).toBe(c.night);
    expect(p.man.wounds).toBe(1);
    expect(validate(c)).toBe(true);
  });
  it('keeps the queue inside capacity, excludes fatalities and holds care if the hospital falls', () => {
    const b = safeField(),
      s = b.squads[0],
      h = b.hospital!;
    for (const p of s.men.slice(0, 16)) {
      p.x = b.ward.x;
      p.z = b.ward.z - 3;
      wound(b, p);
    }
    wound(b, s.men[17], false);
    s.morale = 95;
    b.step(6);
    expect(h.received).toBe(16);
    expect(h.beds).toHaveLength(6);
    expect(h.teams.length).toBeLessThanOrEqual(5);
    expect(h.waiting.length).toBeGreaterThan(0);
    b.c.baggage!.condition.ward = 0;
    b.step(30);
    expect(h.returned).toBe(0);
    b['finish'](true);
    expect(b.lost.length).toBe(1);
    expect(b.hurt.length).toBe(16);
    nextDay(b.c);
    expect(available(b.c, 0)).toHaveLength(103);
  });
});
