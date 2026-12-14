import { arena, clamp, ground, water, type Point } from './world';
import type { Corpse } from './battle';

// One metre lattice per field. Roads and hills never move. A death touches
// just the few samples below it. Sight and slopes read the combined height
// with no per-body work. Only the rise above bare soil needs a separate byte.
const unit = 0.02;
const offset = 40;
export const moundLimit = 3.6;
export const restingLimit = 32768;
export const bodyAngle = (body: Corpse) => -body.angle + ((body.id % 5) - 2) * 0.17;
export const bodyCentre = (body: Corpse, size: number) => {
  const angle = bodyAngle(body);
  return { x: body.x - Math.sin(angle) * 0.84 * size, z: body.z - Math.cos(angle) * 0.84 * size };
};
export class Surface {
  private readonly width: number;
  private readonly depth: number;
  private readonly left: number;
  private readonly front: number;
  private height?: Float32Array;
  private heaps?: Uint8Array;
  readonly remains: Corpse[] = [];
  dirtyFrom = Infinity;
  // A small patch of ice can carry a mound. Restore just its cells and
  // retire bodies into the water without resampling the whole landscape.
  submerge({ x, z }: Point, r: number) {
    if (this.heaps && this.height) {
      for (let j = Math.ceil(z - r); j <= z + r; j++)
        for (let i = Math.ceil(x - r); i <= x + r; i++) {
          if ((i - x) ** 2 + (j - z) ** 2 > r * r) continue;
          const k = (j - this.front) * this.width + i - this.left;
          this.heaps[k] = 0;
          this.height[k] = 0;
        }
    }
    for (let i = this.remains.length - 1; i >= 0; i--) {
      const m = this.remains[i];
      if ((m.x - x) ** 2 + (m.z - z) ** 2 > r * r) continue;
      const last = this.remains.pop()!;
      if (i < this.remains.length) this.remains[i] = last;
      this.dirtyFrom = Math.min(this.dirtyFrom, i);
    }
  }
  archive(body: Corpse) {
    if (body.kind !== 'man' && !body.russian && this.remains.length < restingLimit) this.remains.push(body);
  }
  peak = 0;
  count = 0;
  constructor(readonly map: number) {
    const area = arena(map);
    this.left = Math.floor(area.left) - 12;
    this.front = Math.floor(area.front) - 40;
    this.width = Math.ceil(area.right) - this.left + 13;
    this.depth = Math.ceil(area.rear) - this.front + 16;
  }
  private sample(a: Float32Array, k: number, x: number, z: number) {
    return a[k] || (a[k] = ground(x + this.left, z + this.front, this.map) + offset);
  }
  private interpolate(a: Float32Array | Uint8Array, k: number, u: number, v: number) {
    const l = k + this.width;
    const top = a[k] + (a[k + 1] - a[k]) * u;
    return top + (a[l] + (a[l + 1] - a[l]) * u - top) * v;
  }
  level(x: number, z: number) {
    const u = x - this.left,
      v = z - this.front,
      i = Math.floor(u),
      j = Math.floor(v),
      w = this.width;
    if (i < 0 || j < 0 || i >= w - 1 || j >= this.depth - 1) return ground(x, z, this.map);
    const a = (this.height ??= new Float32Array(w * this.depth)),
      k = j * w + i;
    if (!a[k] || !a[k + 1] || !a[k + w] || !a[k + w + 1]) {
      this.sample(a, k, i, j);
      this.sample(a, k + 1, i + 1, j);
      this.sample(a, k + w, i, j + 1);
      this.sample(a, k + w + 1, i + 1, j + 1);
    }
    return this.interpolate(a, k, u - i, v - j) - offset;
  }
  pile(x: number, z: number) {
    if (!this.heaps) return 0;
    const u = x - this.left,
      v = z - this.front,
      i = Math.floor(u),
      j = Math.floor(v),
      w = this.width;
    if (i < 0 || j < 0 || i >= w - 1 || j >= this.depth - 1) return 0;
    return unit * this.interpolate(this.heaps, j * w + i, u - i, v - j);
  }
  deposit(body: Corpse, size: number) {
    if (body.kind === 'man' || body.russian || water(body.x, body.z, this.map)) return;
    const p = bodyCentre(body, size),
      h = this.pile(p.x, p.z);
    body.lift = h;
    const sizeOfGrid = this.width * this.depth;
    const a = (this.heaps ??= new Uint8Array(sizeOfGrid));
    const level = (this.height ??= new Float32Array(sizeOfGrid));
    const u = p.x - this.left,
      v = p.z - this.front;
    const angle = bodyAngle(body),
      c = Math.cos(angle),
      s = Math.sin(angle);
    const width = (0.92 + h * 0.14) * size,
      length = (1.39 + h * 0.13) * size;
    const mass = ((body.impact === undefined ? 0.36 : 0.23) * size) / (unit * (1 + h * 0.13));
    for (let j = Math.ceil(v - length); j <= v + length; j++)
      for (let i = Math.ceil(u - length); i <= u + length; i++) {
        if (i < 0 || j < 0 || i >= this.width || j >= this.depth) continue;
        const x = i - u,
          z = j - v,
          d = ((x * c - z * s) / width) ** 2 + ((x * s + z * c) / length) ** 2;
        if (d >= 1) continue;
        const k = j * this.width + i;
        const gain = Math.min(moundLimit / unit - a[k], Math.round(mass * (1 - d)));
        if (gain <= 0) continue;
        a[k] += gain;
        level[k] = this.sample(level, k, i, j) + gain * unit;
        this.peak = Math.max(this.peak, a[k] * unit);
      }
    this.count++;
  }
  // Compare the ground just ahead with the ground under the feet. Downhill
  // travel is quicker on easy slopes. A steep drop or a heap costs time.
  stride(p: Point, dx: number, dz: number, depth = this.pile(p.x, p.z)) {
    const len = Math.sqrt(dx * dx + dz * dz);
    if (len < 0.001) return 1;
    const x = p.x + dx / len,
      z = p.z + dz / len;
    const rise = this.level(x, z) - this.level(p.x, p.z);
    const rate = rise < -0.38 ? 1.12 + (rise + 0.38) * 0.43 : 1 - rise * (rise > 0 ? 0.82 : 0.32);
    return clamp(rate, 0.45, 1.12) / (1 + depth * 0.28);
  }
  visible(x: number, z: number, y: number, u: number, v: number, h: number, arc = 0) {
    const dx = u - x,
      dz = v - z;
    const n = Math.ceil(Math.sqrt(dx * dx + dz * dz) * 1.2);
    for (let j = 1; j < n; j++) {
      const t = j / n;
      if (y + (h - y) * t + arc * t * (1 - t) <= this.level(x + dx * t, z + dz * t) + 0.07) return false;
    }
    return true;
  }
}
