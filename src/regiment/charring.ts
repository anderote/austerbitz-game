import type { BufferGeometry } from 'three';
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
  private slices = new Map<Structure, Slice>();
  reset() {
    for (const s of this.slices.values()) {
      const { position, color } = s.geometry.attributes;
      position.array.set(s.positions, s.offset);
      color.array.set(s.colors, s.offset);
      position.needsUpdate = color.needsUpdate = true;
    }
    this.slices.clear();
  }
  update(t: Structure, geometry: BufferGeometry, [first, end]: [number, number], progress: number, y: number) {
    const { position, color } = geometry.attributes;
    const offset = 3 * first;
    let s = this.slices.get(t);
    if (s?.geometry !== geometry) {
      s = { geometry, offset, stage: -1,
        positions: (position.array as Float32Array).slice(offset, 3 * end),
        colors: (color.array as Uint8Array).slice(offset, 3 * end) };
      this.slices.set(t, s);
    }
    const stage = Math.floor(progress * 100);
    if (stage === s.stage) return;
    s.stage = stage;
    const { w, d } = size(t);
    for (let i = 0; i < s.positions.length; i += 3) {
      const x = s.positions[i] - t.x, z = s.positions[i + 2] - t.z;
      const h = Math.max(0, s.positions[i + 1] - y);
      const side = clamp(.5 + .24 * x / w + .18 * z / d, 0, 1);
      // The hot side gives way first. The roof pitches into the shell
      // before the load-bearing walls fold inwards.
      const char = clamp((progress - side * .21) * 1.6, 0, 1);
      const fall = clamp((progress - .69 - side * .12 + Math.min(.09, h * .014)) / .19, 0, 1);
      const drop = fall * fall;
      position.array[offset+i] = t.x + x * (1 - .21 * drop) - .14 * h * drop;
      position.array[offset+i+1] = s.positions[i+1] - h * .96 * drop;
      position.array[offset+i+2] = t.z + z * (1 - .16 * drop);
      for (let j = 0; j < 3; j++)
        color.array[offset+i+j] = s.colors[i+j] * (1 - .94 * char) + char * (j ? 5 : 13);
    }
    position.needsUpdate = color.needsUpdate = true;
  }
}
