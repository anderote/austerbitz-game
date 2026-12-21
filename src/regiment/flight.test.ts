import { march } from './maneuver';
import { describe, it, expect } from 'vitest';
import { Battle, STEP, Mob } from './battle';
import { newCampaign, newGrand, validate } from './regiment';
import { advance, launch } from './flight';
import { sampleRate, samples, takes, Cue, position } from './samples';
import { initialOrders, slot } from './world';

function creature(id: number, x: number, z: number): Mob {
  return {
    id,
    kind: 'lost',
    x,
    z,
    vx: 0,
    vz: 0,
    claims: 0,
    health: 35,
    max: 35,
    speed: 0,
    face: 0,
    step: 0,
    goalX: x,
    attack: 0,
    hit: 0,
    stun: 0,
    contact: false,
    drift: 0,
    frenzy: false,
  };
}
function encounter() {
  const c = newCampaign(37);
  const b = new Battle(c);
  b.plan.waveCounts[0] = 0;
  b.begin();
  const s = b.squads[1];
  for (const unit of b.squads) if (unit !== s) b.setFire(unit.id, 'hold');
  b.mobs.push(creature(801, -10, -7), creature(802, -5, -7), creature(803, -2, -8));
  return { b, s, c };
}
describe('Individual firing', () => {
  it.each(['free', 'volley'] as const)('fires outward on all four faces in %s mode', (mode) => {
    // Leave an interior even when the three outer ranks on every face fire.
    const b = new Battle(newGrand(37));
    b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
    b.begin();
    const s = b.squads[1];
    for (const unit of b.squads) b.setFire(unit.id, unit === s ? mode : 'hold');
    s.order = { x: 0, z: 0, files: 11, angle: 0 };
    s.at = { x: 0, z: 0 };
    s.men.forEach((p, i) => Object.assign(p, (p.goal = slot(s.order, i, s.men.length)), { path: [] }));
    for (const [i, [dx, dz]] of [
      [0, -14],
      [0, 14],
      [-14, 0],
      [14, 0],
    ].entries()) {
      b.mobs.push(creature(820 + i, s.at.x + dx, s.at.z + dz));
    }
    b.step(1.4);
    expect(s.threats).toBe(15);
    for (const edge of [1, 2, 4, 8])
      expect(s.men.some((p) => p.fireEdges === edge && p.attacks > 0)).toBe(true);
    expect(s.men.some((p) => p.ranged && !p.fireEdges)).toBe(true);
    expect(s.men.every((p) => p.fireEdges || !p.attacks)).toBe(true);
  });
  it.each([false, true])('fires and reloads on the march with bayonets fixed = %s', (fixed) => {
    const { b, s } = encounter();
    if (fixed) b.toggleMelee([s.id]);
    const duration = fixed ? 1.2 : 1;
    b.step(0.33);
    const p = s.men.find((m) => m.ranged && !!m.target)!;
    p.recovery = 1.25;
    for (const man of s.men) man.goal = { x: man.x, z: man.z + 10 };
    const then = b.time;
    b.step(0.75);
    expect(s.marching).toBeGreaterThan(0);
    expect(s.firing + s.shots).toBeGreaterThan(0);
    expect(p.recovery).toBeCloseTo(1.25 - ((b.time - then) * march.reload) / duration, 4);
    expect(b.halt(s.id)).toBe(true);
    const before = p.recovery;
    b.step(0.4);
    expect(p.recovery).toBeLessThan(before - 0.35 / duration);
    b.step(2);
    expect(s.shots).toBeGreaterThan(0);
  });
  it('applies the rally and surge reload bonuses only to stationary, formed files', () => {
    const { b, s } = encounter();
    const [runner, formed, returning] = s.men.filter((m) => m.ranged);
    runner.goal = { x: runner.x, z: runner.z + 14 };
    for (const p of [runner, formed, returning]) p.recovery = 4;
    returning.settle = 0.8;
    expect(b.soundRally()).toBe(true);
    expect([runner.recovery, formed.recovery, returning.recovery]).toEqual([4, 0.35, 4]);
    b.step(0.125);
    expect(runner.moving).toBe(true);
    expect(b.focus(s.id)).toBe(true);
    expect(runner.recovery).toBeCloseTo(4 - b.time * march.reload, 4);
    expect(returning.recovery).toBeCloseTo(3.875);
    expect(formed.recovery).toBe(0);
    b.step(1);
    expect(runner.attacks).toBe(0);
    expect(runner.recovery).toBeCloseTo(4 - b.time * march.reload, 4);
    expect(s.shots).toBeGreaterThan(0);
  });
  it('lets the stationary files fire while the rest continue moving', () => {
    const { b, s, c } = encounter();
    c.companies[s.id].training = { points: { accuracy: 20, rank: 20 }, perks: [] };
    const line = s.men.filter((p) => p.ranged);
    const movers = line.filter((_, i) => i % 2 === 0);
    for (const p of movers) p.goal = { x: p.x, z: p.z - 14 };
    b.step(1.1);
    expect(s.shots).toBeGreaterThan(0);
    expect(movers.every((p) => p.moving)).toBe(true);
    expect(movers.some((p) => p.aim > 0 || p.attacks > 0)).toBe(true);
    expect(movers.reduce((n, p) => n + p.attacks, 0)).toBeLessThan(s.shots / 2);
  });
  it('retains the long moving aim time even with a volley and Surge', () => {
    const { b, s, c } = encounter();
    c.companies[s.id].training = { points: {}, perks: ['watch', 'drill', 'pursuit', 'volley'] };
    for (const p of s.men) p.goal = { x: p.x, z: p.z + 12 };
    b.setFire(s.id, 'volley');
    b.step(0.42);
    expect(b.focus(s.id)).toBe(true);
    b.step(0.5);
    expect(s.shots).toBe(0);
    expect(s.men[0].settle).toBeLessThan(0.6);
    b.halt(s.id);
    b.step(1.6);
    expect(s.shots).toBeGreaterThan(0);
  });
  it('turns towards separate targets, settles before firing and deals damage only on arrival', () => {
    const { b, s } = encounter();
    b.step(0.31);
    const aiming = s.men.filter((p) => p.target);
    expect(aiming.length).toBeGreaterThan(5);
    expect(new Set(aiming.map((p) => p.target)).size).toBeGreaterThan(1);
    expect(new Set(aiming.map((p) => p.aim)).size).toBeGreaterThan(2);
    expect(s.shots).toBe(0);
    expect(s.men.filter((p) => !p.ranged).every((p) => !p.target)).toBe(true);
    b.step(0.28);
    expect(s.shots).toBeGreaterThan(0);
    expect(s.shots).toBeLessThan(aiming.length);
    expect(b.projectiles.length).toBe(s.shots);
    expect(s.hits).toBe(0);
    expect(b.mobs.every((z) => z.health === z.max)).toBe(true);
    b.step(0.75);
    expect(s.hits).toBeGreaterThan(0);
    expect(b.mobs.some((z) => z.health < z.max)).toBe(true);
    expect(b.projectiles).toHaveLength(0);
    expect(b.mobs.every((z) => z.claims === 0)).toBe(true);
    expect(new Set(aiming.map((p) => p.recovery)).size).toBeGreaterThan(4);
    expect(s.men.reduce((sum, p) => sum + p.hits, 0)).toBe(s.hits);
    expect(s.men.reduce((sum, p) => sum + p.attacks, 0)).toBe(s.shots);
  });
  it('commits the shot to the world, can miss a moving target and can intercept a nearer one', () => {
    const b = new Battle(newCampaign(9));
    const owner = b.squads[0].men[0];
    Object.assign(owner, { x: 0, z: 4, face: 0 });
    const target = creature(31, 0.23, -7);
    const shot = launch(0, owner, target, 1, 1, () => 0.5);
    const end = { ...shot.end };
    const free = structuredClone(shot);
    const hit = structuredClone(shot);
    target.x += 8;
    expect(advance(shot, shot.duration, 0, [target])).toBeUndefined();
    expect(shot.end).toEqual(end);
    expect(shot.t).toBe(1);
    const first = creature(32, 0.23, -1);
    const behind = creature(33, 0.23, -4);
    expect(advance(hit, hit.duration, 0, [behind, first, target])).toBe(first);
    expect(hit.z).toBeCloseTo(-1 + 0.58);
    first.health = 0;
    expect(advance(free, free.duration, 0, [first, behind])).toBe(behind);
  });
  it('checks entry surfaces in travel order and can stop on a ridge before a target', () => {
    const b = new Battle(newCampaign(85));
    const p = b.squads[0].men[6];
    Object.assign(p, { x: 0, z: 4, face: 0 });
    const close = creature(50, 0.23, -1);
    const large = creature(51, 0.23, -1.5);
    large.kind = 'marshal';
    const shot = launch(0, p, close, 1, 1, () => 0.5);
    expect(advance(shot, 1, 0, [large, close])).toBe(close);
    const behind = creature(52, -18, -17);
    Object.assign(p, { x: -18.23, z: 4 });
    const ridge = launch(0, p, behind, 1, 1, () => 0.5);
    expect(advance(ridge, 1, 0, [behind])).toBeUndefined();
    expect(ridge.t).toBe(1);
    expect(ridge.z).toBeGreaterThan(-8);
  });
  it('can hold fire, prioritise a creature and clear priority when it falls', () => {
    const { b, s } = encounter();
    b.step(0.2);
    expect(s.men.some((p) => p.aim > 0)).toBe(true);
    b.setFire(s.id, 'hold');
    b.step(2);
    expect(s.shots).toEqual(0);
    expect(b.mobs.every((z) => !z.claims)).toBe(true);
    const marked = b.mobs[1];
    expect(b.mark(s.id, marked)).toBe(true);
    expect(s.fireMode).toBe('free');
    b.step(0.21);
    expect(s.men.filter((p) => p.ranged && !p.rearRank).every((p) => p.target === marked)).toBe(true);
    marked.health = 0;
    b.step(3 * STEP);
    expect(s.marked).toBeUndefined();
    expect(s.men.every((p) => p.target !== marked)).toBe(true);
    expect(b.mark(s.id, marked)).toBe(false);
  });
  it.each([
    ['leaders', 'captain'],
    ['leaders', 'marshal'],
    ['heavy', 'brute'],
    ['heavy', 'hollow'],
    ['fast', 'runner'],
  ] as const)('distributes %s priority to %s without overriding a manual mark', (rule, kind) => {
    const { b, s } = encounter();
    const picked = b.mobs[2];
    picked.kind = kind;
    picked.health = picked.max = 3;
    expect(b.prioritize(s.id, rule)).toBe(true);
    b.step(0.18);
    expect(s.men.filter((p) => p.target === picked)).toHaveLength(3);
    expect(s.men.some((p) => p.target && p.target !== picked)).toBe(true);
    const manual = b.mobs[0];
    b.mark(s.id, manual);
    b.step(0.16);
    expect(s.men.filter((p) => p.ranged && !p.rearRank).every((p) => p.target === manual)).toBe(true);
    b.prioritize(s.id, 'nearest');
    expect(s.marked).toBe(manual);
    expect(s.men.filter((p) => p.ranged && !p.rearRank).every((p) => p.target === manual)).toBe(true);
  });
  it('keeps the camp target order through a save and treats a night order as temporary', () => {
    const c = newCampaign(39),
      b = new Battle(c);
    expect(b.prioritize(2, 'leaders')).toBe(true);
    const copy = JSON.parse(JSON.stringify(c));
    expect(validate(copy)).toBe(true);
    const next = new Battle(copy);
    expect(next.squads[2].priority).toBe('leaders');
    next.begin();
    next.prioritize(2, 'fast');
    expect(next.squads[2].priority).toBe('fast');
    expect(copy.companies[2].priority).toBe('leaders');
    copy.companies[2].priority = 'unknown';
    expect(validate(copy)).toBe(false);
  });
  it('waits for the line on volley orders and lets a surge interrupt recovery', () => {
    const { b, s } = encounter();
    b.setFire(s.id, 'volley');
    for (const p of s.men.slice(0, 28)) p.recovery = 4;
    s.ready = 0;
    b.step(0.76);
    expect(s.shots).toBe(0);
    expect(b.focus(s.id)).toBe(true);
    b.step(0.78);
    // A musician or officer in the first row leaves the next musket exposed.
    const exposed = Array.from(
      { length: s.order.files },
      (_, file) => s.men.find((p, index) => p.ranged && index % s.order.files === file)!,
    );
    expect(exposed.some((p) => s.men.indexOf(p) >= s.order.files)).toBe(true);
    expect(exposed.length).toBe(s.order.files);
    expect(s.shots).toBe(exposed.length);
    expect(exposed.every((p) => p.attacks === 1 && p.recovery > 0)).toBe(true);
    expect(s.men.every((p) => exposed.includes(p) || !p.attacks)).toBe(true);
  });
  it('clears waypoints and priority on halt without persisting a battle order to the camp', () => {
    const { b, s, c } = encounter();
    b.move(s.id, { ...s.order, x: 7 });
    b.move(s.id, { ...s.order, x: 9 }, true);
    b.mark(s.id, b.mobs[0]);
    b.step(0.12);
    expect(s.queue.length).toBe(1);
    expect(b.halt(s.id)).toBe(true);
    expect(s.queue).toHaveLength(0);
    expect(s.marked).toBeUndefined();
    const before = s.men.map((p) => p.x);
    b.step(0.3);
    expect(s.men.map((p) => p.x)).toEqual(before);
    expect(c.companies[s.id].order).toEqual(initialOrders[s.id]);
  });
  it('persists deployment doctrine and reconciles the shot ledger with soldier and company reports', () => {
    const c = newCampaign(5);
    const b = new Battle(c);
    b.setFire(1, 'volley');
    expect(new Battle(c).squads[1].fireMode).toBe('volley');
    b.begin();
    b.setFire(1, 'free');
    b.step(195);
    expect(b.report?.won).toBe(true);
    expect(c.companies[1].fireMode).toBe('volley');
    expect(validate(c)).toBe(true);
    const ledger = b.report!.companies!;
    for (const squad of b.squads) {
      const roster = c.roster.filter((m) => m.company === squad.id);
      expect(ledger[squad.id].shots).toBe(roster.reduce((n, m) => n + m.shots!, 0));
      expect(ledger[squad.id].hits).toBe(roster.reduce((n, m) => n + m.hits!, 0));
    }
    expect(c.roster.some((m) => m.hits! > 1)).toBe(true);
    c.roster[0].hits = c.roster[0].shots! + 1;
    expect(validate(c)).toBe(false);
  });
});

describe('Field sound', () => {
  it('generates distinctive, repeatable takes for every cue at the source sample rate', () => {
    for (const key of Object.keys(takes) as Cue[]) {
      const wave = samples(key, 0);
      expect(wave.length).toBe(Math.ceil(takes[key].duration * sampleRate));
      expect(wave.every((v) => Number.isFinite(v) && Math.abs(v) <= 1)).toBe(true);
      expect(wave.some((v) => Math.abs(v) > 0.028)).toBe(true);
      expect(wave.slice(0, 256)).toEqual(samples(key, 0).slice(0, 256));
      expect(wave.slice(0, 256)).not.toEqual(samples(key, 1).slice(0, 256));
    }
  });
  it('keeps the impact tail short and free of a sustained bass knock', () => {
    for (let i = 0; i < takes.snow.count; i++) {
      const wave = samples('snow', i);
      expect(Math.abs(wave[0])).toBe(0);
      expect(Math.abs(wave.at(-1)!)).toBe(0);
      const rms = Math.sqrt(wave.reduce((sum, x) => sum + x * x, 0) / wave.length);
      expect(rms).toBeLessThan(.02);
    }
  });
  it('pans with camera rotation and fades distant sources', () => {
    const view = { x: 0, z: 0, yaw: 0, width: 60 };
    const left = position({ x: -10, z: 0 }, view);
    const far = position({ x: -45, z: 4 }, view);
    expect(left.pan).toBeLessThan(0);
    expect(far.gain).toBeLessThan(left.gain);
    expect(far.cutoff).toBeLessThan(left.cutoff);
    expect(position({ x: -10, z: 0 }, { ...view, yaw: Math.PI }).pan).toBeCloseTo(-left.pan);
  });
});
