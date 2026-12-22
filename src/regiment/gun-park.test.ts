import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { gunSections, formColumns } from './columns';
import { newMarch } from './regiment';
import { command, createArmy, muster } from '../coop/army';
import { arena, dist2, water } from './world';
import { lineLimit, offLimits } from './deployment';

function encounter() {
  const c = newMarch(73);
  c.works = [];
  c.companies[0].order = { x: 0, z: 10, files: 20, angle: 0 };
  c.companies[8].order = { x: -36, z: 20, files: 3, angle: 0 };
  c.roster = c.roster.filter((p) => [0, 6, 8].includes(p.company));
  const b = new Battle(c);
  b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
  b.begin();
  b.countdown = 200;
  for (const s of b.squads) b.setFire(s.id, 'hold');
  const battery = b.squads[8],
    foot = b.squads[0];
  return { b, battery, foot, gun: battery.men[0] };
}
describe('Field guns', () => {
  it('sends different infantrymen through the crossings to three guns inside the arrival strip', () => {
    const { b, foot, battery } = encounter();
    const initial = { ...foot.order };
    const before = b.c.roster.length;
    const guns = battery.men.map((p, i) => {
      Object.assign(p, { x: (i - 1) * 31 + 12, z: arena(b.map).front + 5 });
      b.guns.drop(p);
      return b.guns.at(p)!;
    });
    const men = guns.map((g) => {
      expect(offLimits(b.map, true, g)).toBe(true);
      expect(b.guns.order(foot, g)).toBe(true);
      expect(g.detail!.path.length).toBeGreaterThan(0);
      return g.detail!.runner;
    });
    expect(b.guns.order(foot, guns[0])).toBe(true);
    expect(new Set(men).size).toBe(3);
    expect(guns[0].detail!.runner).toBe(men[0]);
    expect(foot.order).toEqual(initial);
    const rest = foot.men.filter((p) => !men.includes(p)).map((p) => ({ p, x: p.x, z: p.z }));
    for (let i = 0; i < 48; i++) {
      b.step(1);
      for (const p of men) expect(water(p.x, p.z, b.map)).toBe(false);
    }
    expect(b.guns.pieces).toHaveLength(0);
    expect(b.c.roster).toHaveLength(before);
    expect(rest.every((at) => dist2(at.p, at) < 0.01)).toBe(true);
    expect(foot.men.filter((p) => p.gun)).toHaveLength(3);
    for (const [i, p] of men.entries()) {
      expect(p.gun).toBe('twelve');
      expect(p.gunPost).toBeUndefined();
      expect(dist2(p, guns[i])).toBeLessThan(0.01);
      expect(p.z).toBeLessThan(lineLimit(b.map, true));
    }
    expect(b.attackGround(foot.id, { x: 10, z: arena(b.map).front + 35 })).toBe(true);
    b.step(5);
    expect(men.every((p) => p.attacks > 0)).toBe(true);
    expect(b.move(foot.id, { ...initial, z: arena(b.map).front })).toBe(true);
    expect(foot.order.z).toBeGreaterThanOrEqual(lineLimit(b.map, true));
    b.step(16);
    expect(men.every((p) => !offLimits(b.map, true, p) && dist2(p, p.goal) < 0.01)).toBe(true);
  });
  it('keeps parallel orders independent across a casualty, failed order and halt', () => {
    const { b, foot, battery } = encounter();
    const pieces = battery.men.map((p, i) => {
      Object.assign(p, { x: -27 + 26 * i, z: -74 });
      b.guns.drop(p, i === 2);
      return b.guns.at(p)!;
    });
    expect(b.guns.order(foot, pieces[0])).toBe(true);
    expect(b.guns.order(foot, pieces[1])).toBe(true);
    const first = pieces[0].detail!.runner,
      second = pieces[1].detail!.runner;
    expect(b.guns.order(foot, pieces[2])).toBe(false);
    b.step(1);
    b['hurtMan'](first, 1e4);
    expect(pieces[0].detail).toBeUndefined();
    expect(pieces[1].detail!.runner).toBe(second);
    expect(b.guns.order(foot, pieces[0])).toBe(true);
    expect(pieces[0].detail!.runner).not.toBe(first);
    b.step(8);
    const travelled = dist2(second, foot.at);
    expect(travelled).toBeGreaterThan(30 ** 2);
    b.halt(foot.id);
    expect(pieces.every((g) => !g.crew && !g.detail)).toBe(true);
    expect(foot.men.every((p) => !p.gunPost)).toBe(true);
    b.step(20);
    expect(dist2(second, foot.at)).toBeLessThan(14 ** 2);
    expect(foot.men.some((p) => p.gun)).toBe(false);
  });
  it('recovers a fallen gun with an existing volunteer, fires, limbers and loses the same carriage', () => {
    const { b, gun, foot } = encounter();
    const before = b.c.roster.length;
    Object.assign(gun, { x: 0, z: 0 });
    b['hurtMan'](gun, 1e4);
    const piece = b.guns.at(gun)!;
    expect(piece).toMatchObject({ arm: 'twelve', x: 0, z: 0, spiked: false });
    expect(b.guns.order(b.squads[6], piece)).toBe(false);
    expect(b.guns.order(foot, piece)).toBe(true);
    b.step(0.5);
    expect(piece.crew).toBeDefined();
    expect(b.guns.pieces).toHaveLength(1);
    b.step(8);
    const crew = foot.men.find((p) => p.gun)!;
    expect(crew?.gun).toBe('twelve');
    expect(b.guns.pieces).toEqual([]);
    expect(b.c.roster).toHaveLength(before);
    expect(b.c.companies[0].arm).toBe('light');
    expect(b.setShell(0, 'explosive')).toBe(true);
    expect(b.attackGround(0, { x: 3, z: -30 })).toBe(true);
    b.step(4);
    expect(crew.attacks).toBe(1);
    expect(b.effects.some((e) => e.kind === 'shot' && e.calibre === 'twelve')).toBe(true);
    const from = { x: crew.x, z: crew.z };
    expect(b.move(0, { ...foot.order, z: 19 })).toBe(true);
    expect(foot.bombard).toBeUndefined();
    b.step(2);
    expect(dist2(crew, from)).toBeGreaterThan(1);
    b['hurtMan'](crew, 1e4);
    expect(b.guns.pieces).toHaveLength(1);
    expect(b.guns.at(crew)?.arm).toBe('twelve');
    expect(b.guns.calibre(foot)).toBeUndefined();
  });
  it('keeps shelling a point through reloads, while the halt, hold and ammunition orders release it', () => {
    const { b, battery } = encounter();
    const point = { x: -36, z: -22 };
    expect(b.attackGround(8, { x: NaN, z: 0 })).toBe(false);
    expect(b.attackGround(8, { x: 202, z: -120 })).toBe(false);
    expect(b.attackGround(0, point)).toBe(false);
    expect(b.attackGround(8, point)).toBe(true);
    b.step(3);
    expect(battery.shots).toBe(3);
    b.step(16);
    expect(battery.shots).toBeGreaterThanOrEqual(6);
    b.setFire(8, 'hold');
    expect(battery.bombard).toBeUndefined();
    expect(b.attackGround(8, point)).toBe(true);
    b.halt(8);
    expect(battery.bombard).toBeUndefined();
    expect(b.attackGround(8, point)).toBe(true);
    b.setShell(8, 'canister');
    expect(battery.bombard).toBeUndefined();
    expect(b.attackGround(8, { x: -36, z: -59 })).toBe(false);
  });
  it('leaves surviving crews on foot after spiking, never disables a piece before the timer completes', () => {
    const { b, battery, gun, foot } = encounter();
    expect(b.guns.spike(foot)).toBe(false);
    expect(b.guns.spike(battery)).toBe(true);
    expect(b.attackGround(8, { x: 0, z: 0 })).toBe(false);
    b.step(2);
    b.halt(8);
    b.step(3);
    expect(b.guns.pieces).toHaveLength(0);
    expect(b.guns.spike(battery)).toBe(true);
    b.step(1);
    b['hurtMan'](gun, 1e5);
    b.step(3.4);
    expect(b.guns.pieces.filter((g) => g.spiked)).toHaveLength(2);
    expect(b.guns.pieces.filter((g) => !g.spiked)).toHaveLength(1);
    expect(b.guns.at(gun)?.spiked).toBe(false);
    expect(b.guns.order(foot, b.guns.pieces.find((g) => g.spiked)!)).toBe(false);
    expect(b.guns.calibre(battery)).toBeUndefined();
    expect(battery.men.filter((p) => p.hp > 0).every((p) => p.disarmed && !p.ranged)).toBe(true);
  });
  it('allows enemy foot soldiers to crew an abandoned piece, fire and drop it in turn', () => {
    const { b } = encounter();
    const at = { x: 5, z: -12 };
    b['spawn']({ ...gunSections(b.map, 1, 1, 45)[0], kind: 'lost', ...at });
    const gun = b.mobs.at(-1)!;
    b['damageMob'](gun, 1e4);
    expect(b.guns.at(at)).toBeDefined();
    const line = formColumns(b.map, 1, 1, 1, 120).find((f) => f.troop?.role === 'line')!;
    b['spawn']({ ...line, kind: 'lost', ...at });
    const red = b.mobs.at(-1)!;
    b.step(4);
    expect(red.gun).toBe('twelve');
    b.step(8);
    expect(b.effects.some((e) => e.kind === 'shot' && e.calibre === 'twelve')).toBe(true);
    b['damageMob'](red, 1e5);
    expect(b.guns.at(red)?.arm).toBe('twelve');
  });
  it('leaves no floating or recoverable guns in open water', () => {
    const { b } = encounter();
    const at = { x: 5, z: -20 };
    b['spawn']({ ...gunSections(b.map, 1, 1, 45)[0], kind: 'lost', ...at });
    // Normal spawning snaps to the bank. Put the gun on a collapsing crossing.
    Object.assign(b.mobs.at(-1)!, at);
    b['damageMob'](b.mobs.at(-1)!, 1e4);
    expect(b.guns.pieces).toHaveLength(0);
  });
  it('replays commands only for the owning seat', () => {
    const b = muster(createArmy(62).c);
    b.begin();
    const s = b.squads[8],
      { x, z } = s.at;
    for (const kind of ['spike', 'bombard', 'shell', 'recover-gun']) {
      expect(command(b, 1, { kind, id: 8, x, z: z - 15, key: 'explosive' })).toBe(false);
      expect(command(b, 0, { kind, id: 8, x, z: z - 15, key: 'explosive', group: [8, 17] })).toBe(false);
    }
    expect(command(b, 0, { kind: 'shell', id: 8, key: 'explosive' })).toBe(true);
    expect(command(b, 0, { kind: 'bombard', id: 8, x, z: z - 15 })).toBe(true);
    expect(s.bombard?.z).toBeCloseTo(z - 15);
    expect(command(b, 0, { kind: 'spike', id: 8 })).toBe(true);
    expect(s.bombard).toBeUndefined();
    expect(s.spikeUntil).toBe(4);
  });
});
