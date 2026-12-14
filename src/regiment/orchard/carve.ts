import { Vector3 } from 'three';
import { Sculpt } from '../mesh';

export type V = [number, number, number];
type Section = [height: number, halfWidth: number, halfDepth: number, centreZ?: number, centreX?: number];
const tau = Math.PI * 2;
export const sides = [-1, 1] as const;

// Cross-sections keep the outline continuous from every angle. All dimensions
// are in the same world units as the formation grid, including the scenery.
export class Carve extends Sculpt {
  profile(colour: number, sections: Section[], faces = 8, cap = true, spin = Math.PI / faces) {
    let ring: V[] = [];
    for (let k = 0; k < sections.length; k++) {
      const [y, w, d, z = 0, x = 0] = sections[k];
      const next: V[] = [];
      for (let j = 0; j < faces; j++) {
        const a = spin + (tau * j) / faces;
        next.push([x + w * Math.cos(a), y, z + d * Math.sin(a)]);
      }
      for (let i = 0; i < faces; i++) {
        const j = (i + 1) % faces;
        if (k) this.quad([ring[i], next[i], next[j], ring[j]], colour);
        if (cap && k === 0) this.quad([next[i], next[j], [x, y, z]], colour);
        if (cap && k === sections.length - 1) this.quad([next[j], next[i], [x, y, z]], colour);
      }
      ring = next;
    }
  }
  // A faceted tapered rod, with the narrow end at b.
  rod(a: V, b: V, r: number, R: number, c: number, n = 7, depth = 1, cap = true) {
    const axis = new Vector3().fromArray(b).sub(new Vector3().fromArray(a));
    if (axis.lengthSq() < 1e-10) return;
    axis.normalize();
    const z = new Vector3(Math.abs(axis.x) > 0.93 ? 0 : 1, Math.abs(axis.x) > 0.93 ? 1 : 0, 0)
      .cross(axis)
      .normalize();
    const x = axis.clone().cross(z);
    const edge = (v: V, f: number, g: number): V => [
      v[0] + f * x.x + g * z.x,
      v[1] + f * x.y + g * z.y,
      v[2] + f * x.z + g * z.z,
    ];
    let p = edge(a, r, 0),
      q = edge(b, R, 0);
    for (let i = 1; i <= n; i++) {
      const h = Math.cos((tau * i) / n),
        k = depth * Math.sin((tau * i) / n);
      const t = edge(a, r * h, r * k),
        u = edge(b, R * h, R * k);
      if (R) this.quad([p, q, u, t], c);
      else this.quad([p, b, t], c);
      if (cap) {
        if (R) this.quad([q, b, u], c);
        if (r) this.quad([p, t, a], c);
      }
      p = t;
      q = u;
    }
  }
  oval(x: number, y: number, z: number, w: number, h: number, d: number, c: number, n = 7) {
    this.profile(
      c,
      [
        [-0.96, 0.34],
        [-0.43, 0.92],
        [0.35, 0.96],
        [0.88, 0.51],
        [1, 0.17],
      ].map(([a, b]) => [y + h * a, w * b, d * b, z, x]),
      n,
    );
  }
}
export function dice(seed: number) {
  let state = seed | 0;
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}
