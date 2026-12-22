import { mapOffset } from './road';
import { arena, channelFront, channelRear, coasts, clamp, ground, river, water, type Point } from './world';
import { fallStyle } from './falls';
import type { Corpse } from './battle';

// One metre lattice per field. Roads and hills never move. A death touches
// just the few samples below it. Sight and slopes read the combined height
// with no per-body work. Only the rise above bare soil needs a separate byte.
const unit = 0.02;
const offset = 40;
export const moundLimit = 3.6;
// Keep the first layer loose. Each additional metre of packed depth takes
// progressively more mass. Precompute the inverse curve in 2 cm increments.
const loose = 0.4;
const compaction = 1.5;
const maxWeight = Math.ceil((moundLimit + (compaction * (moundLimit - loose) ** 2) / 2) / unit);
const packed = Uint8Array.from({ length: maxWeight + 1 }, (_, i) => {
  const extra = Math.max(0, i * unit - loose);
  const depth = Math.min(i * unit, loose) + (Math.sqrt(1 + 2 * compaction * extra) - 1) / compaction;
  return Math.round(Math.min(moundLimit, depth) / unit);
});
export const restingLimit = 32768;
export const bodyAngle = (body: Corpse) => body.restAngle ??
  -body.angle + ((body.id % 5) - 2) * 0.17 + (fallStyle(body, false) === 14 ? Math.PI : 0);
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
  // Only compacted cells need a separate weight. Even at the height limit
  // we must remember excess mass so one resurrection cannot hollow a bank.
  private readonly compressed = new Map<number, number>();
  readonly remains: Corpse[] = [];
  // Keep the original casualty and pose, not a second proxy mesh. Group
  // by patch so a close camera never traverses the entire archive.
  readonly patches = new Map<number, Point & { y: number; bodies: Set<Corpse> }>();
  readonly pending = new Set<Corpse>();
  private oldest = 0;
  private index(body: Corpse, remove = false) {
    const i = Math.floor(body.x / 12),
      j = Math.floor(body.z / 12);
    const key = i + j * 4096;
    let patch = this.patches.get(key);
    if (remove) {
      patch?.bodies.delete(body);
      if (!patch?.bodies.size) this.patches.delete(key);
      return;
    }
    if (!patch) {
      const x = i * 12 + 6,
        z = j * 12 + 6;
      this.patches.set(key, (patch = { x, z, y: ground(x, z, this.map), bodies: new Set() }));
    }
    patch.bodies.add(body);
  }
  // A small patch of ice can carry a mound. Restore just its cells and
  // retire bodies into the water without resampling the whole landscape.
  submerge({ x, z }: Point, r: number, keepPatients = false) {
    if (this.heaps && this.height) {
      for (let j = Math.ceil(z - r); j <= z + r; j++)
        for (let i = Math.ceil(x - r); i <= x + r; i++) {
          if ((i - x) ** 2 + (j - z) ** 2 > r * r) continue;
          const k = (j - this.front) * this.width + i - this.left;
          this.compressed.delete(k);
          this.horseMass.delete(k);
          this.heaps[k] = 0;
          this.height[k] = 0;
        }
    }
    if (!keepPatients)
      for (const m of this.pending) if ((m.x - x) ** 2 + (m.z - z) ** 2 <= r * r) this.pending.delete(m);
    // Preserve chronological order across a wrap of the resting-body ring.
    const kept: Corpse[] = [];
    for (let i = 0; i < this.remains.length; i++) {
      const m = this.remains[(this.oldest + i) % this.remains.length];
      if ((m.x - x) ** 2 + (m.z - z) ** 2 > r * r) kept.push(m);
      else this.index(m, true);
    }
    if (kept.length !== this.remains.length) {
      this.oldest = 0;
      this.remains.length = 0;
      for (const m of kept) this.remains.push(m);
    }
  }
  archive(body: Corpse) {
    if (body.transient) {
      this.pending.add(body);
    } else if (this.remains.length === restingLimit) {
      this.index(this.remains[this.oldest], true);
      this.remains[this.oldest] = body;
      this.oldest = (this.oldest + 1) % restingLimit;
      this.index(body);
    } else {
      this.remains.push(body);
      this.index(body);
    }
  }
  peak = 0;
  count = 0;
  constructor(readonly map: number) {
    const area = arena(map);
    this.left = Math.floor(area.left) - 12;
    this.front = Math.floor(area.front) - 40;
    this.width = Math.ceil(area.right) - this.left + 13;
    this.depth = Math.ceil(area.rear) - this.front + 41;
  }
  private sample(a: Float32Array, k: number, x: number, z: number) {
    return a[k] || (a[k] = ground(x + this.left, z + this.front, this.map) + offset);
  }
  private interpolate(a: Float32Array | Uint8Array, k: number, u: number, v: number) {
    const l = k + this.width;
    const top = a[k] + (a[k + 1] - a[k]) * u;
    return top + (a[l] + (a[l + 1] - a[l]) * u - top) * v;
  }
  // Figure rendering already adds the soldier's lift, including mounds.
  // Keep the immutable soil samples separate from the mutable sight grid.
  // Drawing extra frames can never change simulation state or precision.
  private soil?: Float32Array;
  floor(x: number, z: number) {
    // Resolve the much sharper banks and narrow bridge ramps exactly.
    if (river(this.map) && z >= channelFront[this.map] - 3 && z < channelRear[this.map] + 5) return ground(x, z, this.map);
    const coast = coasts[this.map - mapOffset];
    if (coast && Math.abs(x) > coast.nearest - 14) return ground(x, z, this.map);
    return this.read(x, z, (this.soil ??= new Float32Array(this.width * this.depth)));
  }
  level(x: number, z: number) {
    return this.read(x, z, (this.height ??= new Float32Array(this.width * this.depth)));
  }
  private read(x: number, z: number, a: Float32Array) {
    const u = x - this.left,
      v = z - this.front,
      i = Math.floor(u),
      j = Math.floor(v),
      w = this.width;
    if (i < 0 || j < 0 || i >= w - 1 || j >= this.depth - 1) return ground(x, z, this.map);
    const k = j * w + i;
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
  private horseMass = new Map<number, number>();
  // A nearby horse pile screens small-arms fire from its side of the target.
  // The normal height test still stops shots fully buried in the mound.
  horseCover(from: Point, target: Point) {
    if (!this.horseMass.size) return 0;
    const dx = from.x - target.x, dz = from.z - target.z;
    const length = Math.hypot(dx, dz);
    let mass = 0;
    for (let d = 0.55; d < Math.min(3.1, length); d += 0.5) {
      const x = Math.round(target.x + d * dx / length - this.left);
      const z = Math.round(target.z + d * dz / length - this.front);
      if (x < 0 || x >= this.width || z < 0 || z >= this.depth) continue;
      mass = Math.max(mass, this.horseMass.get(z * this.width + x) ?? 0);
    }
    return Math.min(0.4, mass * unit * 0.25);
  }
  private loadCell(k: number, change: number) {
    const heaps = this.heaps!,
      heights = this.height!;
    const old = heaps[k];
    const weight = Math.max(0, (this.compressed.get(k) ?? old) + change);
    const depth = packed[Math.min(weight, packed.length - 1)];
    if (weight !== depth) this.compressed.set(k, weight);
    else this.compressed.delete(k);
    if (old === depth) return;
    heaps[k] = depth;
    const j = Math.floor(k / this.width);
    heights[k] = depth ? this.sample(heights, k, k - j * this.width, j) + (depth - old) * unit : 0;
    this.peak = Math.max(this.peak, depth * unit);
  }
  deposit(body: Corpse, size: number) {
    if ((!body.permanent && (body.kind === 'man' || body.russian)) || water(body.x, body.z, this.map)) return;
    let p = bodyCentre(body, size),
      h = this.pile(p.x, p.z);
    // A crowded crest spills to either side. Try two nearby resting
    // orientations once, without making the live crowd scan corpses.
    const axis = bodyAngle(body);
    if (h > 2.25) {
      for (const sign of [-1, 1]) {
        const a = axis + sign * 0.78;
        const q = { x: body.x - Math.sin(a) * 0.84 * size, z: body.z - Math.cos(a) * 0.84 * size };
        const height = this.pile(q.x, q.z);
        if (height + 0.54 >= h || water(q.x, q.z, this.map)) continue;
        p = q;
        h = height;
        body.restAngle = a;
      }
    }
    body.fallLift = body.lift ?? this.pile(body.x, body.z);
    const floor = ground(body.x, body.z, this.map);
    const centre = ground(p.x, p.z, this.map);
    const far = this.level(2 * p.x - body.x, 2 * p.z - body.z);
    const near = this.level(body.x, body.z);
    // Freeze the supporting surface before adding this body to the grid.
    body.slope = clamp((near - far) / (1.68 * size), -0.42, 0.42);
    // The walkable mound spreads wider than the visible bodies. Settle
    // into the crest and limit overhang at the low end of the final pose.
    const endRise = Math.abs(body.slope) * 0.84 * size;
    const support = Math.min(near, far) + endRise - centre;
    body.lift = Math.max(0, Math.min(h * 0.94, support + 0.12 * size));
    if (body.fallLift > this.pile(body.x, body.z) + 0.65) {
      // A raised post supports its own casualties above the ground.
      body.lift = body.fallLift + floor - centre;
      body.slope = 0;
      return;
    }
    const sizeOfGrid = this.width * this.depth;
    this.heaps ??= new Uint8Array(sizeOfGrid);
    this.height ??= new Float32Array(sizeOfGrid);
    const u = p.x - this.left,
      v = p.z - this.front;
    const angle = bodyAngle(body),
      c = Math.cos(angle),
      s = Math.sin(angle);
    const width = (body.mounted ? 1.32 : 0.9 + h * 0.055) * size,
      length = (body.mounted ? 1.72 : 1.35 + h * 0.07) * size;
    const mass =
      ((body.mounted ? 0.53 : body.permanent ? 0.24 : body.impact === undefined ? 0.36 : 0.23) * size) / unit;
    for (let j = Math.ceil(v - length); j <= v + length; j++)
      for (let i = Math.ceil(u - length); i <= u + length; i++) {
        if (i < 0 || j < 0 || i >= this.width || j >= this.depth) continue;
        const x = i - u,
          z = j - v,
          d = ((x * c - z * s) / width) ** 2 + ((x * s + z * c) / length) ** 2;
        if (d >= 1) continue;
        const k = j * this.width + i;
        const weight = Math.round(mass * (1 - d));
        if (weight <= 0) continue;
        // Record the uncompressed contribution for removal in any order.
        (body.moundCells ??= []).push(k * 256 + weight);
        if (body.mounted) this.horseMass.set(k, (this.horseMass.get(k) ?? 0) + weight);
        this.loadCell(k, weight);
      }
    this.count++;
  }
  unearth(body: Corpse) {
    if (this.heaps && this.height && body.moundCells) {
      for (const cell of body.moundCells) {
        const k = Math.floor(cell / 256), weight = cell % 256;
        this.loadCell(k, -weight);
        if (body.mounted) {
          const left = (this.horseMass.get(k) ?? 0) - weight;
          if (left > 0) this.horseMass.set(k, left);
          else this.horseMass.delete(k);
        }
      }
      delete body.moundCells;
      this.count = Math.max(0, this.count - 1);
    }
    // Most rising bodies are still in the live list. Check the spatial
    // index before touching the chronological archive.
    const key = Math.floor(body.x / 12) + Math.floor(body.z / 12) * 4096;
    if (!this.patches.get(key)?.bodies.has(body)) return;
    this.index(body, true);
    const i = this.remains.indexOf(body);
    if (i < 0) return;
    // Once below capacity archive() appends, so unwrap a full ring first.
    if (this.oldest) {
      this.remains.push(...this.remains.splice(0, this.oldest));
      this.oldest = 0;
    }
    this.remains.splice(this.remains.indexOf(body), 1);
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
