import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { gunSections, formColumns } from './columns';
import { newMarch } from './regiment';
import { command, createArmy, muster } from '../coop/army';
import { dist2 } from './world';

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
