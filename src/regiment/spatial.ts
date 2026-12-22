import type { Flight } from './flight';
import type { Point } from './world';

// A radius query is only the broad phase. The caller still checks distance,
// cover and body size. Reuse cells, and consume the result before the next
// query on this grid. Leave room for wide fields and their flanks.
const step = 8,
  stride = 128;
const cell = (v: number) => Math.floor(v / step);
const key = (x: number, z: number) => x + 64 + (z + 80) * stride;
export class Spatial<T extends Point> {
  private cells: T[][] = new Array(stride * 112);
  private active: T[][] = [];
  private result: T[] = [];
  private readonly empty: T[] = [];
  private cachedLeft = NaN;
  private cachedRight = NaN;
  private cachedFront = NaN;
  private cachedBack = NaN;
  private minX = Infinity;
  private maxX = -Infinity;
  private minZ = Infinity;
  private maxZ = -Infinity;
  update(actors: readonly T[], extra?: readonly T[]) {
    this.cachedLeft = NaN;
    this.result.length = 0;
    for (const bucket of this.active) bucket.length = 0;
    this.active.length = 0;
    let left = Infinity,
      right = -Infinity,
      front = Infinity,
      rear = -Infinity;
    const n = actors.length;
    for (let i = 0; i < n + (extra?.length ?? 0); i++) {
      const p = i < n ? actors[i] : extra![i - n];
      const x = cell(p.x),
        z = cell(p.z);
      const bucket = (this.cells[key(x, z)] ??= [] as T[]);
      if (!bucket.length) this.active.push(bucket);
      bucket.push(p);
      if (x < left) left = x;
      if (x > right) right = x;
      if (z < front) front = z;
      if (z > rear) rear = z;
    }
    this.minX = left;
    this.maxX = right;
    this.minZ = front;
    this.maxZ = rear;
  }
  private query(x0: number, z0: number, x1: number, z1: number) {
    const out = this.result;
    const front = Math.max(this.minZ, cell(z0)),
      back = Math.min(this.maxZ, cell(z1));
    if (front > back) return this.empty;
    const left = Math.max(this.minX, cell(x0)),
      right = Math.min(this.maxX, cell(x1));
    if (left > right) return this.empty;
    // Adjacent troops often search precisely the same rectangle. Only
    // reuse the broad-phase list. Health, aim and claims are still live.
    if (
      left === this.cachedLeft &&
      right === this.cachedRight &&
      front === this.cachedFront &&
      back === this.cachedBack
    )
      return out;
    this.cachedLeft = left;
    this.cachedRight = right;
    this.cachedFront = front;
    this.cachedBack = back;
    let n = 0;
    for (let z = front; z <= back; z++) {
      const stop = key(right, z);
      for (let k = key(left, z); k <= stop; k++) {
        const list = this.cells[k];
        if (list) for (let i = 0; i < list.length; i++) out[n++] = list[i];
      }
    }
    out.length = n;
    return out;
  }
  // A threat test needs five matches, even if there are thousands in range.
  // Start in the caller's own cell. Do not copy every member of every cell or
  // invalidate a broad-phase list already in use by a different caller.
  crowded(
    p: Point,
    close: number,
    minClose: number,
    wide: number,
    minWide: number,
    live: (body: T) => boolean,
  ) {
    const x0 = cell(p.x),
      z0 = cell(p.z),
      n = Math.ceil(wide / step);
    let a = 0,
      b = 0;
    for (let r = 0; r <= n; r++) {
      for (let z = z0 - r; z <= z0 + r; z++) {
        const stride = Math.abs(z - z0) === r ? 1 : r * 2;
        for (let x = x0 - r; x <= x0 + r; x += stride) {
          const list = this.cells[key(x, z)];
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const q = list[i];
            const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
            if (d >= wide * wide || !live(q)) continue;
            if ((d < close * close && ++a >= minClose) || ++b >= minWide) return true;
          }
        }
      }
    }
    return false;
  }
  // A volley only needs one visible enemy on the correct side. Stop
  // scanning as soon as the first file has a shot, without collecting a
  // potentially very large rectangle or changing an in-flight near list.
  some(p: Point, radius: number, accept: (actor: T) => boolean) {
    const lo = Math.max(this.minZ, cell(p.z - radius)),
      hi = Math.min(this.maxZ, cell(p.z + radius));
    const left = Math.max(this.minX, cell(p.x - radius)),
      right = Math.min(this.maxX, cell(p.x + radius));
    if (left > right) return false;
    for (let z = lo; z <= hi; z++) {
      const end = key(right, z);
      for (let k = key(left, z); k <= end; k++) {
        const bucket = this.cells[k];
        if (bucket) for (let i = 0; i < bucket.length; i++) if (accept(bucket[i])) return true;
      }
    }
    return false;
  }
  near(p: Point, radius: number) {
    return this.query(p.x - radius, p.z - radius, p.x + radius, p.z + radius);
  }
  along(shot: Flight, dt: number) {
    const t = Math.min(1, shot.t + dt / shot.duration);
    const x = shot.from.x + (shot.end.x - shot.from.x) * t,
      z = shot.from.z + (shot.end.z - shot.from.z) * t;
    return this.query(
      Math.min(shot.x, x) - 1.65,
      Math.min(shot.z, z) - 1.65,
      Math.max(shot.x, x) + 1.65,
      Math.max(shot.z, z) + 1.65,
    );
  }
}

// Small sets of sources with a fixed reach (walls, officers) queried by
// thousands of moving figures. Put each source in all cells it can affect
// in insertion order. Every lookup then visits a single list, with no copy.
const district = (v: number) => Math.floor(v / 20) + 32;
export class Vicinity<T extends Point> {
  private readonly groups: T[][] = new Array(64 * 64);
  private readonly occupied: T[][] = [];
  clear() {
    for (const group of this.occupied) group.length = 0;
    this.occupied.length = 0;
  }
  add(point: T, reach: number) {
    const left = district(point.x - reach),
      right = district(point.x + reach);
    const start = district(point.z - reach),
      end = district(point.z + reach);
    for (let z = start; z <= end; z++)
      for (let x = left; x <= right; x++) {
        const group = (this.groups[z * 64 + x] ??= []);
        if (!group.length) this.occupied.push(group);
        group.push(point);
      }
  }
  at(p: Point): readonly T[] | undefined {
    return this.groups[district(p.z) * 64 + district(p.x)];
  }
}
