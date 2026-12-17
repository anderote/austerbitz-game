import { describe, expect, it } from 'vitest';
import { Battle, STEP } from './battle';
import { enemySkill, formColumns, loseTrooper, troopName } from './columns';
import { coordinate } from './pitched';
import { EnemyLine, type Contact } from './enemy-drill';
import { newMarch, enlist, slots, validate, oldForts } from './regiment';
import { fieldIndex, ranks, battlePlan } from './world';
import { deployLine } from './deployment';
import { fieldParty, reinforcementPlan } from './field-party';

function roster() {
  const c = newMarch(44, 'regular', true, 'europe');
  c.stores = 90000;
  c.baggage!.rank.billets = 50;
  for (let i = 9; i < 50; i++) expect(enlist(c, 'line')).toBe(i);
  return c;
}
function field(day = 73) {
  const c = newMarch(44, 'regular', true, 'europe');
  c.night = day;
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  return new Battle(c);
}

describe('Pitched actions', () => {
  it('raises fifty companies and fields only the selected vanguard, then calls up their actual soldiers', () => {
    const c = roster();
    expect(slots(c)).toBe(50);
    expect(ranks[49]).toBe('L');
    expect(enlist(c, 'six')).toBe(-1);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    expect(fieldParty(c)?.ids).toHaveLength(24);
    c.night = 2;
    expect(fieldParty(c)?.ids).toHaveLength(7);
    expect(fieldParty(c)?.extended).toBe(false);
    c.night = 73;
    c.works = oldForts(fieldIndex(c));
    expect(deployLine(c)).toBe(true);
    const b = new Battle(c);
    const plan = b.plan;
    expect(b.support).toBe('both');
    expect(b.party!.ids).toHaveLength(20);
    expect(b.reinforcements).toHaveLength(30);
    const ids = b.reinforcements.map((p) => p.id);
    const first = c.roster.find((m) => m.company === ids[0])!;
    expect(b.squads[ids[0]].men.length).toBe(0);
    expect(plan.waveCounts).toHaveLength(12);
    expect(plan.total).toBe(plan.waveCounts.reduce((n, i) => n + i, 0));
    expect(Math.max(...plan.waveCounts)).toBeLessThanOrEqual(5800);
    expect(b.begin()).toBe(true);
    const start = b.fit;
    for (let i = 1; i < plan.waveCounts.length; i++) {
      b['sendWave']();
      expect(b['spawns']).toHaveLength(plan.waveCounts[i]);
      expect(b['spawns'].filter((a) => a.troop?.role === 'crew')).toHaveLength(plan.guns[i]);
      if (i === 1) {
        expect(b.fit).toBeGreaterThan(start);
        expect(b.fit).toBeLessThan(c.roster.length);
        expect(b.squads[ids[0]].men[0].man).toBe(first);
      }
    }
    expect(b.fit).toBe(c.roster.length);
    expect(new Set(b.men.map((m) => m.man.id)).size).toBe(b.fit);
    expect(b.party!.rest).toHaveLength(0);
    b['finish'](true);
    expect(b.report?.posting).toMatchObject({ fielded: 50, reserved: 0, trainees: 0 });
  }, 15000);

  it('calls the next real column early when the opening line suffers heavy losses', () => {
    const c = roster();
    c.night = 73;
    c.works = oldForts(fieldIndex(c));
    deployLine(c);
    const b = new Battle(c);
    b.begin();
    const first = b.reinforcements.filter((r) => r.wave === 2);
    const next = b.reinforcements.find((r) => r.wave === 3)!;
    const initial = b.fit;
    for (const id of b.party!.ids.slice(0, 11)) {
      for (const m of [...b.squads[id].men]) b['hurtMan'](m, 999);
    }
    b.step(STEP * 2);
    expect(b.fit).toBeLessThan(initial * 0.72);
    expect(b.wave).toBe(1);
    for (const { id } of first) expect(b.squads[id].men.length).toBeGreaterThan(0);
    expect(b.onField(next.id)).toBe(false);
    b['sendWave']();
    expect(b.onField(next.id)).toBe(false);
  }, 15000);

  it('holds fully upgraded companies back at camp beyond six thousand', () => {
    const a = roster();
    a.night = 179;
    const party = fieldParty(a)!;
    expect(party.extended).toBe(true);
    party.fit.fill(144);
    const ids = party.ids.concat(reinforcementPlan(party, party.ids, 12).map((p) => p.id));
    expect(ids.length * 144).toBeLessThanOrEqual(6000);
    expect((ids.length + 1) * 144).toBeGreaterThan(6000);
  });

  it('screens intact companies, takes a pursuit opportunity and responds to a threat to the camp', () => {
    const b = field();
    b.begin();
    const forces = b['spawns'].map((a) => a.troop?.unit.drill).filter((f): f is EnemyLine => !!f);
    const horse = forces.find((f) => f.unit.cavalry)!;
    const reserve = forces.find((f) => f.reserve)!;
    const foot = forces.find((f) => !f.unit.cavalry && !f.battery && !f.unit.flankGuard && !f.reserve)!;
    const guns = forces.find((f) => f.battery)!;
    const line = [foot, horse, reserve, guns];
    const flag = b.rivalCamp!.site.flag;
    Object.assign(reserve.at, flag);
    Object.assign(foot.at, { x: 0, z: -80 });
    Object.assign(horse.at, { x: 30, z: -90 });
    Object.assign(guns.at, { x: 0, z: -150 });
    for (const f of line) f.target = 0;
    const t: Contact = { x: 0, z: -10, id: 0, routing: false, weight: 120, assigned: 0, guns: false };
    coordinate(b, line, [t]);
    expect(horse.position?.task).toBe('Screen');
    expect(guns.position!.z).toBeLessThan(foot.at.z);
    expect(reserve.position?.task).toBe('Reserve');
    t.routing = true;
    const raid = { ...t, ...flag, id: 1, routing: false };
    coordinate(b, line, [t, raid]);
    expect(reserve.position?.task).toBe('Camp guard');
    expect(reserve.target).toBe(1);
    expect(horse.committed).toBe(true);
    expect(horse.position).toBeUndefined();
    expect(horse.objective).toBe('Pursuit');
    b.time = 53;
    coordinate(b, line, [t]);
    expect(reserve.committed).toBe(true);
    expect(reserve.position).toBeUndefined();
  });

  it('matches deployed company levels across waves independently of campaign age and difficulty', () => {
    const b = field();
    const mild = battlePlan({ ...b.c, difficulty: 'story' });
    expect(b.plan.waveCounts.length).toBeGreaterThan(mild.waveCounts.length);
    expect(b.plan.waveCounts[0]).toBeGreaterThan(mild.waveCounts[0]);
    expect(b.enemyLevel).toBe(1);
    expect(field(2).enemyLevel).toBe(1);
    const c = structuredClone(b.c);
    for (const [i, co] of c.companies.entries()) co.past = b.onField(i) ? 54 : 100000;
    const trained = new Battle(c);
    expect(trained.enemyLevel).toBe(3);
    trained.begin();
    b.begin();
    const soldiers = [b, b, trained].map((b, i) => {
      const a = formColumns(b.map, 1, 3, 1, 110)[0];
      b.wave = i ? 5 : 1;
      b['spawn']({ ...a, kind: 'lost' });
      const m = b.mobs.at(-1)!;
      loseTrooper(m.troop!);
      return m;
    });
    const [raw, late, veteran] = soldiers;
    expect(late.troop!.unit.level).toBe(1);
    expect(late.max).toBe(raw.max);
    expect(veteran.troop!.unit.level).toBe(3);
    expect(veteran.max).toBeGreaterThan(raw.max);
    expect(veteran.troop!.unit.shock).toBeLessThan(raw.troop!.unit.shock);
    expect(troopName(veteran.troop!)).toContain('Lv ' + veteran.troop!.unit.level);
    expect(enemySkill(900)).toBeLessThan(1);
  });
  it('puts real companies on their posts before the next wave', () => {
    const b = field(2);
    b.begin();
    b.step(STEP * 150);
    const lines = [...b.command!.army.lines];
    expect(lines.some((f) => f.mark)).toBe(true);
    expect(lines.some((f) => f.battery && f.position?.task === 'Battery')).toBe(true);
    expect(lines.some((f) => f.position?.task === 'Reserve')).toBe(true);
  });
});
