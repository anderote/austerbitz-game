import { expect, it } from 'vitest';
import { fallStyle, fallenTime, fallCount } from '../falls';
import { at } from './bones';
import { collapse } from './collapse';
import { Joint } from './joints';
import { joints } from './poses';
import { servicePose } from './crew-motion';

it('assigns eleven ordinary infantry falls with stable endpoints and finite joints', () => {
  const base = joints('fusilier', 0);
  const endings = new Set<string>();
  for (let id = 0; id < 11; ++id) {
    const man = { id, kind: 'man' as const };
    const style = fallStyle(man, false);
    expect(style).toBeLessThan(fallCount);
    expect([5, 6]).not.toContain(style);
    expect(fallenTime(man)).toBeGreaterThan(0.5);
    for (let i = 0; i <= 26; i++) {
      const pose = collapse('fusilier', base, style, i / 26);
      expect(pose.every((m) => m.elements.every(Number.isFinite))).toBe(true);
      if (!i) expect(pose[Joint.Coat]).toEqual(base[Joint.Coat]);
      if (i === 26) endings.add(pose[Joint.Coat].elements.join(','));
    }
  }
  expect(endings.size).toBe(11);
});

it('rolls back and returns to battery, with both rammer pushes aligned to the bore', () => {
  const gun = (frame: number) => joints('piece', frame)[Joint.Root].elements[14];
  expect(gun(3)).toBeGreaterThan(0.4);
  expect(gun(23)).toBe(0);
  for (const frame of [26, 38]) {
    const q = servicePose(frame, false);
    const tip = at(joints('crew', frame)[Joint.Prop], 0, 1.128, 0).multiplyScalar(0.954);
    expect(Math.abs(q.side + Math.cos(q.turn) * tip.x - Math.sin(q.turn) * tip.z)).toBeLessThan(0.08);
    expect(Math.abs(tip.y - 1.13)).toBeLessThan(0.08);
    expect(q.along + Math.sin(q.turn) * tip.x + Math.cos(q.turn) * tip.z).toBeGreaterThan(-1.51);
  }
});
