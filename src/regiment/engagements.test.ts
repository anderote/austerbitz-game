import { describe, expect, it } from 'vitest';
import { Battle, STEP } from './battle';
import { practiceFields, engagements } from './engagements';
import { practiceField } from './scenarios';
import { historicalOrders } from './orders-book';
import { continental } from './itinerary';
import { stageOf } from './road';
import { arena, dist2, water } from './world';
import { obstruction } from './geography';
import { pitch } from './rear';
import { roadGate } from './carriageways';
import { battery } from './units';

const battle = (name: string) => new Battle(practiceField('#battle-' + name)!);
function station(b: Battle, index = 0, company = 0) {
  const s = b.squads[company];
  const { x, z } = b.orders!.marks[index];
  s.at = { x, z };
  for (const m of s.men) Object.assign(m, { x, z, goal: { x, z } });
}

describe('Campaign engagements', () => {
  it('covers every campaign and offers one isolated sample of each operation', () => {
    for (const ch of continental.chapters)
      expect(
        ch.fields.some((f) => historicalOrders[f.mapId].engagement),
        ch.key,
      ).toBe(true);
    const types = practiceFields.map(([slug, name]) => {
      const b = battle(slug);
      expect(stageOf(b.c)?.name).toBe(name);
      if(name==='Waterloo')expect(b.orders!.imperial).toBeDefined();
      expect(b.begin()).toBe(true);
      return b.orders!.script.engagement;
    });
    expect([...new Set(types)].sort()).toEqual(Object.keys(engagements).sort());
    expect(types.filter((k) => k === 'camp')).toHaveLength(2);
    expect(practiceField('#grand')).toBeUndefined();
  });
  it('opens on opposite approaches and requires simultaneous control', () => {
    const b = battle('montenotte');
    const o = b.orders!;
    const x = b.squads.filter((s) => s.men.length).map((s) => s.at.x);
    expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(arena(b.map).right * 0.8);
    b.begin();
    station(b, 0);
    o.update(14);
    expect(o.index).toBe(0);
    station(b, 1, 1);
    o.update(14);
    expect(o.index).toBe(1);
    station(b, 0);
    o.update(20);
    expect(b.pending).toBeGreaterThan(0);
    b.step(STEP);
    expect(o.complete).toBe(true);
    expect(b.victorySeconds).toBe(0);
    expect(b.pending).toBeGreaterThan(0);
    expect(b.conclude()).toBe(false);
    expect(b.state).toBe('fight');
    expect(b.wave).toBe(1);
  });
  it('uses a real column guard and lets the train escape without ending the battle', () => {
    const b = battle('wattignies');
    b.begin();
    const o = b.orders!,
      start = o.marks[0].x;
    b.step(0.5);
    expect(b.mobs.some((m) => m.troop?.unit.drill?.mark === o.marks[0])).toBe(true);
    expect(o.marks[0].x).toBeGreaterThan(start);
    for (let i = 0; i < 350 && !o.failed; i++) o.update(1);
    expect(o.failed).toContain('escaped');
    expect(o.summary).toContain('Hold');
    expect(o.parties).toHaveLength(0);
    expect(b.state).toBe('fight');
  });
  it('stops the lead wagon and turns it around at the actual point of capture', () => {
    const b = battle('wattignies');
    b.begin();
    const o = b.orders!;
    o.update(12);
    const { x, z } = o.marks[0];
    station(b);
    o.update(6);
    expect(o.parties).toHaveLength(1);
    expect(o.parties[0]).toMatchObject({ cargo: 'train', x, z });
    expect(o.parties[0].stops[0]).toEqual(o.sites.rear);
  });
  it('keeps a stolen standard on the road when the escort falls behind', () => {
    const b = battle('dego');
    b.begin();
    const o = b.orders!;
    station(b);
    o.update(9);
    o.update(0.5);
    const p = o.parties[0];
    expect(p.distance).toBeGreaterThan(0);
    const d = p.distance;
    station(b, 1);
    o.update(1);
    expect(p.distance).toBe(d);
    expect(o.summary).toContain('halted');
    station(b);
    o.update(1);
    expect(p.distance).toBeGreaterThan(d);
    for (let i = 0; i < 200 && !o.complete; i++) {
      station(b);
      o.update(0.5);
    }
    b.step(STEP);
    expect(b.victorySeconds).toBe(0);
    expect(b.canExtract).toBe(true);
    expect(b.pending).toBeGreaterThan(0);
    expect(b.conclude()).toBe(true);
    expect(b.report?.orders?.decisive).toBe(true);
    expect(b.report?.citations?.colours).toMatchObject([{ company: 0, suit: 'foot', grade: 2 }]);
    expect(b.c.companies[0].standardXP).toBeGreaterThan(0);
  });
  it('starts the assault against formed garrisons on both approaches', () => {
    const b = battle('almeida');
    b.begin();
    b.step(0.5);
    for (const m of b.orders!.marks) {
      expect(m.z).toBeLessThan(-75);
      expect(b.mobs.filter((p) => p.troop && dist2(m, p) < 18 ** 2).length).toBeGreaterThan(12);
    }
  });
  it('returns the selected companies at 25 and 55 seconds without duplicating any soldiers', () => {
    const b = battle('marengo');
    const o = b.orders!,
      r = o.relief!;
    const initial = b.men.slice(),
      ids = initial.map((p) => p.man.id).sort();
    expect(r.choose(0, 0)).toBe(true);
    expect(r.choose(1, 0)).toBe(true);
    expect(r.waves[1].id).toBe(0);
    expect(
      r.choose(
        0,
        b.c.companies.findIndex((co) => battery(co.arm)),
      ),
    ).toBe(false);
    const [first, last] = r.waves.map((w) => w.id);
    expect(new Battle(structuredClone(b.c)).orders!.relief!.waves).toEqual(r.waves);
    const count = b.squads[first].men.length;
    b.begin();
    expect(r.choose(0, 1)).toBe(false);
    expect(b.onField(first)).toBe(false);
    expect(b.men.some((p) => p.man.company === first)).toBe(false);
    b.time = 24.95;
    o.update(0.1);
    expect(b.squads[first].men).toHaveLength(0);
    b.time = 25;
    o.update(0.1);
    expect(b.squads[first].men).toHaveLength(count);
    expect(b.squads[first].kit.serving).toBe(true);
    expect(b.squads[last].men).toHaveLength(0);
    const gate = roadGate(b.roads, b.squads[first].at, 'rear');
    expect(b.squads[first].men.some(m => dist2(m, gate) < 3 * 3)).toBe(true);
    for (const m of b.squads[first].men) {
      expect(m.z).toBeGreaterThan(15);
      expect(water(m.x, m.z, b.map) || obstruction(m.x, m.z, b.map, 0.01)).toBeFalsy();
    }
    b.time = 55;
    o.update(0.1);
    expect(b.men.map((p) => p.man.id).sort()).toEqual(ids);
    expect(new Set(b.men)).toEqual(new Set(initial));
    expect(b.onField(last)).toBe(true);
  });
});

it('loses the camp objective but keeps fighting after the baggage train falls', () => {
  for (const name of ['lobau', 'depot']) {
    const b = battle(name);
    expect(b.begin()).toBe(true);
    const train = b.base.find((s) => s.id === 'wagons')!;
    expect(train.life).toBeGreaterThan(0);
    train.life = 0;
    b.orders!.update(STEP);
    expect(b.orders!.failed).toContain('Baggage train');
    b.step(0.25);
    expect(b.state).toBe('fight');
  }
});

describe('Objective-paced counterattacks', () => {
  it('limits Jemappes to its opening army and two finite reserves sized to standing soldiers', () => {
    const b = battle('jemappes');
    const { plan } = b;
    const [opening, approach, crest] = plan.waveCounts;
    expect(plan.waveCounts).toHaveLength(3);
    expect(approach).toBeLessThan(opening);
    expect(crest).toBeLessThan(opening);
    b.begin();
    expect(b.pending).toBe(opening);
    // Leave only a single company in good order. Routed units and
    // undeployed companies don't enlarge the counterattack.
    const line = b.squads.find(s => s.men.length > 100)!;
    for (const s of b.squads) if (s !== line) s.routing = 5;
    const ready = line.men.length;
    b['sendWave']();
    expect(b.pending).toBe(Math.ceil(ready * 0.6));
    expect(plan.total).toBe(opening + b.pending + crest);
    const second = b.pending;
    line.men.length = 40;
    b['sendWave']();
    expect(b.pending).toBe(34);
    expect(plan.total).toBe(opening + second + b.pending);
    expect(plan.regiments).toEqual(plan.waveCounts);
    expect(b['spawns'].filter(a => a.troop?.unit.flankGuard)).toHaveLength(plan.flanks[2] * b.wings.length);
    expect(b['spawns'].filter(a => a.troop?.role === 'crew')).toHaveLength(plan.guns[2]);
    expect(b.orders!.counterOrder).toBeUndefined();
    expect(b['readyForReserves'](999)).toBe(false);
    expect(battle('almeida').plan.limitedReserves).toBe(false);
  });
  it('gives time to manoeuvre after clearing a wave and sends a counterattack after the capture', () => {
    const b = battle('jemappes');
    b.begin();
    const o = b.orders!;
    b['spawns'].length = 0;
    expect(o.counterOrder?.action).toBe('take');
    b.step(8);
    expect(b.wave).toBe(1);
    expect(b.countdown).toBe(0);
    station(b);
    b.step(5.5);
    expect(o.index).toBe(1);
    expect(b.counterWarning).toBeGreaterThan(0);
    b.step(6);
    expect(b.wave).toBe(2);
    expect(b.counterWarning).toBe(0);
    expect(b.pending).toBeGreaterThan(0);
  });
  it('provides a deadline for stalled orders and a normal schedule after failure', () => {
    const b = battle('almeida');
    b.begin();
    b['spawns'].length = 0;
    b['waveTime'] = 85;
    b.step(0.1);
    expect(b.counterWarning).toBe(6);
    b.step(6.1);
    expect(b.wave).toBe(2);
    b.orders!.failed = 'Withdrew';
    expect(b.orders!.counterOrder).toBeUndefined();
    for (const name of ['burgos', 'lobau', 'marengo', 'auerstedt', 'bailen']) {
      const defence = battle(name);
      defence.begin();
      expect(defence.orders!.counterOrder).toBeUndefined();
    }
  });
});

it('lends basic fortifications on defence and uses purchased towers when available', () => {
  const b = battle('lobau');
  const r = b.c.baggage!.rank;
  r.guard = r.walls = 0;
  const sites = pitch(b.c, b.map, true);
  expect(sites.find(s => s.id === 'guard')).toMatchObject({ temporary: true, sentries: 4 });
  expect(sites.filter(s => s.temporary && s.walls)).toHaveLength(2);
  expect(pitch(b.c, b.map).some(s => s.temporary || s.id === 'guard')).toBe(false);
  r.guard = 50;
  expect(pitch(b.c, b.map, true).find(s => s.id === 'guard')?.sentries).toBe(48);
});

it('keeps the delayed camp assault on the approach roads until it enters the map', () => {
  const b = battle('lobau');
  b.begin();
  const { front, right } = arena(b.map);
  for (const time of [14, 25]) {
    const column = b['spawns'].filter(a => a.time === time);
    expect(column.length).toBeGreaterThan(12);
    expect(column.every(a => Math.min(a.z - front, right - Math.abs(a.x)) <= 11)).toBe(true);
  }
});

it('reinforces each uncaptured post independently and permits victory with armies still fighting', () => {
  const b = battle('lutzen');
  b.begin();
  const o = b.orders!;
  const [west,east] = o.marks;
  const count = (post: typeof west) => b.mobs.filter(m => m.troop?.unit.post === post).length;
  expect(b.wings.length).toBeGreaterThan(0);
  expect(count(west)).toBeGreaterThan(0);
  expect(count(east)).toBeGreaterThan(0);
  b.mobs.length = 0;
  station(b, 0);
  o.update(9);
  expect(west.progress).toBe(1);
  expect(east.progress).toBe(0);
  b.time += 25;
  b['sectorAttack']();
  expect(count(west)).toBe(0);
  expect(count(east)).toBeGreaterThan(0);
  const gate = roadGate(b.roads, east, 'right');
  const relief = b.mobs.filter(m => m.troop?.unit.post === east);
  expect(relief.some(m => dist2(m, gate) < 3 * 3)).toBe(true);
  expect(relief.every(m => dist2(m, east) > 40 * 40)).toBe(true);
  station(b, 1);
  o.update(9);
  station(b);
  o.update(13);
  expect(b.canConclude).toBe(true);
  expect(b.mobs.length).toBeGreaterThan(0);
  expect(b.conclude()).toBe(true);
  expect(b.report?.won).toBe(true);
});

it('varies pressure and counts only time in control during a timed defence', () => {
  const b = battle('rivoli');
  b.begin();
  const o = b.orders!;
  const first = b.mobs.length;
  expect(first).toBeGreaterThan(0);
  station(b);
  o.update(5);
  expect(o.time).toBe(5);
  b.time += 17;
  b['sectorAttack']();
  expect(b.mobs.length - first).toBeGreaterThan(first);
  for (const m of b.mobs.slice(0, 8)) Object.assign(m, { x: o.marks[0].x, z: o.marks[0].z });
  o.update(3);
  expect(o.time).toBe(5);
  expect(b.canConclude).toBe(false);
  b.mobs.length = 0;
  o.update(116);
  station(b);
  o.update(136);
  expect(o.complete).toBe(true);
  expect(b.canConclude).toBe(true);
});

it('keeps replacing routed attackers after the scheduled waves until the objective ends', () => {
  const b = battle('rivoli');
  b.begin();
  const orders = b.orders!;
  b.wave = b.plan.waveCounts.length;
  for (let cycle = 0; cycle < 8; cycle++) {
    for (const enemy of b.mobs) if (enemy.troop) enemy.troop.unit.retreat = true;
    const before = b.mobs.length;
    b.time += 25;
    b['sectorAttack']();
    expect(b.mobs.length).toBeGreaterThan(before);
  }
  expect(orders.complete).toBe(false);
  expect(b.canConclude).toBe(false);
  for (const enemy of b.mobs) enemy.health = 0;
  station(b);
  orders.update(121);
  station(b);
  orders.update(136);
  expect(orders.complete).toBe(true);
  const after = b.mobs.length;
  b.time += 30;
  b['sectorAttack']();
  expect(b.mobs.length).toBe(after);
});
