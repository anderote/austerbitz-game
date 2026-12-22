import type { Tree } from './groves';
import type { BufferGeometry, BufferAttribute } from 'three';
import { size, type Structure } from './building-fire';
import { clamp } from './world';

interface Slice {
  geometry: BufferGeometry;
  offset: number;
  stage: number;
  positions: Float32Array;
  colors: Uint8Array;
}

// Buildings share meshes with their neighbours. Save only the burning
// vertices, and always animate from their original positions and colour.
export class Charring {
  private slices = new Map<Structure | Tree, Slice>();
  // Each affected trunk or building occupies consecutive vertices within
  // a much larger shared mesh. Update only the changed buffer ranges.
  private dirty(s: Slice) {
    for (const name of ['position', 'color']) {
      const a = s.geometry.attributes[name] as BufferAttribute;
      a.addUpdateRange(s.offset, s.positions.length);
      a.needsUpdate = true;
    }
  }
  reset() {
    for (const s of this.slices.values()) {
      const { position, color } = s.geometry.attributes;
      position.array.set(s.positions, s.offset);
      color.array.set(s.colors, s.offset);
      this.dirty(s);
    }
    this.slices.clear();
  }
  update(
    t: Structure | Tree,
    geometry: BufferGeometry,
    [first, end]: [number, number],
    progress: number,
    y: number,
  ) {
    const { position, color } = geometry.attributes;
    const offset = 3 * first;
    let s = this.slices.get(t);
    if (s?.geometry !== geometry) {
      s = {
        geometry,
        offset,
        stage: -1,
        positions: (position.array as Float32Array).slice(offset, 3 * end),
        colors: (color.array as Uint8Array).slice(offset, 3 * end),
      };
      this.slices.set(t, s);
    }
    const stage = Math.floor(progress * 100);
    if (stage === s.stage) return;
    s.stage = stage;
    const tree = 'trunk' in t;
    const { w, d } = tree ? { w: 2, d: 2 } : size(t);
    const tilt = tree ? (t.j % 2 === 1 ? -1 : 1) * clamp((progress - 0.72) / 0.26, 0, 1) ** 2 * 1.4 : 0;
    const sin = Math.sin(tilt),
      cos = Math.cos(tilt);
    for (let i = 0; i < s.positions.length; i += 3) {
      const x = s.positions[i] - t.x,
        z = s.positions[i + 2] - t.z;
      const h = Math.max(0, s.positions[i + 1] - y);
      const side = clamp(0.5 + (0.24 * x) / w + (0.18 * z) / d, 0, 1);
      // The hot side gives way first. The roof pitches into the shell
      // before the load-bearing walls fold inwards.
      const char = clamp((progress - side * 0.21) * 1.6, 0, 1);
      const fall = clamp((progress - 0.69 - side * 0.12 + Math.min(0.09, h * 0.014)) / 0.19, 0, 1);
      const drop = fall * fall;
      position.array[offset + i] = t.x + x * (1 - 0.21 * drop) - 0.14 * h * drop;
      position.array[offset + i + 1] = s.positions[i + 1] - h * 0.96 * drop;
      position.array[offset + i + 2] = t.z + z * (1 - 0.16 * drop);
      if (tree) {
        // A scorched trunk leans and falls around its base.
        position.array[offset + i] = t.x + x * cos + h * sin;
        position.array[offset + i + 1] = y + Math.max(0.04, h * cos - x * sin);
        position.array[offset + i + 2] = t.z + z;
      }
      for (let j = 0; j < 3; j++)
        color.array[offset + i + j] = s.colors[i + j] * (1 - 0.94 * char) + char * (j ? 5 : 13);
    }
    this.dirty(s);
  }
}
