import type { Man, Mob, Strain } from './battle';
import type { Point } from './world';

const key = (x: number, z: number) => Math.floor(x / 2) + 256 + (Math.floor(z / 2) + 256) * 512;
const neighbours = [-513, -512, -511, -1, 0, 1, 511, 512, 513];
const CONTACT = 1,
  LIVING = 2;

// Only position, size and two flags are read in the inner separation loop.
// Storing them together avoids chasing hundreds of thousands of references
// through differently shaped soldier, zombie and horse objects each tick.
// Keep double precision and iteration order, including movement earlier in
// this tick. The same neighbours must block in a replay and on both LAN seats.
export class Crowd {
  private heads = new Uint32Array(512 * 320);
  private counts = new Uint32Array(512 * 320);
  private active: number[] = [];
  private member = new Uint32Array(0);
  private x = new Float64Array(0);
  private z = new Float64Array(0);
  private scale = new Float64Array(0);
  private flags = new Uint8Array(0);
  pushX = 0;
  pushZ = 0;
  ahead = 0;
  side = 0;

  index(mobs: Mob[], strains: Record<Strain, { scale: number }>) {
    if (mobs.length > this.member.length) {
      const n = Math.max(512, mobs.length, 2 * this.member.length);
      this.member = new Uint32Array(n);
      this.x = new Float64Array(n);
      this.z = new Float64Array(n);
      this.scale = new Float64Array(n);
      this.flags = new Uint8Array(n);
    }
    // Each two-metre cell owns one contiguous slice for the tick. Avoid
    // clearing the whole map when the fighting is on one short front.
    const { counts, heads, active } = this;
    for (const n of active) counts[n] = heads[n] = 0;
    active.length = 0;
    for (const p of mobs) {
      const id = key(p.x, p.z);
      if (!counts[id]++) active.push(id);
    }
    let end = 0;
    for (const n of active) heads[n] = end += counts[n];
    for (let j = mobs.length - 1; j >= 0; j--) {
      const p = mobs[j];
      const i = --heads[key(p.x, p.z)];
      this.member[i] = j;
      p.crowdIndex = i;
      this.scale[i] = strains[p.kind].scale;
      this.moved(p);
    }
  }
  moved(p: Mob) {
    const i = p.crowdIndex!;
    this.x[i] = p.health > 0 ? p.x : Infinity;
    this.z[i] = p.z;
    this.flags[i] = (p.troop ? LIVING : 0) | (p.contact ? CONTACT : 0);
  }
  remove(p: Mob, mobs: Mob[]) {
    const i = p.crowdIndex;
    if (i !== undefined && mobs[this.member[i]] === p) this.x[i] = Infinity;
  }
  *near(p: Point, mobs: Mob[]) {
    const id = key(p.x, p.z);
    for (const offset of neighbours) {
      const start = this.heads[id + offset],
        end = start + this.counts[id + offset];
      for (let i = start; i < end; i++) yield mobs[this.member[i]];
    }
  }
  sample(p: Mob, mobs: Mob[], flow: boolean, fx: number, fz: number, blockers: (Man | Mob)[]) {
    const px = p.x,
      pz = p.z,
      id = key(px, pz),
      own = p.crowdIndex!;
    const { x, z, scale, flags, counts, member, heads } = this;
    const size = scale[own],
      army = flags[own] & LIVING;
    let sx = 0,
      sz = 0,
      ahead = 0,
      side = 0;
    for (let j = 0; j < neighbours.length; j++) {
      const k = id + neighbours[j],
        start = heads[k],
        end = start + counts[k];
      for (let i = start; i < end; i++) {
        const ax = px - x[i],
          az = pz - z[i],
          d = ax * ax + az * az,
          state = flags[i];
        if (flow && !(state & LIVING)) {
          const front = -ax * fx - az * fz,
            lateral = ax * fz - az * fx;
          // Test the three margins together. In a dense crowd, rejecting
          // each distance in turn costs more than these short products.
          if (Math.min(front - 0.18, 1.33 - Math.abs(lateral), 3.61 - d) > 0) {
            const load = (1.95 - front) * (state & CONTACT ? 1.6 : 1);
            ahead += load * Math.max(0, 1 - Math.abs(lateral));
            side += load * lateral;
          }
        }
        if (state & CONTACT && (state & LIVING) === army && d < 4 && i !== own) blockers.push(mobs[member[i]]);
        const gap = 0.46 * (size + scale[i]);
        if (d >= gap * gap || d > 1.7) continue;
        if (!d) {
          if (i !== own && !(army || state & LIVING)) sx += p.id < mobs[member[i]].id ? -1 : 1;
          continue;
        }
        const len = Math.sqrt(d),
          push = ((gap - len) * 8) / len;
        sx += ax * push;
        sz += az * push;
      }
    }
    this.pushX = sx;
    this.pushZ = sz;
    this.ahead = ahead;
    this.side = side;
  }
}
