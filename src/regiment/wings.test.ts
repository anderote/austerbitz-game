import { describe, it, expect } from 'vitest';
import { newGrand, newMarch, validate } from './regiment';
import { arena, dist2, wingPosts, battlePlan } from './world';
import { grandOffset } from './road';
import { Battle, STEP } from './battle';
import { wingSize } from './wings';

function held() {
  const c = newGrand(41),
    b = new Battle(c);
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 100;
  for (const s of b.squads) b.setFire(s.id, 'hold');
  const w = b.wings[0];
  return { c, b, w };
}
describe('Adjacent brigades', () => {
  it('balances wide, one-sided and independent deployments, with no help when cut off', () => {
    const c = newGrand(41);
    expect(wingPosts(grandOffset)).toEqual([-101, 101, -144, 144]);
    expect(wingPosts(grandOffset + 4).every((x) => x < 0)).toBe(true);
    expect(wingPosts(grandOffset + 6)).toHaveLength(0);
    expect(battlePlan(c).wings).toHaveLength(4);
    c.route!.replay = { day: 1, trial: 'isolated' };
    expect(battlePlan(c).wings).toHaveLength(0);
    expect(battlePlan(newMarch(12)).wings).toHaveLength(0);
  });
  it('fields full allied companies outside the player roster and counts the actual enemy columns', () => {
    const c = newGrand(71),
      b = new Battle(c);
    expect(b.fit).toBe(783);
    expect(b.allies).toHaveLength(b.wings.length * wingSize);
    for (const a of b.allies) {
      expect(a.wing).toBeDefined();
      expect(Math.abs(a.x)).toBeLessThan(arena(b.map).right);
      expect(c.roster).not.toContain(a.man);
      if (b.men.some((p) => dist2(a, p) < 0.48)) throw Error('Allied deployment overlaps a French company');
    }
    b.begin();
    const spawn = b['spawns'];
    expect(spawn.length).toBe(b.plan.waveCounts[0]);
    expect(spawn.filter((m) => m.troop?.unit.flankGuard).length).toBe(b.plan.flanks[0] * b.wings.length);
    expect(spawn.every((m) => m.z < arena(b.map).front && Math.abs(m.x) <= arena(b.map).right)).toBe(true);
    expect(b.remaining).toBe(b.plan.total);
  });
  it('uses actual projectiles, gives allied kills no player XP or bounty and reports losses separately', () => {
    const { b, c, w } = held();
    const gold = c.stores;
    const count = b.fit,
      merit = b.squads.map((s) => s.merit);
    for (let i = 0; i < 30; i++)
      b['spawn']({
        time: 0,
        x: w.at.x + (i % 10) - 5,
        z: -16 - Math.floor(i / 10),
        kind: 'lost',
        goal: w.at.x,
      });
    let fired = false;
    for (let j = 0; j < 215; j++) {
      b.step(STEP);
      fired ||= b.incoming.some((m) => m.wing === w.id && m.undead && m.picket);
    }
    expect(fired).toBe(true);
    expect(w.kills).toBeGreaterThan(0);
    expect(b.kills).toBe(0);
    expect(c.stores).toBe(gold);
    expect(b.squads.map((s) => s.merit)).toEqual(merit);
    expect(b.crossfire).toBeGreaterThanOrEqual(w.kills);
    b['hurtMan'](w.men[1], 100);
    b.step(STEP);
    expect(b.fit).toBe(count);
    expect(b.lost).toHaveLength(0);
    expect(b.hurt).toHaveLength(0);
    expect(b.hospital?.received).toBe(0);
    b['finish'](true);
    expect(b.report?.support?.lost).toBe(w.losses);
    expect(b.report?.support?.kills).toBe(w.kills);
    expect(validate(c)).toBe(true);
  });
  it('redeploys toward an approaching formation and never fires on the move', () => {
    const { b, w } = held();
    for (let i = 0; i < 25; i++)
      b['spawn']({
        time: 0,
        x: w.at.x - 24 + (i % 5),
        z: -46 - Math.floor(i / 5),
        kind: 'lost',
        goal: w.at.x - 17,
      });
    const start = w.at.x;
    b.step(1);
    expect(w.moving).toBeGreaterThan(100);
    expect(w.at.x).toBeLessThan(start - 1);
    expect(w.state).toBe('Redeploying');
    expect(w.shots).toBe(0);
  });
  it('holds after stationary losses that would break the same company while running', () => {
    for (const running of [false, true]) {
      const { b, w } = held();
      for (const p of w.men.filter((p) => p.man.role === 'private').slice(0, 62)) {
        p.moving = running;
        b['hurtMan'](p, 100);
      }
      b.step(STEP);
      expect(w.state).toBe(running ? 'Routing' : 'Holding');
      if (running) {
        const z = w.at.z;
        b.step(0.8);
        expect(w.at.z).toBeGreaterThan(z + 1);
        expect(w.shots).toBe(0);
      }
    }
  });
});
