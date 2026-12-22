import { flammable } from './building-fire';
import type { FieldOrders } from './field-orders';
import { landmarks, type Feature } from './geography';
import { dist2, type Point } from './world';

// A district fire has a front. A chain of men from a safe water supply can
// clear it one house at a time. Towns still belong to the battle's normal
// fire, damage and pathfinding simulation.
export class WaterChain {
  private readonly district: Feature[];
  private readonly caught = new Set<Feature>();
  private readonly saved = new Set<Feature>();
  private last = 0;
  private next = 0;
  private readonly depot: Point;
  private wind = 1;
  private readonly city: boolean;
  constructor(private readonly o: FieldOrders) {
    const { b, sites } = o;
    this.city = o.script.engagement === 'inferno';
    this.depot = this.city ? sites.seat : sites.line;
    this.wind = b.c.seed & 1 ? 1 : -1;
    this.district = landmarks(b.map).filter(
      (f) => flammable(f) && !b.ruins.has(f) && f.finish !== 'cathedral' && f.finish !== 'belfry',
    );
    if (this.city) {
      // Red roofs beyond the district show where the wind is coming from.
      const other = o.posting ? sites.orchard : sites.gate;
      this.light(other, 25);
      this.light(other, 36);
    }
    this.light(this.depot, 105);
    this.light(this.depot, 86);
    this.next = b.time + 13;
  }
  private light(point: Point, seconds: number) {
    const { b } = this.o,
      fires = b.pyres.buildings;
    let best: Feature | undefined,
      d = 40 ** 2;
    for (const f of this.district) {
      if (this.caught.has(f) || fires.burning.has(f) || b.ruins.has(f)) continue;
      const next = dist2(f, point);
      if (next < d) {
        best = f;
        d = next;
      }
    }
    if (!best) return;
    this.caught.add(best);
    fires.light(best, b.time, undefined, undefined, seconds);
  }
  ember(f: Feature) {
    if (this.district.includes(f)) this.caught.add(f);
  }
  private reach(q: Feature) {
    return dist2(q, this.depot) < 42 ** 2;
  }
  get standing() {
    return this.saved.size;
  }
  get alight() {
    let total = 0;
    for (const f of this.caught) if (this.reach(f) && this.o.b.pyres.buildings.burning.has(f)) total++;
    return total;
  }
  begin() {
    this.light(this.depot, 64);
    this.next = this.o.b.time + 10;
  }
  update() {
    const { b } = this.o;
    if (b.time < this.next || this.caught.size >= (this.city ? 14 : 7)) return;
    this.next = b.time + 10 + Math.round(b.weather.wet * 15);
    if (b.weather.rain > 0.58) return;
    const fires = b.pyres.buildings;
    let front: Feature | undefined;
    for (const f of this.caught) if (this.reach(f) && fires.burning.has(f)) front = f;
    const origin = front ?? this.depot;
    this.light({ x: origin.x + this.wind * 10, z: origin.z - 5 }, 53);
    if (this.city && this.caught.size % 4 === 0) {
      this.wind *= -1;
      b.message('The wind has turned · Embers crossing the street');
    }
  }
  pour(ratio: number) {
    const { b } = this.o;
    // Progress lost to a contested post must never put out a second fire
    // simply by repeating a second of work.
    if (ratio < 1 && ratio < this.last + 0.24) return;
    this.last = ratio;
    const reachable = this.district
      .filter((f) => this.reach(f) && b.pyres.buildings.burning.has(f) && !b.ruins.has(f))
      .sort((a, c) => dist2(a, this.depot) - dist2(c, this.depot));
    for (const f of reachable) {
      if (b.pyres.buildings.extinguish(f)) {
        this.saved.add(f);
        b.effects.push({ kind: 'splash', x: f.x, z: f.z + f.d, size: 2 });
        if (ratio < 1) break;
      }
    }
  }
}
