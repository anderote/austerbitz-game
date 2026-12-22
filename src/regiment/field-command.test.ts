import { describe, it, expect } from 'vitest';
import { Battle, type Appearance } from './battle';
import { newGrand, newCampaign, validate } from './regiment';
import { formColumns } from './columns';
import { arena } from './world';
import { EnemyLine } from './enemy-drill';
import { readLine, methods } from './field-command';

const rehearsal = () => {
  const b = new Battle(newGrand(293));
  b.begin();
  b['spawns'].length = 0;
  b.countdown = 500;
  return b;
};
describe('Commanders', () => {
  it('redirects intact reserve columns after a flank opens, without adding another soldier', () => {
    const b = rehearsal(),
      cmd = b.command!;
    for (const [i, s] of b.squads.entries()) {
      s.at = { x: ((i % 4) - 3) * 18, z: -1 };
    }
    const entries: Appearance[] = formColumns(b.map, 2, 3, 1, 2200, b.plan.frontage).map((q) => ({
      ...q,
      kind: 'lost',
    }));
    cmd.muster(entries);
    expect(cmd.waiting).toBeGreaterThan(0);
    expect(cmd.waiting).toBeLessThan(entries.length / 2);
    const files = cmd['reserve'].slice();
    const start = entries.length;
    const u = files[0].troop!.unit;
    expect(files.filter((m) => m.troop?.unit === u)).toHaveLength(u.size);
    const before = cmd['assignedTo'];
    for (const s of b.squads) s.at.x = -s.at.x;
    b.time = cmd['decideAt'] + 0.01;
    // Only the eyes of the forward companies can reveal this move.
    const scouts = b.squads.map((s) => {
      const f = new EnemyLine(entries[0].troop!.unit);
      f.alive = 60;
      Object.assign(f.at, { x: s.at.x, z: -11 });
      return f;
    });
    cmd.scouts.observe(b, scouts);
    cmd.update();
    expect(cmd.lastAttack).toBeLessThan(0);
    expect(before).toBeGreaterThan(0);
    expect(cmd.report.shifted).toBe(1);
    expect(cmd.seen).toBe(false);
    b.orders!.revealed = true;
    expect(cmd.seen).toBe(true);
    expect(entries).toHaveLength(start);
    expect(files.every((a) => a.z < arena(b.map).front && Math.abs(a.x) < arena(b.map).right)).toBe(true);
    expect(cmd.waiting).toBe(0);
  });
  it('keeps player intent private until soldiers physically move', () => {
    const b = rehearsal(),
      line = readLine(b);
    b.squads[1].order.x = 90;
    b.c.stores = 999;
    expect(readLine(b)).toEqual(line);
    b.squads[1].at.x = 90;
    expect(readLine(b)).not.toEqual(line);
    const c = newGrand(3),
      plans = new Set<string>();
    for (let day = 1; day <= 144; day += 2) {
      c.night = day;
      const next = new Battle(c);
      plans.add(next.command!.method);
    }
    expect([...plans].sort()).toEqual(Object.keys(methods).sort());
    expect(new Battle(newCampaign(3)).command).toBeUndefined();
  });
  it('orders a battered battalion out while allowing an intact unit to remain', () => {
    const b = rehearsal(),
      cmd = b.command!;
    const files: Appearance[] = formColumns(b.map, 1, 2, 1, 456).map((q) => ({ ...q, kind: 'lost' }));
    cmd.muster(files);
    const a = files[0],
      z = files.at(-1)!;
    for (const f of [a, z]) b['spawn']({ ...f, z: -29 });
    a.troop!.unit.lost = 99;
    cmd.update();
    expect(a.troop!.unit.retreat).toBe(true);
    expect(z.troop!.unit.retreat).toBe(false);
    expect(cmd.report.extracted).toBe(1);
  });
  it('lets an allied officer ask for help, rally and record one payment', () => {
    const b = rehearsal(),
      cmd = b.command!,
      w = b.wings[0];
    for (let k = 0; k < 23; k++)
      b['spawn']({ x: w.at.x + k * 0.4, z: -24, kind: 'lost', goal: w.at.x, time: 0 });
    b.step(0.4);
    cmd['call']();
    expect(cmd.request?.wing).toBe(w);
    const supply = b.c.baggage!.supplies;
    expect(cmd.answer('stores')).toBe(true);
    expect(cmd.answer('stores')).toBe(false);
    expect(b.c.baggage!.supplies).toBe(supply - 5);
    expect(w['relief']).toBe(24);
    b['finish'](true);
    expect(validate(b.c)).toBe(true);
    expect(b.report!.command!.allied).toBe(1);
    b.report!.command!.paid = -1;
    expect(validate(b.c)).toBe(false);
  });
  it('counts actual relief only after a company holds the rendezvous', () => {
    const b = rehearsal(),
      cmd = b.command!,
      s = b.squads[0],
      w = b.wings[0];
    cmd.request = { ...s.at, wing: w, until: 40, held: 0 };
    b.step(2.6);
    expect(cmd.request?.held).toBeGreaterThan(1);
    expect(cmd.report.allied).toBe(0);
    b.step(2);
    expect(cmd.request).toBeUndefined();
    expect(cmd.report.allied).toBe(1);
    expect(cmd.report.paid).toBe(0);
  });
});
