import { describe, it, expect, vi } from 'vitest';
import { Battle, STEP, type Corpse } from './battle';
import { newMarch } from './regiment';
import { dist2 } from './world';
import { displayField, type Stage } from './orchard/field';
import { at } from './orchard/bones';
import { Joint } from './orchard/joints';
import { joints, footfall } from './orchard/poses';

function quiet() {
  const b = new Battle(newMarch(14));
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 400;
  return b;
}
describe('March and recovery', () => {
  it('holds frontage mid-wheel and stops on the new facing', () => {
    const b = quiet(),
      s = b.squads[0];
    const width = () => dist2(s.men[0], s.men[19]);
    const before = width();
    b.move(0, { ...s.order, angle: Math.PI / 2 });
    b.step(2);
    expect(s.wheel?.angle).toBeGreaterThan(0);
    expect(width() / before).toBeCloseTo(1, 2);
    b.step(8);
    expect(s.wheel).toBeUndefined();
    expect(s.men[0].face).toBeCloseTo(Math.PI / 2);
    expect(width()).toBeCloseTo(before);
  });
  it('keeps every knee connected through takeoff and landing', () => {
    let air = 0;
    for (let i = 0; i < footfall; i++) {
      const m = joints('hussar', i, true, 0, 0, false, { fast: true });
      let low = Infinity;
      for (let k = 0; k < 4; k++) {
        const x = k < 2 ? -0.207 : 0.207,
          sign = k % 2 ? 1 : -1;
        const shin = m[Joint.NearForeShin + k];
        const knee = at(shin, x, 0.646, sign * 0.679);
        expect(at(m[Joint.NearFore + k], x, 0.646, sign * 0.679).distanceTo(knee)).toBeLessThan(1e-6);
        low = Math.min(low, at(shin, x, 0.013, sign * 0.599 - 0.056).y);
      }
      expect(low).toBeGreaterThan(0.0129);
      if (low > 0.018) air++;
    }
    expect(air).toBeGreaterThan(0);
    expect(air).toBeLessThan(footfall);
  });
  it('keeps the casualty visible through overflow until the bearers lift him', () => {
    const b = quiet(),
      p = b.squads[0].men[18];
    p.x = 9;
    p.z = 28;
    p.face = 0;
    vi.spyOn(b, 'rng').mockReturnValueOnce(0.01);
    b['hurtMan'](p, 1e4);
    const body = b.corpses.shift()!;
    b.surface.archive(body);
    expect(b.surface.pending.has(body)).toBe(true);
    let down = false,
      up = false;
    for (let i = 0; i < 125; i++) {
      b.step(STEP);
      const a = b.hospital!.teams[0];
      if (a.lower > 0) {
        if (a.loaded) up = true;
        else down = true;
      }
    }
    expect([down, up]).toEqual([true, true]);
    expect(b.surface.pending.size).toBe(0);
    expect(b.surface.peak).toBe(0);
  });
  it('reduces geometry without changing the pose, mount or uniform on retirement', () => {
    const b = quiet();
    const calls: Parameters<Stage['put']>[] = [];
    const c: Stage = {
      detail: 'near',
      inside: () => true,
      begin() {
        calls.length = 0;
      },
      flush() {},
      put(...args) {
        if ((args[7] ?? 0) < 0) calls.push(args);
      },
    };
    for (const [ci, kind, mounted] of [
      [0, 'man', false],
      [6, 'man', true],
      [-1, 'lost', false],
    ] as const) {
      const m: Corpse = { ci, kind, mounted, id: 26, x: 3, z: -13, angle: 0.77, time: -3 };
      b.corpses.push(m);
      displayField(c, b, true);
      const fresh = calls[0];
      expect(fresh[10]).toBe('near');
      b.surface.archive(b.corpses.shift()!);
      displayField(c, b, true);
      const old = calls.at(-1)!;
      expect(old[10]).toBe('middle');
      expect(old.slice(0, 10)).toEqual(fresh.slice(0, 10));
    }
  });
});
