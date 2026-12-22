import * as T from 'three';
import { expect, it } from 'vitest';
import type { Battle } from './battle';
import { Tracks } from './tracks';

it('bounds footprint uploads after a mass advance fills the ring several times in one draw', () => {
  const scene = new T.Scene();
  const tracks = new Tracks(scene);
  const men = Array.from({ length: 9400 }, () => ({ x: 8, z: 4 }));
  const b = {
    time: 0,
    state: 'fight',
    map: 0,
    plan: { weather: 'Clear skies' },
    squads: [{ men }],
    mobs: [],
  } as unknown as Battle;
  const geometry = (scene.children[0] as T.Mesh<T.InstancedBufferGeometry>).geometry;
  const step = (count: number, ranges: number[][]) => {
    b.time += 0.25;
    for (let i = 0; i < count; i++) men[i].x++;
    tracks.update(b);
    for (const key of ['stamp', 'heading', 'slope']) {
      const a = geometry.getAttribute(key) as T.InstancedBufferAttribute;
      expect(a.updateRanges).toEqual(
        ranges.map(([start, count]) => ({ start: start * a.itemSize, count: count * a.itemSize })),
      );
      for (const r of a.updateRanges) expect(r.start + r.count).toBeLessThanOrEqual(a.array.length);
    }
  };
  tracks.update(b);
  step(2700, [[0, 2700]]);
  step(2000, [
    [2700, 1396],
    [0, 604],
  ]);
  step(9400, [[0, 4096]]);
  expect(geometry.instanceCount).toBe(4096);
  step(11, [[1812, 11]]);
  tracks.update({ ...b, time: 0 } as Battle);
  expect(geometry.instanceCount).toBe(0);
});
