import { describe, it, expect } from 'vitest';
import { Battle, breakingPoint, lineSupport, routThreshold, STEP } from './battle';
import { DrillPair, ValmyDrill } from './drill';
import { mounted } from './units';
import { newGrand, newMarch, validate } from './regiment';
function underFire() {
  const c = newMarch(731);
  const b = new Battle(c),
    s = b.squads[1];
  b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
  b.begin();
  b.countdown = 250;
  s.morale = 85;
  const line = s.men.filter((p) => p.man.role === 'private');
  const lose = (n: number) => {
    for (const p of line.splice(0, n)) b['hurtMan'](p, 1000);
    b.step(STEP);
  };
  return { b, c, s, lose, line };
}
describe('French morale', () => {
  it('keeps a full stationary line through 33 immediate losses at 85 morale, then breaks and physically falls back', () => {
    const { s, b, lose } = underFire();
    expect(lineSupport(s)).toBeCloseTo(0.36);
    lose(33);
    expect(lineSupport(s)).toBeLessThan(0.36);
    expect(s.morale).toBeGreaterThan(breakingPoint);
    expect(s.routing).toBe(0);
    lose(1);
    expect(s.routing).toBeGreaterThan(0);
    const z = s.at.z;
    b.step(0.75);
    expect(s.at.z).toBeGreaterThan(z);
    expect(b.soundRally()).toBe(true);
    expect(s.routing).toBe(0);
    expect(s.morale).toBeGreaterThan(60);
    expect(s.discipline).toEqual({ holding: 34, marching: 0, forming: 0, routed: 0, breaks: 1 });
  });
  it('counts only formed files toward mutual support and caps the benefit at 120', () => {
    const { b, s } = underFire();
    expect(s.men).toHaveLength(120);
    expect(lineSupport({ ...s, men: s.men.concat(s.men.slice(0, 24)) })).toBeCloseTo(0.36);
    expect(lineSupport({ ...s, men: s.men.slice(0, 80) })).toBeCloseTo(0.18);
    expect(lineSupport({ ...s, men: s.men.slice(0, 40) })).toBe(0);
    expect(lineSupport({ ...s, men: s.men.slice(0, 4) })).toBe(0);
    expect(lineSupport({ ...s, forming: 37, marching: 43 })).toBe(0);
    expect(lineSupport({ ...s, routing: 5 })).toBe(0);
    expect(b.move(s.id, { ...s.order, z: s.order.z + 12 })).toBe(true);
    b.step(STEP);
    expect(lineSupport(s)).toBe(0);
    b.halt(s.id);
    expect(lineSupport(s)).toBe(0);
    b.step(1);
    expect(lineSupport(s)).toBeCloseTo(0.36);
  });
  it('breaks on the eleventh loss while marching with the same starting morale', () => {
    const { b, s, lose } = underFire();
    expect(b.move(s.id, { ...s.order, z: s.order.z + 12 })).toBe(true);
    b.step(STEP);
    expect(s.marching).toBe(s.men.length);
    expect(routThreshold(s)).toBeCloseTo(24);
    s.morale = 85;
    lose(10);
    expect(s.routing).toBe(0);
    lose(1);
    expect(s.routing).toBeGreaterThan(0);
  });
  it('holds off a full opposing regiment much more often with a steady line than a charge', () => {
    // Replay the same stretch of Valmy and the same recruits in each pair.
    // Leave both flanks empty so the two companies are the only combatants.
    function skirmish(seed: number, charge: boolean) {
      const b = new ValmyDrill(seed, charge),
        s = b.squads[0];
      expect(s.men.length).toBe(120);
      expect(b.mobs.length).toBe(120);
      expect(b.wings.length).toBe(0);
      expect(b.plan.total).toBe(120);
      b.step(9);
      expect(b.returnFire).toBeGreaterThan(50);
      return { broken: Number(s.discipline.breaks > 0), shots: s.shots, kills: b.kills };
    }
    let held = 0,
      stopped = 0,
      wins = 0;
    for (let seed = 100; seed < 108; seed++) {
      const line = skirmish(seed, false),
        run = skirmish(seed, true);
      held += 1 - line.broken;
      stopped += run.broken;
      expect(run.shots).toBe(0);
      expect(line.shots).toBeGreaterThan(80);
      if (line.kills > run.kills + 15) wins++;
    }
    expect(held).toBeGreaterThanOrEqual(5);
    expect(stopped).toBeGreaterThanOrEqual(7);
    expect(wins).toBeGreaterThanOrEqual(7);
  });
  it('runs timed halt orders on the same simulation tick at every playback speed', () => {
    function play(frame: number, haltAfter: number) {
      const drill = new DrillPair(101, haltAfter);
      while (!drill.complete) drill.advance(frame);
      if (drill.breaks[1] > 0 && drill.breaks[1] <= haltAfter) {
        expect(drill.haltedAt).toBeUndefined();
        expect(drill.missedHalt).toBe(true);
      } else expect(drill.haltedAt).toBe(haltAfter);
      expect(drill.halt()).toBe(false);
      return drill.fields.map((b, i) => [b.time, b.kills, b.squads[0].shots, drill.breaks[i]]);
    }
    const early = play(1 / 60, 0.5);
    expect(early).toEqual(play(0.18, 0.5));
    const late = play(0.13, 1.5);
    expect(early[0]).toEqual(late[0]);
    expect(early[1][2]).toBeGreaterThan(100);
    expect(late).toEqual(play(1 / 60, 1.5));
    expect(late[1][2]).toBeLessThan(early[1][2]);
    const exposed = play(0.13, 3);
    expect(exposed[1][2]).toBe(0);
    expect(exposed[1][3]).toBeGreaterThan(1.5);
    expect(exposed[1][3]).toBeLessThan(3);
    expect(exposed).toEqual(play(1 / 60, 3));
  });
  it('records a casualty in the right phase, counts a rout once and preserves the report through a save', () => {
    const { c, s, b, lose } = underFire();
    lose(1);
    expect(b.move(s.id, { ...s.order, z: s.order.z + 10 })).toBe(true);
    b.step(STEP);
    lose(2);
    expect(b.halt(s.id)).toBe(true);
    b.step(STEP);
    lose(1);
    expect(s.discipline).toEqual({ holding: 1, marching: 2, forming: 1, routed: 0, breaks: 0 });
    s.morale = 0;
    b.step(STEP);
    expect(s.routing).toBeGreaterThan(0);
    b.step(0.8);
    lose(2);
    b.step(1);
    b['finish'](true);
    const copy = JSON.parse(JSON.stringify(c)),
      record = copy.history[0].companies[s.id];
    expect(validate(copy)).toBe(true);
    expect(record.discipline).toEqual({ holding: 1, marching: 2, forming: 1, routed: 2, breaks: 1 });
    expect(record.hurt + record.fallen).toBe(6);
    record.discipline.marching = -1;
    expect(validate(copy)).toBe(false);
    delete record.discipline;
    expect(validate(copy)).toBe(true);
  });
  it('lets shaken survivors rally at the rear without counting another rout until fresh pressure', () => {
    const { s, b, lose } = underFire();
    const home = { ...s.order };
    s.morale = 1;
    b.step(STEP);
    expect(s.routing).toBeGreaterThan(0);
    // The last few incoming hits arrive after morale has already broken.
    lose(9);
    expect(s.morale).toBeLessThan(breakingPoint);
    let ticks = 0;
    while (s.routing && ticks++ < 30 / STEP) b.step(STEP);
    expect(s.routing).toBe(0);
    expect(s.morale).toBeGreaterThan(24);
    expect(s.discipline.breaks).toBe(1);
    expect(s.discipline.routed).toBe(9);
    b.step(20);
    expect(s.marching).toBe(0);
    expect(s.order).not.toEqual(home);
    expect(s.at.z).toBeCloseTo(s.order.z, 0);
    expect(s.discipline.breaks).toBe(1);
    lose(30);
    expect(s.discipline.breaks).toBe(1);
    expect(s.routing).toBe(0);
    expect(s.ralliedUntil).toBeGreaterThan(b.time + 9);
    b.step(s.ralliedUntil! - b.time - 0.13);
    expect(s.discipline.breaks).toBe(1);
    s.morale = 1;
    b.step(0.25);
    expect(s.discipline.breaks).toBe(2);
  });
  it('counts individual stragglers separately and does not count Last stand as a rout', () => {
    const { b, s, c, line } = underFire();
    const runner = line[0];
    runner.goal = { x: runner.x, z: runner.z + 4 };
    b.step(STEP);
    expect(s.marching).toBe(1);
    c.companies[s.id].training = { points: {}, perks: ['rally'] };
    s.morale = 2;
    for (const p of line.slice(0, 2)) b['hurtMan'](p, 1000);
    b.step(STEP);
    expect(s.standUsed).toBe(true);
    expect(s.routing).toBe(0);
    expect(s.discipline).toEqual({ holding: 1, marching: 1, forming: 0, routed: 0, breaks: 0 });
  });
  it('returns to lower risk after a halt, and one late arrival barely affects the company', () => {
    const { b, s } = underFire();
    expect(b.move(s.id, { ...s.order, z: s.order.z + 12 })).toBe(true);
    b.step(STEP);
    expect(b.halt(s.id)).toBe(true);
    b.step(STEP);
    expect(routThreshold(s)).toBeCloseTo(17);
    b.step(1.2);
    expect(routThreshold(s)).toBe(breakingPoint);
    s.men[0].goal = { x: s.men[0].x, z: s.men[0].z + 1 };
    b.step(STEP);
    expect(s.marching).toBe(1);
    expect(routThreshold(s)).toBeLessThan(10.2);
  });
  it('halts both kinds of rider in mid pursuit until a fresh command releases them', () => {
    const c = newGrand(775);
    const b = new Battle(c);
    b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
    b.wings.length = b.allies.length = 0;
    b.begin();
    b.countdown = 300;
    const horse = b.squads.filter((s) => mounted(c.companies[s.id].arm));
    expect(horse).toHaveLength(2);
    for (const s of b.squads) if (!horse.includes(s)) b.setFire(s.id, 'hold');
    for (const s of horse) {
      const front = s.men.reduce((p, q) => (q.z < p.z ? q : p));
      b['spawn']({ kind: 'brute', time: 0, x: front.x, z: front.z - 7, goal: front.x });
      b.mobs.at(-1)!.speed = 0;
      // This exercise measures the halt and release, not the charge kill.
      b.mobs.at(-1)!.health = b.mobs.at(-1)!.max = 500;
    }
    b.step(0.35);
    for (const s of horse) {
      expect(s.men.some((p) => p.pursuit && p.moving)).toBe(true);
      expect(b.halt(s.id)).toBe(true);
      expect(s.fireMode).toBe('hold');
      expect(s.men.some((p) => p.pursuit || p.path.length || p.moving)).toBe(false);
      expect(s.marching).toBe(0);
      expect(s.forming).toBeGreaterThan(0);
    }
    const locations = () => horse.flatMap((s) => s.men.map((p) => [p.x, p.z]));
    const halted = locations();
    b.step(1.3);
    expect(locations()).toEqual(halted);
    for (const s of horse) expect(routThreshold(s)).toBe(breakingPoint);
    expect(b.focus(horse[0].id)).toBe(true);
    expect(b.mark(horse[1].id, b.mobs[1])).toBe(true);
    b.step(0.33);
    for (const s of horse) {
      expect(s.fireMode).toBe('free');
      expect(s.men.some((p) => p.pursuit && p.moving)).toBe(true);
      expect(s.shots).toBe(0);
    }
    expect(b.halt(horse[0].id)).toBe(true);
    expect(b.focus(horse[0].id)).toBe(false);
    expect(horse[0].fireMode).toBe('hold');
    expect(c.companies[horse[0].id].fireMode).not.toBe('hold');
  });
  it('retains the shock of losing a captain', () => {
    const { s, b, lose } = underFire();
    lose(26);
    expect(s.routing).toBe(0);
    b['hurtMan'](s.men.find((p) => p.man.role === 'officer')!, 1000);
    b.step(STEP);
    expect(s.routing).toBeGreaterThan(0);
  });
  it('stacks courage with steadier morale, without making the regiment unbreakable', () => {
    const { s, b, c, lose } = underFire();
    c.companies[s.id].training = { points: { courage: 4 }, perks: [] };
    lose(40);
    expect(s.routing).toBe(0);
    lose(4);
    expect(s.routing).toBeGreaterThan(0);
    expect(b.routed).toBe(0);
  });
});
