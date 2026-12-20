import { expect, it } from 'vitest';
import { fallStyle, fallenTime, fallCount } from '../falls';
import { at } from './bones';
import { collapse } from './collapse';
import { Joint } from './joints';
import { joints } from './poses';
import { servicePose } from './crew-motion';

it('assigns fourteen ordinary infantry falls with stable endpoints and finite joints', () => {
  const base = joints('fusilier', 0);
  const endings = new Set<string>();
  for (let id = 0; id < 14; ++id) {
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
  expect(endings.size).toBe(14);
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

it('keeps the spine extended on both rolls and puts one knee down before the chest', () => {
  const base = joints('fusilier',0);
  for (const style of [3,5,7,10,11,13,14,15]) {
    const pose = collapse('fusilier',base,style,1);
    const neck = at(pose[Joint.Head],0,0,0);
    const feet = at(pose[Joint.LeftFoot],0,0,0).lerp(at(pose[Joint.RightFoot],0,0,0),.5);
    expect(neck.distanceTo(feet)).toBeGreaterThan(1);
    expect(Math.sign(neck.z-feet.z)).toBe(style===14?1:-1);
  }
  const low = collapse('fusilier',base,13,.39);
  expect(at(low[Joint.LeftThigh],0,0,0).y).toBeLessThan(.1);
  expect(at(low[Joint.RightThigh],0,0,0).y).toBeGreaterThan(.4);
  expect(at(low[Joint.Head],0,0,0).y).toBeGreaterThan(.92);
});

it('keeps hats attached through drill and separates them cleanly on three falls', () => {
  for (const f of ['fusilier','guard'] as const) {
    const base = joints(f,0);
    for (const style of [13,14,15]) {
      const early = collapse(f,base,style,.12);
      expect(early[Joint.Hat]).toEqual(early[Joint.Head]);
      const last = collapse(f,base,style,1);
      const hat = at(last[Joint.Hat],0,f==='guard'?.36:.28,0);
      expect(hat.y).toBeCloseTo(.178);
      expect(hat.distanceTo(at(last[Joint.Head],0,0,0))).toBeGreaterThan(.48);
    }
  }
});
