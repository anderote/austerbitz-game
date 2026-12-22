import { describe, it, expect, vi } from 'vitest';
import { formColumns } from './columns';
import { Battle, STEP, companyFigures, steadiness } from './battle';
import { newGrand, nextDay, validate } from './regiment';
import { dist2 } from './world';
import { colourRange, freeRunners } from './colour-party';
import { promotionSchedule } from './growth';

function field(rain = false) {
  const c = newGrand(7712),
    b = new Battle(c);
  if (rain) b.plan.weather = 'Rain';
  b.begin();
  // Keep the real campaign systems but delay the enemy for these exercises.
  b['spawns'].length = 0;
  b.countdown = 200;
  const d = b.duty!;
  return { b, d, c, s: b.squads[1], air: d.air };
}
describe('Field service', () => {
  it.each(['flag', 'supplies'])('checks for a swarm before a %s run, then commits until pickup', (item) => {
    const { b, d, s } = field();
    const at = { x: s.at.x, z: Math.min(...s.men.map(p => p.z)) - 6 };
    const drop = item === 'flag' ? d.standard(at, 48)! : d.drop(at, 'Supplies', true);
    const before = d.supplies;
    for (const q of b.squads) b.setFire(q.id, 'hold');
    const gather = () => Array.from({ length: 9 }, (_, i) => {
      const m = b.revenant(at, 'lost', 0);
      Object.assign(m, { x: at.x + i % 4 - 1, z: at.z - 5, attack: 100, speed: 0 });
      return m;
    });
    const crowd = gather();
    b.step(.5);
    expect(b.squads.some(q => q.parties?.length)).toBe(false);
    for (const m of crowd.slice(2)) m.health = 0;
    b.step(.5);
    const party = s.parties!.find(q => q.drop === drop)!;
    const runner = party.runner;
    const distance = dist2(runner, at);
    gather();
    b.step(.6);
    expect(b.rescueRoutes.swarmed(at)).toBe(true);
    expect(s.parties?.find(q => q.drop === drop)?.runner).toBe(runner);
    expect(dist2(runner, at)).toBeLessThan(distance);
    b.step(7);
    expect(d.drops).not.toContain(drop);
    expect(s.parties).toHaveLength(0);
    if (item === 'flag') expect(d.carryingPrize(runner)).toBe(true);
    else expect(d.supplies - before).toBe(drop.supplies);
  });
  it('splits five soldiers across a flag and stores and collects the remaining crate once a runner frees up', () => {
    const { b, d, s } = field();
    const z = Math.min(...s.men.map(p => p.z)) - 2;
    const flag = d.standard({ x: s.at.x, z }, 89)!;
    const before = d.supplies;
    for (const dx of [-4, -2, 2, 4, 5.5]) d.drop({ x: s.at.x + dx, z }, 'Stores', true);
    b.step(0.3);
    const parties = s.parties!;
    expect(parties).toHaveLength(5);
    expect(new Set(parties.map(t => t.runner)).size).toBe(5);
    expect(new Set(parties.map(t => t.drop)).size).toBe(5);
    expect(parties.some(t => t.drop === flag)).toBe(true);
    expect(freeRunners(s)).toBe(0);
    const runners = parties.map(t => t.runner);
    b.step(15);
    expect(d.prizes.size).toBe(1);
    expect(d.recovered).toBe(5);
    expect(d.supplies - before).toBe(10);
    expect(d.drops).toHaveLength(0);
    expect(s.parties).toHaveLength(0);
    for (const q of runners) expect(dist2(q, q.goal)).toBeLessThan(0.2);
  });
  it.each([[30, 3], [60, 4], [120, 5]])('limits a company of %i to %i simultaneous runners', (size, limit) => {
    const { b, d, s } = field();
    s.men.length = size;
    const front = s.men.filter(p => p.man.role === 'private').sort((a, b) => a.z - b.z)[0];
    b.friends.update(s.men);
    for (let i = 0; i < 6; i++) d.drop({ x: front.x + i * 0.25, z: front.z - 4 }, 'Stores', true);
    d['salvage'](0.25);
    expect(s.parties).toHaveLength(limit);
    s.routing = 1;
    d['salvage'](0.25);
    expect(s.parties).toHaveLength(0);
  });
  it.each([[6, 0], [14, 1], [19, 2]])('sends a party for a standard %im away', (distance, count) => {
    const { b, d, s } = field();
    const front = Math.min(...s.men.map(p => p.z));
    const flag = d.standard({ x: s.at.x, z: front - distance }, 77)!;
    b.step(0.3);
    const party = s.parties![0];
    expect(party.escorts).toHaveLength(count);
    if (count !== 2) return;
    for (let i = 0; i < 360 && !flag.held; i++) b.step(STEP);
    b.step(0.8);
    expect(flag.held).toBeGreaterThan(0);
    for (const { man, post } of party.escorts) expect(dist2(man, post)).toBeLessThan(0.2);
    const backup = party.escorts[0].man;
    b['hurtMan'](party.runner, 1e4);
    expect(s.parties?.[0]?.runner === backup).toBe(true);
    b.step(20);
    expect(d.carryingPrize(backup)).toBe(true);
    expect(d.prizes.size).toBe(1);
    expect(s.parties?.[0]).toBeUndefined();
    expect(dist2(backup, backup.goal)).toBeLessThan(0.2);
  });
  it('keeps ordinary marches sustainable while rewarding rests after running', () => {
    const { b, s, air } = field();
    const tick = (seconds: number) => {
      for (let i = 0; i < seconds * 4; i++) {
        b.time += 0.25;
        s.kit.update(b, s, air, 0.25);
      }
    };
    s.order = { ...s.order, run: false };
    s.marching = s.men.length;
    tick(60);
    expect(s.kit.fatigue).toBeLessThan(30);
    expect(s.kit.cohesion).toBeGreaterThan(70);
    const afterWalk = s.kit.fatigue;
    s.order.run = true;
    tick(20);
    expect(s.kit.fatigue - afterWalk).toBeGreaterThan(30);
    expect(s.kit.fatigue).toBeLessThan(78);
    s.marching = 0;
    tick(24);
    expect(s.kit.fatigue).toBeLessThan(25);
  });
  it('cuts off an empty line, resupplies with a moving cart and returns it to camp', () => {
    const { b, d, s } = field();
    s.kit.ammo = 0;
    const n = d.loads;
    b.step(0.32);
    expect(s.ready).toBe(0);
    expect(d.carts).toHaveLength(1);
    expect(d.loads).toBe(n - 1);
    const start = { ...d.carts[0].ride };
    b.step(0.71);
    expect(dist2(start, d.carts[0].ride)).toBeGreaterThan(4);
    expect(d.travelling(s.id)).toBeDefined();
    b.step(24);
    expect(s.kit.ammo).toBe(s.kit.max);
    expect(d.delivered).toBe(1);
    expect(d.carts).toHaveLength(0);
    expect(s.ready).toBeGreaterThan(0);
    expect(s.ready).toBe(s.men.filter((p) => p.ranged && !p.rearRank).length);
  });
  it.each(['standard', 'supplies'])('sends one soldier for %s while the rest march on', item => {
    const { b, d } = field();
    const s = b.squads[1];
    b.move(s.id, { ...s.order, z: s.order.z - 24 });
    b.step(0.5);
    const lead = s.men.filter(p => p.man.role === 'private' && p.moving)
      .sort((a, q) => dist2(a, s.at) - dist2(q, s.at))[0];
    const spot = { x: lead.x + 1, z: lead.z - 4 };
    const flag = item === 'standard' ? d.standard(spot, 15)! : d.drop(spot, 'Supplies', true);
    b.step(0.25);
    const runner = b.squads.find(q => q.parties?.some(t => t.drop === flag))!.parties![0].runner;
    expect(runner.man.company).toBe(s.id);
    expect(s.men.some(p => p !== runner && p.moving)).toBe(true);
    b.step(8);
    if (item === 'standard') expect(d.carryingPrize(runner)).toBe(true);
    else expect(d.recovered).toBe(1);
    expect(s.parties?.[0]).toBeUndefined();
  });
  it('resets an uncovered pickup and ignores routing troops', () => {
    const { b, d, s } = field(),
      p = s.men.find(m => m.man.role === 'private')!;
    const flag = d.standard(p, 21)!;
    p.moving = false;
    b.time += 3;
    b.friends.update([p]);
    d['salvage'](3);
    expect(flag.held).toBe(3);
    b.friends.update([]);
    d['salvage'](0.25);
    expect(flag.held).toBe(0);
    b.friends.update([p]);
    s.routing = 6;
    b.time += 4;
    d['salvage'](4);
    expect(d.prizes.size).toBe(0);
    s.routing = 0;
    d['salvage'](1);
    expect(flag.held).toBe(1);
  });
  it('takes a priority request first and makes lost loads recoverable', () => {
    const { b, d, s, c } = field();
    b.squads[2].kit.ammo = 0;
    s.kit.ammo -= 250;
    expect(d.request(s.id)).toBe(true);
    b.step(0.32);
    const cart = d.travelling(s.id)!;
    expect(cart).toBeDefined();
    const prior = d.teams;
    cart.health = 0;
    b.step(STEP);
    expect(d.teams).toBe(prior - 1);
    expect(d.drops).toHaveLength(1);
    c.baggage!.condition.wagons = 0;
    expect(d.request(s.id)).toBe(false);
    d.drop(s.men[0], 'Lost chest', true);
    b.step(0.17);
    expect(d.recovered).toBe(0);
    b.step(0.8);
    expect(d.recovered).toBe(1);
    expect(s.kit.ammo).toBe(s.kit.max);
    b.withdraw();
    expect(b.report?.duty?.salvaged).toBe(1);
    expect(validate(c)).toBe(true);
    b.report!.duty!.lost = -1;
    expect(validate(c)).toBe(false);
  });
  it('exchanges an exhausted line only on request and gives manual orders priority', () => {
    const { b, s, d } = field(),
      other = b.squads[4];
    const front = { ...s.order },
      rear = { ...other.order };
    s.kit.fatigue = 99;
    b.step(0.32);
    expect(d.reliefs).toBe(0);
    expect(d.reserve(other.id)).toBe(true);
    b.step(1.5);
    expect(d.reliefs).toBe(1);
    expect(s.order.x).toBe(rear.x);
    expect(other.order.x).toBe(front.x);
    expect(s.kit.reserve).toBe(true);
    expect(other.kit.reserve).toBe(false);
    expect(b.halt(s.id)).toBe(true);
    expect(s.kit.reserve).toBe(false);
    d.reserve(s.id);
    expect(b.move(s.id, front)).toBe(true);
    expect(s.kit.reserve).toBe(false);
    // A failed route or ineligible recipient cannot move only half of a relief.
    const previous = { ...s.order };
    expect(
      b.moveGroup(
        [
          { id: s.id, to: rear },
          { id: 98, to: front },
        ],
        false,
        false,
        true,
      ),
    ).toBe(0);
    expect(s.order).toEqual(previous);
  });
  it('drifts smoke downwind and records wet ground where feet actually cross', () => {
    const { s, b, air } = field(true),
      p = s.men[0],
      q = { x: p.x, z: p.z - 22 };
    const clear = air.lane(p, q, s.id + 1);
    air.cloud(p, true);
    expect(air.lane(p, q, s.id + 1)).toBeGreaterThan(clear);
    const cell = air.cell(p.x, p.z);
    air.pulse(0.25);
    expect(air.smoke[cell + Math.sign(air.wind)]).toBeGreaterThan(0);
    expect(air.density(p)).toBeLessThan(1.6);
    const dry = air.stride(p, true);
    p.moving = true;
    for (let i = 0; i < 55; i++) air.pulse(0.25);
    expect(air.stride(p, true)).toBeLessThan(dry);
    expect(air.stride(p, true)).toBeLessThan(air.stride(p));
    expect(air.density(p)).toBeLessThan(0.05);
    expect(b.plan.weather).toBe('Rain');
  });
  it('distinguishes a dense intervening formation, its own line and an elevated trajectory', () => {
    const { air, b, s } = field();
    const p = s.men[0];
    p.x = 0;
    p.z = 0;
    const q = { x: 0, z: -16 };
    for (const [i, m] of b.squads[2].men.entries()) {
      m.x = ((i % 5) - 2) * 0.68;
      m.z = -6 - (Math.floor(i / 5) % 6) * 0.65;
    }
    air.pulse(0.25);
    expect(air.lane(p, q, s.id + 1)).toBe(-1);
    expect(air.lane(p, q, 3)).not.toBe(-1);
    p.lift = 12;
    expect(air.lane(p, q, s.id + 1)).not.toBe(-1);
  });
  it('applies directional shock, protects a square, and lets exhausted companies rest', () => {
    const { s, b } = field();
    const hit = (angle: number) => {
      s.kit.cohesion = 100;
      return s.kit.hit(s, angle + s.order.angle, true);
    };
    const front = hit(Math.PI),
      side = hit(Math.PI / 2),
      rear = hit(0);
    expect(rear).toBeGreaterThan(side);
    expect(side).toBeGreaterThan(front);
    s.formation = 'square';
    expect(hit(0)).toBeCloseTo(front);
    s.kit.fatigue = 86;
    expect(s.kit.cycle).toBeGreaterThan(1);
    b.step(14);
    expect(s.kit.fatigue).toBeLessThan(80);
    expect(s.kit.cohesion).toBeCloseTo(100);
  });
});
it('locks a victory for thirty seconds to collect supplies and colours before settling once', () => {
  const { b, s, d, c } = field();
  b['secureField']();
  const p = s.men[2];
  d.drop(p, 'Crate', true, 3);
  d.standard(p, 7);
  b.step(1);
  expect(b.victorySeconds).toBe(29);
  expect(b.withdraw()).toBe(false);
  expect(d.recovered).toBe(1);
  b.step(28.9);
  expect(d.citations.colours).toHaveLength(1);
  expect(b.report).toBeUndefined();
  expect(b.mobs).toHaveLength(0);
  expect(b.victorySeconds).toBe(1);
  b.step(0.1);
  expect(b.report?.outcome).toBe('held');
  expect(b.report?.duty?.salvaged).toBe(1);
  expect(b.report?.citations?.colours).toHaveLength(1);
  expect(b.conclude()).toBe(false);
  expect(validate(c)).toBe(true);
  const back = JSON.parse(JSON.stringify(c));
  expect(nextDay(back)).toBe(true);
  const award = new Battle(back).squads[s.id];
  expect(award.keptColours).toBe(1);
  expect(award.heldColours).toBe(0);
  expect(award.men.some(p => p.prize)).toBe(false);
  back.history[0].citations.colours[0].exchanged = true;
  expect(new Battle(back).squads[s.id].keptColours).toBe(0);
});

describe('Volunteer colour parties', () => {
  it('allows one standard per soldier and stacks only the colours still held by this company', () => {
    const { b, s, d } = field();
    const bearer = s.men.find(m => m.man.role === 'bearer')!;
    const [first, second, other] = s.men.filter(m => m.man.role === 'private' && m.ranged);
    const at = { x: bearer.x, z: bearer.z };
    for (const p of [first, second, bearer]) Object.assign(p, at, { moving: false });
    const collect = (p: typeof first) => {
      b.friends.update([p]);
      b.time += 5;
      d['salvage'](4);
    };
    d.standard(at, 50);
    d.standard(at, 51);
    collect(bearer);
    expect(d.prizes.size).toBe(0);
    const figures = (p: typeof first) => companyFigures(b, { ...s, men: [p] });
    const harm = () => {
      const hp = first.hp;
      b['hurtMan'](first, 0.01);
      return hp - first.hp;
    };
    const normal = harm();
    const base = figures(first), plain = figures(other), spirit = steadiness(s);
    collect(first);
    collect(first);
    expect(s.heldColours).toBe(1);
    expect(d.drops).toHaveLength(1);
    collect(second);
    expect(s.heldColours).toBe(2);
    expect(new Set(d.prizes.values()).size).toBe(2);
    expect(figures(other).damage).toBeCloseTo(plain.damage * 1.06);
    expect(figures(other).melee).toBeCloseTo(plain.melee * 1.06);
    expect(figures(first).damage).toBeCloseTo(base.damage * 1.06 * 2.5);
    expect(figures(first).melee).toBeCloseTo(base.melee * 1.06 * 2.5);
    expect(figures(first).aim - base.aim).toBeCloseTo(25);
    expect(harm()).toBeCloseTo(normal * 0.5, 7);
    expect(steadiness(s)).toBeCloseTo(spirit + .5);
    first.hp = 0;
    d.settle();
    expect(s.heldColours).toBe(1);
    expect(d.carryingPrize(first)).toBe(false);
    expect(steadiness(s)).toBeCloseTo(spirit + .25);
    s.routing = 1;
    d.settle();
    expect(s.heldColours).toBe(0);
    expect(d.carryingPrize(second)).toBe(false);
    expect(steadiness(s)).toBeCloseTo(spirit);
  });
  it('speeds up the reload of the carrier only, including a reload in progress', () => {
    const { b, s, d } = field();
    const [one, two] = s.men.filter(p => p.ranged && p.man.role === 'private');
    d.standard(one, 88);
    b.friends.update([one]);
    b.time += 5;
    d['salvage'](4);
    one.recovery = two.recovery = 6;
    b.step(STEP);
    expect(6 - one.recovery).toBeCloseTo((6 - two.recovery) * 1.5, 6);
    expect(one.recovery).toBeLessThan(two.recovery);
  });
  it('sends a single private from a stationary line and brings the prize back to his slot', () => {
    const { b, d, s } = field();
    const front = s.men.reduce((a, p) => (a.z < p.z ? a : p));
    // A line between volleys is still able to spare a man.
    for (const p of b.men) p.recovery = 8;
    const flag = d.standard({ x: s.at.x, z: front.z - 11 }, 77)!;
    b.step(0.3);
    const volunteers = b.squads.filter((q) => q.parties?.some(t => t.drop === flag));
    expect(volunteers).toHaveLength(1);
    const party = volunteers[0],
      runner = party.parties![0].runner;
    const home = { ...runner.goal };
    expect(runner.man.role).toBe('private');
    b.step(2.5);
    expect(dist2(runner, home)).toBeGreaterThan(5);
    expect(d.prizes.size).toBe(0);
    b.step(9);
    expect(d.carryingPrize(runner)).toBe(true);
    expect(party.parties?.[0]).toBeUndefined();
    expect(dist2(runner, home)).toBeLessThan(0.1);
    expect(runner.goal).toMatchObject(home);
  });
  it('extends the run with level but requires contact with only the assigned flag', () => {
    const { b, d, s, c } = field();
    const man = s.men.find((p) => p.man.role === 'private')!;
    const home = { x: man.x, z: man.z };
    const flag = d.standard({ x: home.x, z: home.z - 25 }, 90)!;
    b.friends.update([man]);
    b.time = 1;
    s.merit = 0;
    d['salvage'](0.25);
    expect(colourRange(b, s)).toBe(22);
    expect(s.parties?.[0]).toBeUndefined();
    s.merit = promotionSchedule(c.companies[s.id])[10];
    expect(colourRange(b, s)).toBe(26);
    d['salvage'](0.25);
    expect(s.parties?.[0]?.drop).toBe(flag);
    const other = d.standard({ x: flag.x + 0.2, z: flag.z }, 91)!;
    man.x = flag.x;
    man.z = flag.z + 2;
    b.friends.update([man]);
    b.time += 5;
    d['salvage'](5);
    expect([flag.held, other.held]).toEqual([0, 0]);
    man.z = flag.z;
    b.friends.update([man]);
    b.time += 3.75;
    d['salvage'](3.75);
    expect([flag.held, other.held]).toEqual([3.75, 0]);
    b.time += 0.25;
    d['salvage'](0.25);
    expect(d.drops).toEqual([other]);
    expect(d.carryingPrize(man)).toBe(true);
    s.merit = promotionSchedule(c.companies[s.id])[40];
    expect(colourRange(b, s)).toBe(32);
  });
  it('sends a volunteer for loose stores once the field is secure', () => {
    const { b, d, s } = field();
    const front = s.men.reduce((a, p) => (a.z < p.z ? a : p));
    const crate = d.drop({ x: s.at.x, z: front.z - 11 }, 'Provisions', true);
    b.step(0.3);
    expect(b.squads.some((q) => !!q.parties?.length)).toBe(false);
    b['secureField']();
    b.step(0.3);
    expect(b.squads.filter((q) => q.parties?.some(t => t.drop === crate))).toHaveLength(1);
    b.step(6);
    expect(d.recovered).toBe(1);
    expect(b.squads.some((q) => !!q.parties?.length)).toBe(false);
  });
  it('sends a runner to contested colours and holds both claims until one side leaves', () => {
    const { b, d, s } = field();
    const p = s.men.find(p => p.man.role === 'private')!;
    const slot = formColumns(b.map, 1, 4, 1, 120).find(d => d.troop.role === 'line')!;
    b['spawn']({ ...slot, kind: 'lost', x: p.x, z: p.z - 8 });
    const enemy = b.mobs.at(-1)!;
    const drop = d.standard(enemy, 76, false, 'foot', 1, enemy.troop!.unit.rival)!;
    b.time = drop.at + 2;
    b.hostiles.update([enemy]);
    b.friends.update([p]);
    d['salvage'](0.25);
    expect(s.parties?.[0]?.runner).toBe(p);
    expect(s.parties?.[0]?.escorts).toHaveLength(2);
    p.z = drop.z + 1;
    b.friends.update([p]);
    d['salvage'](5);
    expect(s.parties?.[0]?.runner).toBe(p);
    expect(d.seek(enemy)).toBe(drop);
    expect(drop.contested).toBe(true);
    expect(d.recaptured.size + d.prizes.size).toBe(0);
    b.hostiles.update([]);
    b.time += 5;
    p.z = drop.z;
    b.friends.update([p]);
    d['salvage'](4);
    expect(d.prizes.size).toBe(1);
    expect(s.parties?.[0]).toBeUndefined();
  });
  it('never sends a routing party, across blocked ground or after supplies mid-fight', () => {
    const { b, d, s } = field();
    const p = s.men.find((p) => p.man.role === 'private')!;
    b.friends.update([p]);
    const at = { x: p.x, z: p.z - 9 };
    d.drop(at, 'Baggage');
    d['salvage'](0.25);
    expect(s.parties?.[0]).toBeUndefined();
    const f = d.standard(at, 80)!;
    s.routing = 3;
    d['salvage'](0.25);
    expect(s.parties?.[0]).toBeUndefined();
    s.routing = 0;
    const wall = vi.spyOn(b.roads, 'clear').mockReturnValue(false);
    d['salvage'](0.25);
    expect(s.parties?.[0]).toBeUndefined();
    wall.mockRestore();
    d['salvage'](0.25);
    expect(s.parties?.[0]?.drop).toBe(f);
    b.halt(s.id);
    expect(s.parties?.[0]).toBeUndefined();
  });
});
