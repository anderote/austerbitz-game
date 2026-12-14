import { describe, it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import { newMarch, strength, validate } from './regiment';
import { staffPrice } from './quartermaster';
describe('Command recruits', () => {
  it('adds two named sergeants, charges once per vacancy and preserves earned experience', () => {
    const c = newMarch(2),
      b = new Battle(c),
      money = c.stores;
    const fresh = b.addStaff([1, 1, 2], 'sergeant');
    expect(fresh).toHaveLength(2);
    expect(fresh[0]).toMatchObject({ company: 1, role: 'sergeant', xp: 0, joined: 1, kills: 0 });
    expect(b.squads[1].men.some((p) => p.man === fresh[0])).toBe(true);
    expect(c.stores).toBe(money - 2 * staffPrice.sergeant);
    expect(b.addStaff([2], 'sergeant')).toHaveLength(1);
    expect(b.addStaff([1, 2], 'sergeant').map((m) => m.company)).toEqual([1]);
    expect(b.squads[1].support).toBe(2);
    expect(b.addStaff([1, 2], 'sergeant')).toHaveLength(0);
    const saved = JSON.parse(JSON.stringify(c));
    expect(validate(saved)).toBe(true);
    expect(new Battle(saved).squads[1].support).toBe(2);
  });
  it('uses a single bill and leaves wounded musicians on the roll', () => {
    const c = newMarch(2);
    const man = c.roster.find((m) => m.role === 'drummer' && m.company === 1)!;
    man.returnDay = 2;
    const b = new Battle(c);
    c.stores = staffPrice.drummer;
    const count = c.roster.length;
    expect(b.addStaff([1, 2], 'drummer')).toHaveLength(0);
    expect(c.roster.length).toBe(count);
    expect(b.addStaff([1], 'drummer')).toHaveLength(1);
    expect(b.staffOrder([1], 'drummer')).toMatchObject({ held: 2, serving: 1, reason: 'In care' });
    expect(c.stores).toBe(0);
    expect(b.addStaff([1], 'officer')).toHaveLength(0);
    expect(b.addStaff([1], 'bearer')).toHaveLength(0);
  });
  it('marches replacements in by the rear road and restores the colours when the bearer arrives', () => {
    const c = newMarch(4),
      man = c.roster.find((m) => m.company === 1 && m.role === 'bearer')!;
    man.fallen = 1;
    const b = new Battle(c);
    b.begin();
    const bearer = b.addStaff([1], 'bearer')[0];
    const p = b.squads[1].men.find((p) => p.man === bearer)!;
    expect(p.z).toBeGreaterThan(25);
    expect(p.goal.z).toBeLessThan(p.z - 10);
    expect(b.squads[1].sources).not.toContain(p);
    for (let i = 0; i < 20 / STEP && !b.squads[1].sources.includes(p); i++) b.step(STEP);
    expect(b.squads[1].sources).toContain(p);
    expect(b.spent).toBe(staffPrice.bearer);
    expect(b.hired).toBe(1);
    expect(b.addStaff([1], 'bearer')).toHaveLength(0);
  });
  it('keeps the foot staff separate from the eight gun limit', () => {
    const c = newMarch(17),
      b = new Battle(c);
    c.stores = 2000;
    for (const job of ['drummer', 'fifer', 'medic', 'sergeant'] as const) {
      const man = b.addStaff([8], job)[0];
      expect(man.aide).toBe(true);
      expect(b.squads[8].men.find((p) => p.man === man)?.ranged).toBe(false);
    }
    expect(strength(c, 8)).toBe(3);
    for (let i = 0; i < 5; i++) expect(b.hire(8, 'reinforce')).toBe(8);
    expect(b.hire(8, 'reinforce')).toBe(-1);
    expect(validate(c)).toBe(true);
    const fresh = new Battle(JSON.parse(JSON.stringify(c)));
    expect(fresh.squads[8].men).toHaveLength(12);
    expect(fresh.squads[8].men.filter((p) => p.ranged)).toHaveLength(8);
  });
});
