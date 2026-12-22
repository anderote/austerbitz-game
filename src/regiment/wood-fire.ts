import type { Battle, Man } from './battle';
import { flammable } from './building-fire';
import { country, landmarks } from './geography';
import { groveTrees, type Tree } from './groves';
import { touches } from './engineering';
import { Spatial } from './spatial';
import { dist2, water, type Point } from './world';

type Flame = Tree & {
  owner?: Man;
  since: number;
  until: number;
  jump: number;
  smoke: number;
  generation: number;
};

// A corpse fire must burn against timber for several seconds. A bare flare,
// a burning roof across a road, or blue flame cannot start a forest fire.
export class WoodFire {
  readonly flames: Flame[] = [];
  readonly stumps: Tree[] = [];
  private fires = new Set<Tree>();
  private trees?: Spatial<Tree>;
  private review = 0;
  private roofs = 0;
  private heads = 0;
  private readonly max = 42;
  private stand(b: Battle) {
    if (!this.trees) {
      const trees =
        country(b.map)?.features.flatMap((f) => (f.kind === 'grove' ? groveTrees(f, b.map) : [])) ?? [];
      this.trees = new Spatial<Tree>();
      this.trees.update(trees);
    }
    return this.trees;
  }
  private spark(b: Battle, at: Point, r: number, owner?: Man, generation = 0) {
    const wind = b.duty?.air.wind ?? 0;
    if (this.fires.size < this.max && this.flames.length < 14) {
      let closest: Tree | undefined,
        best = Infinity;
      for (const t of this.stand(b).near(at, r + 1)) {
        if (this.fires.has(t)) continue;
        const d = dist2(at, t);
        const downwind = (t.x - at.x) * wind;
        const cost = d - 0.92 * downwind;
        if (
          cost >= best ||
          d > (r + Math.max(-1, Math.min(0.7, 0.27 * downwind))) ** 2 ||
          b.engineering.felled(t) ||
          b.c.works.some((w) => w.life > 0 && touches(w, t, 1.55)) ||
          water((t.x + at.x) / 2, (t.z + at.z) / 2, b.map) ||
          !b.roads.clear(at, t)
        )
          continue;
        closest = t;
        best = cost;
      }
      if (closest) {
        this.fires.add(closest);
        this.flames.push({
          ...closest,
          owner,
          since: b.time,
          until: b.time + 12 + closest.h,
          jump: b.time + 3.2,
          smoke: b.time + 1.5,
          generation,
        });
        if (this.fires.size === 1) b.message('The wood has caught fire · Watch the wind');
      }
    }
    // Only neighbouring walls can catch. Keep water-party rescues final.
    if (this.roofs >= 6) return;
    const fires = b.pyres.buildings;
    for (const f of landmarks(b.map)) {
      if (
        !flammable(f) ||
        fires.burning.has(f) ||
        fires.cooled.has(f) ||
        b.ruins.has(f) ||
        f.finish === 'belfry' ||
        f.finish === 'cathedral'
      )
        continue;
      const gap = Math.hypot(
        Math.max(0, Math.abs(at.x - f.x) - f.w),
        Math.max(0, Math.abs(at.z - f.z) - f.d),
      );
      if (gap > (generation ? 3.6 : 2.25)) continue;
      fires.light(f, b.time, owner, undefined, 22);
      this.roofs++;
      if (this.roofs === 1) b.message('Embers on a nearby roof', true);
      b.orders?.chain?.ember(f);
      break;
    }
  }
  touches(p: Point) {
    for (const t of this.flames)
      if (Math.abs(t.x - p.x) <= 2.35 && dist2(t, p) < 2.35 ** 2) return t.owner ?? true;
    return false;
  }
  update(b: Battle) {
    if (b.time < this.review || !b.c.route) return;
    this.review = b.time + 0.56;
    const rain = b.weather.rain,
      winter = country(b.map)?.season === 'winter';
    const dry = rain < 0.5 && !winter && b.plan.weather !== 'Whiteout';
    for (let i = this.flames.length - 1; i >= 0; i--) {
      const t = this.flames[i];
      if (rain > 0.65) t.until -= 0.68;
      if (b.time >= t.until || b.engineering.felled(t)) {
        this.flames.splice(i, 1);
        b.engineering.burnTree(t);
        this.stumps.push(t);
        const { ash } = b.pyres;
        if (ash.length >= 768) ash.shift();
        ash.push({ x: t.x, z: t.z, time: b.time, angle: t.j });
        continue;
      }
      if (t.smoke <= b.time) {
        t.smoke = b.time + 2.9;
        b.duty?.air.cloud(t, false);
      }
      if (dry && t.jump <= b.time && t.generation < 4) {
        t.jump += 7;
        this.spark(b, t, 5.1, t.owner, t.generation + 1);
      }
    }
    if (!dry || this.heads >= 12 || this.fires.size >= this.max) return;
    let checks = 0;
    for (const s of b.pyres.sites)
      if (s.fire?.lit) {
        for (const h of s.fire.cells.values()) {
          if (h.until <= b.time || h.load <= 0 || h.sparked || b.time - h.since < 3.25 + 2 * b.weather.wet)
            continue;
          h.sparked = true;
          const count = this.roofs + this.fires.size;
          this.spark(b, h, 3.4, s.owner);
          if (this.roofs + this.fires.size > count && ++this.heads >= 12) return;
          if (++checks >= 14) return;
        }
      }
  }
}
