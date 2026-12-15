import { v } from './bones';
import { describe, expect, it } from 'vitest';
import { servicePose, boot } from './crew-motion';
import { joints } from './poses';
import { Joint, stature } from './figures';
import { strains } from '../battle';
import { paceOf } from '../units';

describe('Field animation', () => {
  for (const porter of [false, true]) {
    it(
      'plants a foot through each ' + (porter ? 'porter' : 'attendant') + ' step and returns to rest',
      () => {
        const at = (i: number) => {
          const { side, along, turn, frame } = servicePose(i, porter);
          const p = joints(porter ? 'porter' : 'crew', frame);
          expect(p.every((m) => m.elements.every(Number.isFinite))).toBe(true);
          return [-1, 1].map((sign) => {
            const foot = boot(frame, porter, sign);
            expect(p[sign === -1 ? Joint.LeftFoot : Joint.RightFoot].elements[13]).toBeCloseTo(foot.y);
            return foot
              .applyAxisAngle(v(0, 1, 0), -turn)
              .setY(0)
              .add(v(side, 0, along));
          });
        };
        const start = at(0);
        let prev = start;
        for (let i = 1; i < 64; i++) {
          const pos = at(i);
          expect(Math.min(...pos.map((v, j) => v.distanceTo(prev[j])))).toBeLessThan(0.001);
          prev = pos;
        }
        expect(start[0].distanceTo(prev[0])).toBeLessThan(0.001);
        expect(start[1].distanceTo(prev[1])).toBeLessThan(0.001);
      },
    );
  }
  it('keeps all undead at human scale and cavalry ahead of foot troops', () => {
    for (const s of Object.values(strains)) expect(s.scale).toBeLessThanOrEqual(1);
    expect(stature('brute')).toBe(1);
    expect(paceOf('hussar')).toBeGreaterThan(paceOf('cuirassier'));
    expect(paceOf('cuirassier')).toBeGreaterThan(paceOf('light'));
  });
});
