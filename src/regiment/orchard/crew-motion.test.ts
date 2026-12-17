import { v } from './bones';
import { describe, expect, it } from 'vitest';
import { servicePose, boot, rotaryFrame } from './crew-motion';
import { joints } from './poses';
import { Joint, stature } from './figures';
import { strains } from '../battle';
import { paceOf } from '../units';

describe('Field animation', () => {
  it('indexes one barrel per round with both Gatling crew planted through the sweep', () => {
    for (let index = 0; index < 7; index++) {
      const turn = { start: 5, interval: .4, index };
      expect(rotaryFrame(turn, 5.2)).toBeCloseTo(9 * index + 4.5);
      expect(rotaryFrame(turn, 6)).toBe(9 * (index + 1));
    }
    for (const porter of [false, true]) {
      const { side, along, turn } = servicePose(0, porter, false, true);
      for (let frame = 0; frame <= 63; frame++)
        expect(servicePose(frame, porter, false, true)).toEqual({ side, along, turn, frame });
    }
    for (const f of ['cranker', 'feeder', 'rotary'] as const) {
      const end = joints(f, 63);
      joints(f, 0).forEach((m, j) => m.elements.forEach((n, k) => expect(end[j].elements[k]).toBeCloseTo(n, 2)));
    }
  });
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
