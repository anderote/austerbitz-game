import { expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import { fallCount, fallFrames } from '../falls';
import { horseCadence } from '../riding';
import { Joint } from './joints';
import { alternateStart, clash, fallStart, footfall, gallopStart, period, poseTable } from './poses';

const { data } = poseTable('hussar');
const bone = (frame: number, joint: Joint) =>
  new Matrix4().fromArray(data, (frame * Joint.Count + joint) * 16);
const hoof = (frame: number, k: number) =>
  new Vector3(k < 2 ? -0.207 : 0.207, 0.013, (k % 2 ? 0.599 : -0.599) - 0.056)
    .applyMatrix4(bone(frame, Joint.NearForeShin + k));

it('plants the diagonal trot pair and the galloping hind hoof at ground speed', () => {
  for (const fast of [false, true]) {
    const start = fast ? gallopStart : period;
    for (const k of fast ? [3] : [0, 3]) {
      for (let i = 0; i <= 4; i++) {
        const p = hoof(start + i, k);
        expect(p.y).toBeCloseTo(0.013, 4);
        expect(p.z - hoof(start, k).z).toBeCloseTo(i * 2 * Math.PI / (horseCadence(fast) * footfall), 4);
      }
    }
  }
  for (let k = 0; k < 4; k++) expect(hoof(gallopStart + 20, k).y).toBeGreaterThan(0.025);
});

it('cuts down from guard and recovers from two distinct blade paths', () => {
  const tip = (frame: number) => new Vector3(0, 0.947, -0.254).applyMatrix4(bone(frame, Joint.LeftHand));
  const other = alternateStart('hussar');
  expect(tip(clash + 10).y).toBeLessThan(tip(clash).y - 0.8);
  expect(tip(clash + 13).distanceTo(tip(other + 13))).toBeGreaterThan(0.4);
  for (const start of [clash, other])
    expect(tip(start).distanceTo(tip(start + footfall - 1))).toBeLessThan(0.01);
});

it('keeps hooves above ground while the horse buckles and rolls', () => {
  for (let i = 0; i < fallFrames * fallCount; i++)
    for (let k = 0; k < 4; k++)
      expect(hoof(fallStart + i, k).y).toBeGreaterThan(-0.001);
});
