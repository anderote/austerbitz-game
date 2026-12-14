import { describe, expect, it } from 'vitest';
import { at } from './orchard/bones';
import { Joint } from './orchard/joints';
import { joints, footfall } from './orchard/poses';
import { handle, grip, litterPose } from './litter';

describe('Stretcher teams', () => {
  const team = { x: 0, z: 0, step: 0, face: 0, walking: true, loaded: true, lower: 0 };
  it.each([0, Math.PI, Math.PI / 2, Math.PI / 4])(
    'keeps upright carriers on the slope at heading %f',
    (face) => {
      const ground = (x: number, z: number) => 1 - 0.67 * z + 0.035 * x * x;
      for (let i = 0; i < footfall; i++) {
        const a = litterPose({ ...team, face, step: (i * Math.PI * 2) / footfall }, ground);
        expect(a.front).toBe(ground(a.dx, a.dz));
        expect(a.back).toBe(ground(-a.dx, -a.dz));
        expect(Math.hypot(a.dx * 2, a.dz * 2, a.front - a.back)).toBeCloseTo(2 * handle, 3);
        const hand = at(joints('medic', i, true, 0, 0, false, { carry: 0 })[Joint.LeftHand], 0, 0, 0);
        const y = handle * Math.sin(a.pitch);
        expect(a.bed + grip + y).toBeCloseTo(a.front + hand.y, 3);
        expect(a.bed + grip - y).toBeCloseTo(a.back + hand.y, 3);
      }
    },
  );
  it('limits lowering over a crest without lifting either man', () => {
    const a = litterPose({ ...team, walking: false, lower: 1 }, (_, z) => Math.max(0, 0.52 - Math.abs(z)));
    expect(a.front).toBe(0);
    expect(a.back).toBe(0);
    expect(a.lower).toBeLessThan(1);
    expect(a.bed + grip).toBeCloseTo(0.6);
  });
});
