import { describe, it, expect, vi } from 'vitest';
import { newExpedition, nextDay, validate } from './regiment';
import { Battle, STEP } from './battle';
import { offLimits, selectDuty } from './deployment';
import { formColumns } from './columns';
import { conductResearch, issuePlan } from './baggage';
import { carryStep } from './hospital';
import { fieldLitters } from './litter';
import { continental } from './itinerary';
import { battlePlan, fieldIndex } from './world';
import { fieldSupport } from './field-support';
import { orderBook } from './orders-book';
import { rivalSite } from './rival-camp';
import { launch } from './flight';
import { supply } from './quartermaster';
import { Navigation } from './navigation';

function jemappes() {
  const c = newExpedition(44, 'regular', true, 'europe');
  const first = new Battle(c);
  expect(first.begin()).toBe(true);
  first['finish'](true);
  expect(nextDay(c)).toBe(true);
  return c;
}
function battlefield() {
  const b = new Battle(jemappes());
  expect(b.support).toBe('both');
  expect(b.begin()).toBe(true);
  const camp = b.rivalCamp!;
  const { gate, flag } = camp.site;
  const ranks = formColumns(b.map, 1, 2, 1, 240);
  const post = (i: number) => {
    b['spawn']({ ...ranks[i], x: gate.x, z: gate.z + 7, kind: 'lost' });
    return b.mobs.at(-1)!;
  };
  const clock = (seconds: number) => {
    for (let i = 0; i < seconds * 24; i++) {
      b.time += STEP;
      camp.update(b, STEP);
    }
  };
  return { b, camp, clock, post, flag };
}

describe('Support on campaign', () => {
  it('keeps the train at headquarters on the ambush and resumes care on the next field', () => {
    const c = jemappes();
    expect(conductResearch(c, 'nursing')).toBe(true);
    c.baggage!.rank.ambulances = 1;
    c.baggage!.detail = 'ambulances';
    expect(issuePlan(c).detail).toBe('ambulances');
    expect(selectDuty(c, true)).toBe(true);
    expect(issuePlan(c).detailCost).toBe(0);
    const b = new Battle(c);
    expect(b.support).toBe('detached');
    expect(b.hospital).toBeUndefined();
    expect(b.rivalCamp).toBeUndefined();
    expect(b.base).toHaveLength(0);
    expect(b.reserves).toBe(0);
    expect(b.begin()).toBe(true);
    expect(b.duty!.teams).toBe(0);
    expect(b.issue.detail).toBeUndefined();
    const s = b.squads.find((s) => s.men.length > 1)!;
    const p = s.men[0];
    vi.spyOn(b, 'rng').mockReturnValueOnce(0.01);
    b['hurtMan'](p, 1000);
    expect(b.hurt).toContain(p.man.id);
    expect(b.nearWard(b.ward)).toBe(false);
    expect(b.refit(s.id)).toBe(false);
    expect(b.hire(s.id, 'reinforce')).toBe(-1);
    expect(b.reinforceGroup([s.id])).toBe(0);
    expect(b.build([{ kind: 'aid', x: 5, z: 10, angle: 0 }])).toContain('train');
    expect(b.campLost).toBe(false);
    const integrity = c.refugees;
    b.revenant({ x: 2, z: b.convoyZ + 1 }, 'lost', 0);
    b.step(STEP * 2);
    expect(b.resolve).toBe(integrity);
    b['finish'](true);
    expect(b.report?.fieldSupport).toBe('detached');
    expect(b.report!.hurt).toContain(p.man.id);
    expect(validate(structuredClone(c))).toBe(true);
    expect(nextDay(c)).toBe(true);
    expect(new Battle(c).hospital).toBeDefined();
  });
  it('withdraws a turning casualty from the enemy ambulance and gives no bounty for a live conversion', () => {
    const { b, camp, post, clock } = battlefield();
    const patient = post(0),
      other = post(1);
    b['damageMob'](patient, 1000);
    const body = b.corpses.at(-1)!;
    clock(0.5);
    expect(camp.teams.length).toBe(1);
    const kills = b.kills;
    b.turnFromRot(body);
    b.turnFromRot(body);
    b.turnFromRot(other);
    expect(camp.teams.length).toBe(0);
    expect(b.restless.filter((q) => q.pile)).toHaveLength(2);
    expect(b.kills).toBe(kills);
    clock(40);
    expect(camp.returned).toBe(0);
  });
  it('physically evacuates a wounded enemy and returns him once to his file', () => {
    const { b, camp, post, clock } = battlefield();
    const soldier = post(0);
    post(1);
    const unit = soldier.troop!.unit;
    b['damageMob'](soldier, 1000);
    expect(unit.lost).toBe(1);
    const remaining = b.remaining;
    const body = b.corpses.at(-1)!;
    expect(body.transient).toBe(true);
    clock(1);
    expect(camp.teams).toHaveLength(1);
    expect(fieldLitters(b).some((t) => t.rival === camp.rival)).toBe(true);
    clock(7);
    expect(b.corpses).not.toContain(body);
    expect(camp.beds).toHaveLength(1);
    expect(camp.returned).toBe(0);
    clock(camp.plan.seconds);
    expect(camp.returned).toBe(1);
    expect(unit.lost).toBe(0);
    const survivor = b.mobs.at(-1)!;
    expect(survivor.troop!.unit).toBe(unit);
    expect(b.remaining).toBe(remaining + 1);
    const kills = b.kills;
    b['damageMob'](survivor, 999);
    expect(b.remaining).toBe(remaining);
    expect(b.kills).toBe(kills);
    clock(40);
    expect(camp.returned).toBe(1);
    b['finish'](true);
    expect(b.report!.enemyCare).toEqual({ returned: 1, overrun: false });
    expect(validate(structuredClone(b.c))).toBe(true);
  });
  it('can replace a lost formation with another active unit but never revives a rout', () => {
    const { camp, b, post, clock } = battlefield();
    const casualty = post(0),
      other = post(131);
    expect(other.troop?.role).toBe('line');
    b['damageMob'](casualty, 1000);
    casualty.troop!.unit.retreat = true;
    clock(40);
    expect(camp.returned).toBe(1);
    expect(b.mobs.at(-1)!.troop!.unit).toBe(other.troop!.unit);
    expect(casualty.troop!.unit.retreat).toBe(true);
  });
  it('requires an uncontested post, cuts off further treatment and never counts as an automatic victory', () => {
    const { b, camp, post, clock, flag } = battlefield();
    const enemy = post(0);
    const four = b.men.slice(0, 4);
    for (const p of four) Object.assign(p, flag);
    b.friends.update(four);
    Object.assign(enemy, flag);
    b.hostiles.update([enemy]);
    clock(9);
    expect(camp.contested).toBe(true);
    b['damageMob'](enemy, 100);
    clock(7);
    expect(camp.overrun).toBe(false);
    b.friends.update(four.slice(0, 3));
    clock(1);
    expect(camp.occupied).toBe(0);
    b.friends.update(four);
    clock(8);
    expect(camp.overrun).toBe(true);
    expect(camp.teams.length + camp.beds.length).toBe(0);
    b['damageMob'](post(1), 100);
    clock(60);
    expect(camp.returned).toBe(0);
    expect(b.state).toBe('fight');
  });
  it('puts the baggage flag inside the playable area on every two-camp field', () => {
    const c = newExpedition(44, 'regular', true, 'europe');
    const totals = { camp: 0, detached: 0, both: 0 };
    for (const f of continental.fields) {
      c.night = f.id + 1;
      const plan = battlePlan(c),
        script = orderBook(c);
      const mode = fieldSupport(script, plan.regiments.some(Boolean), f.name);
      totals[mode]++;
      if (script?.engagement === 'camp') expect(mode).toBe('camp');
      if (mode !== 'both') continue;
      expect(plan.regiments.some(Boolean)).toBe(true);
      const map = fieldIndex(c);
      const nav = new Navigation([], map);
      const { flag, gate } = rivalSite(map, nav);
      expect(offLimits(map, true, flag) || nav.solid(flag) || nav.solid(gate), f.name).toBe(false);
    }
    expect(Math.min(...Object.values(totals))).toBeGreaterThan(25);
  });
});

describe('The enemy baggage train', () => {
  it('suspends all dispatches at a swarmed gate and resumes once clear', () => {
    const { b, camp, clock, post } = battlefield();
    b['damageMob'](post(0), 1e4);
    const crowd = Array.from({ length: 80 }, () => b.revenant(camp.site.gate, 'lost', 0));
    clock(90);
    expect(camp.besieged).toBe(true);
    expect(camp.teams).toHaveLength(0);
    expect(camp['waiting']).toHaveLength(1);
    for (const m of crowd) m.health = 0;
    clock(2);
    expect(camp.teams).toHaveLength(0);
    clock(4);
    expect(camp.besieged).toBe(false);
    expect(camp.teams).toHaveLength(1);
  });
  it('uses separate crew slots and mustered replacements, even after repeated losses', () => {
    const { b, camp, clock, post } = battlefield();
    camp.plan.bearers = 1;
    b['damageMob'](post(0), 1e4);
    clock(.5);
    for (let i=0; i<4; i++) {
      expect(camp.teams).toHaveLength(1);
      camp.interrupted(b, camp.teams[0]);
      clock(12);
      expect(camp.teams).toHaveLength(0);
      clock(7);
    }
    expect(camp.teams).toHaveLength(1);
  });
  it('has separate destructible stores, wards and billets that share the torch and fire simulation', () => {
    const c = jemappes();
    c.stores = 400;
    supply(c, 0, 'torches');
    const b = new Battle(c);
    b.begin();
    const camp = b.rivalCamp!, s = b.squads[0];
    for (const tent of camp.buildings.filter(t => t.section === 'ward')) {
      for (const p of s.men) Object.assign(p, { x: tent.x, z: tent.z + 9, path: [] });
      expect(b.pyres.orderAt(tent, [s])).toBe('');
      expect(b.pyres.sites.at(-1)!.building).toBe(tent);
      for(let i=0; i<145; i++) { b.time += .1; b.pyres.update(); }
      expect(b.pyres.buildings.ashes.has(tent)).toBe(true);
      expect(tent.life).toBe(0);
    }
    expect(camp.ruined).toBe(true);
    expect(camp.buildings.filter(t=>t.life)).toHaveLength(4);
    expect(camp.report.destroyed).toBe(true);
    expect(b.state).toBe('fight');
  });
  it('brings down the wagons by actual cannon impacts, with no reward for hostile patients', () => {
    const { b, camp, post, clock } = battlefield();
    b['damageMob'](post(0), 1000);
    clock(.5);
    const kills = b.kills, owner = b.squads[0].men[0];
    const wagons = camp.buildings.filter(t=>t.section === 'wagons');
    for (const wagon of wagons) {
      const shot = launch(b.map, owner, wagon, 22, 1, b.rng, 4, 'round');
      Object.assign(shot, { x: wagon.x, z: wagon.z, t: 1 });
      b['ballContact'](shot, undefined);
      expect(wagon.life).toBe(0);
    }
    expect(b.kills).toBe(kills);
    expect(camp.overrun).toBe(true);
    expect(camp.teams).toHaveLength(0);
    expect(b.corpses.some(m => m.patient === 'rival')).toBe(false);
  });
  it('allows a swarm to tear through the hospital and cuts off the supply of targets', () => {
    const { b, camp } = battlefield();
    const ward = camp.buildings[0];
    for (let n=0;n<24;n++) {
      const m = b.revenant(ward,'lost',0);
      Object.assign(m, { x: ward.x+n%4-2, z: ward.z+2, attack: 0 });
    }
    for(let j=0;j<72;j++){ b.time += STEP; b['updateMobs'](STEP); camp.update(b,STEP); }
    expect(ward.life).toBe(0);
    expect(camp.ruined).toBe(true);
    expect(camp.teams).toHaveLength(0);
  });
});

describe('Exposed stretcher crews', () => {
  function ambulance(loaded = false) {
    const { b, camp, post, clock } = battlefield();
    const soldier = b.squads[0].men[3];
    vi.spyOn(b, 'rng').mockReturnValueOnce(0.01);
    b['hurtMan'](soldier, 1000);
    const hospital = b.hospital!;
    hospital.update(b, b.roads, STEP, () => false);
    const team = hospital.teams[0];
    const body = team.casualty.body;
    if (loaded) {
      team.path = [];
      carryStep(b, team, body, 0.4, 1);
    }
    team.x = 3;
    team.z = -14;
    team.face = 0;
    b.bearers.update(STEP);
    const pair = [...b.bearers.positions.near(team, 3)];
    expect(pair).toHaveLength(2);
    return { b, camp, post, clock, soldier, hospital, team, body, pair };
  }
  it.each([false, true])(
    'requeues a single patient and keeps the casualty roll intact after a hit, loaded=%s',
    (loaded) => {
      const { b, hospital, body, pair, team, soldier } = ambulance(loaded);
      const before = b.hurt.length;
      b.bearers.hit(pair[0], 99, 0);
      expect(hospital.teams).toHaveLength(0);
      expect(b.bearers.returning).toHaveLength(1);
      b.bearers.hit(pair[1], 99, 0);
      expect(hospital.waiting).toHaveLength(1);
      expect(hospital.waiting[0].man).toBe(soldier);
      expect(b.hurt.length).toBe(before);
      expect(body.patient).toBe('friendly');
      if (loaded) {
        expect(body.x).toBeCloseTo(team.x);
        expect(b.surface.pending.has(body)).toBe(true);
      }
      expect(b.corpses.filter((m) => m.job === 'medic')).toHaveLength(2);
      b.time += 5;
      hospital.update(b, b.roads, STEP, () => false);
      expect(hospital.teams[0].casualty.body).toBe(body);
    },
  );
  it('passes friendly shots through the litter while enemy fire interrupts it without a reward', () => {
    for (const incoming of [true, false]) {
      const { b, pair, hospital } = ambulance();
      const p = pair[0],
        owner = b.squads[0].men[0],
        kills = b.kills;
      const y = b.surface.level(p.x, p.z) + 1;
      const shot = {
        x: p.x - 3,
        z: p.z,
        y,
        from: { x: p.x - 3, z: p.z },
        end: { x: p.x + 3, z: p.z },
        startY: y,
        endY: y,
        t: 0,
        duration: 0.1,
        power: 5,
        target: -1,
      };
      if (incoming) {
        b.incoming.push({ ...shot, undead: false });
        b['enemyShots'](0.1);
      } else {
        b.projectiles.push({ ...shot, owner });
        b['advanceShots'](0.1);
      }
      expect(p.hp <= 0).toBe(incoming);
      expect(hospital.teams).toHaveLength(incoming ? 0 : 1);
      if (!incoming) expect(shot.end.x).toBeCloseTo(b.effects.at(-1)!.x);
      expect(b.kills).toBe(kills);
    }
  });
  it.each([false, true])('keeps the same evacuation intact under friendly artillery and wing fire, loaded=%s', loaded => {
    const { b, team, body, pair, hospital } = ambulance(loaded);
    const owner = b.squads[0].men[0];
    for (const shell of ['round', 'explosive', 'incendiary'] as const) {
      const shot = launch(b.map, owner, team, 200, 1, b.rng, 4, shell);
      Object.assign(shot, { x: team.x, z: team.z, t: 1 });
      b['ballContact'](shot, undefined);
    }
    const point = { x: pair[0].x, z: pair[0].z };
    const y = b.surface.level(point.x, point.z) + 1;
    const volley = { ...point, startY: y, endY: y, y, from: point, end: point, power: 100,
      t: 0, target: 0, duration: 0.05, picket: true, undead: true };
    b.incoming.push({ ...volley, wing: 0 }, { ...volley, size: 5 });
    b['enemyShots'](0.1);
    expect(pair.map(p => p.hp)).toEqual([1.85, 1.85]);
    expect(hospital.teams[0]).toBe(team);
    expect(team.casualty.body).toBe(body);
    expect(b.bearers.returning).toHaveLength(0);
    expect(hospital.waiting).toHaveLength(0);
  });
  it('excludes rival stretchers from their own bombardment even while firing at undead', () => {
    const { b, camp, post, clock } = battlefield();
    b['damageMob'](post(0), 1000);
    clock(0.5);
    b.bearers.update(STEP);
    const t = camp.teams[0];
    const rival = { ...t, undead: true };
    b.bearers.burst(rival, 5, 100);
    expect(camp.teams[0]).toBe(t);
    const hostile = { ...t, owner: b.men[0] };
    b.bearers.burst(hostile, 5, 100);
    expect(camp.teams).toHaveLength(0);
  });
  it('burns a loaded porter in standing flames, without double-dropping the patient', () => {
    const { b, team, pair, body, hospital } = ambulance(true);
    const p = pair[0];
    const heat = (point: { x:number; z:number }) => point === p && b.men[0];
    b.scorch(heat);
    expect(p.hp).toBeLessThan(1.85);
    expect(hospital.teams).toContain(team);
    for (let i = 1; i < 15; i++) b.scorch(heat);
    expect(hospital.teams.length).toBe(0);
    expect(hospital.waiting.map(q => q.body)).toEqual([body]);
    expect(pair[1].hp).toBe(1.85);
  });
  it('damages the rival litter when the ground catches fire', () => {
    const { b, camp, post, clock } = battlefield();
    b['damageMob'](post(0), 1000);
    clock(.5);
    b.bearers.update(STEP);
    const t = camp.teams[0];
    for (let i=0; i<12; i++) b.scorch(p => 'carrier' in p && p.carrier === t);
    expect(camp.teams).toHaveLength(0);
    expect(camp['waiting'].length).toBe(1);
  });
  it('allows a zombie to attack a bearer but a regular infantryman ignores the same target', () => {
    for (const undead of [false, true]) {
      const { b, pair, post } = ambulance();
      const p = pair[0],
        hp = p.hp;
      const m = undead ? b.revenant(p, 'lost', 0) : post(1);
      m.x = p.x + 0.58;
      m.z = p.z;
      m.attack = 0;
      b['updateMobs'](STEP);
      expect(p.hp < hp).toBe(undead);
    }
  });
  it('returns a rival casualty to the queue after a blast and admits him only once', () => {
    const { b, camp, post, clock } = battlefield();
    const m = post(0);
    post(1);
    b['damageMob'](m, 1000);
    clock(0.5);
    const t = camp.teams[0];
    t.path = [];
    carryStep(b, t, t.body, 0.4, 1);
    b.bearers.update(STEP);
    b.bearers.burst(t, 5, 12);
    expect(camp.teams).toHaveLength(0);
    expect(t.body.patient).toBe('rival');
    expect(b.surface.pending.has(t.body)).toBe(true);
    clock(42);
    expect(camp.returned).toBe(1);
    expect(b.surface.pending.has(t.body)).toBe(false);
  });
});
