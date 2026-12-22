import { describe, it, expect } from 'vitest';
import { Joint } from './figures';
import { dutyFigure, dutyFrames, dutyTable } from './duties';

describe('Camp duties', () => {
  for (const job of ['veteran', 'smith', 'surgeon', 'cook', 'cards', 'groom', 'washer', 'burial'] as const) {
    it('animates the ' + job + ' with the field skeleton and planted feet', () => {
      const mesh = dutyFigure(job);
      const tags = new Set(mesh.getAttribute('tag').array);
      expect(tags.has(Joint.Head)).toBe(true);
      expect(tags.has(Joint.RightHand)).toBe(true);
      expect(tags.has(Joint.Prop)).toBe(false);
      const { data, count } = dutyTable(job);
      expect(data.every(Number.isFinite)).toBe(true);
      expect(count).toBe(dutyFrames + 1);
      const point = (frame: number, bone: number) => {
        const first = (frame * Joint.Count + bone) * 16 + 12;
        return data.slice(first, first + 3);
      };
      expect(point(0, Joint.RightHand)).not.toEqual(point(dutyFrames, Joint.RightHand));
      for (const foot of [Joint.LeftFoot, Joint.RightFoot]) {
        expect(point(0, foot)).toEqual(point(dutyFrames, foot));
      }
      mesh.dispose();
    });
  }
});
