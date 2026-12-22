import { size } from './building-fire';
import { pointAt } from './engineering';
import type { Battle, Mob } from './battle';
import type { Navigation } from './navigation';
import { Spatial } from './spatial';
import { dist2, type Point } from './world';

// Which errands are still worth the risk? Count live undead, never the
// friendly ranks or opposing regulars. Share the last survey between both
// medical services, scattered packs and colour guards.
const living = (m: Mob) => m.health > 0;
export class RescueRoutes {
  private grid = new Spatial<Mob>();
  private flames: Point[] = [];
  private undead: Mob[] = [];
  private survey = -1;
  private count = -1;
  private wide?: Uint8Array;
  private close?: Uint8Array;
  private refreshClose = true;
  private refreshWide = true;
  private dense: Mob[] = [];
  private terrain?: Navigation;
  private revision = -1;
  private dirty = true;
  constructor(private b: Battle) {}

  private refresh() {
    const { time, mobs } = this.b;
    if (time < this.survey && (this.count === mobs.length || (this.count > 16 && mobs.length > 16))) return;
    this.survey = time + 0.3;
    this.count = mobs.length;
    this.undead.length = 0;
    for (const m of mobs) if (!m.troop && m.health > 0) this.undead.push(m);
    this.flames.length = 0;
    for (const t of this.b.pyres.woods.flames) this.flames.push(t);
    for (const site of this.b.pyres.sites)
      if (site.fire) for (const h of site.fire.cells.values()) if (h.until > time) this.flames.push(h);
    this.grid.update(this.undead);
    this.dirty = true;
  }

  swarmed(p: Point) {
    if (this.b.mobs.length < 5) return false;
    this.refresh();
    if (this.undead.length < 5) return false;
    return this.grid.crowded(p, 9, 5, 14, 10, living);
  }

  exposed(a: Point, to: Point) {
    if (this.swarmed(a) || this.swarmed(to)) return true;
    if (this.undead.length < 5) return false;
    const n = Math.ceil(Math.sqrt(dist2(a, to)) / 5);
    for (let i = 1; i < n; i++)
      if (this.swarmed({ x: a.x + ((to.x - a.x) * i) / n, z: a.z + ((to.z - a.z) * i) / n })) return true;
    return false;
  }

  // Prefer a wide detour. Where isolated stragglers leave too little room,
  // the narrower mask still avoids melee reach and every concentration.
  private avoidFire(nav: Navigation, mask: Uint8Array) {
    if (this.flames.length) nav.avoiding(this.flames, 3.4, mask, true);
    for (const t of this.b.pyres.buildings.burning.keys()) {
      // A litter extends past its centre. Mark the full burning perimeter.
      const { w, d } = size(t);
      for (const side of [-1, 1]) {
        const edge: Point[] = [];
        for (let x = -w; x <= w; x += 2) edge.push(pointAt(t, x, side * d));
        for (let z = -d; z <= d; z += 2) edge.push(pointAt(t, side * w, z));
        nav.avoiding(edge, 2.6, mask, true);
      }
    }
  }
  mask(nav: Navigation, narrow = false) {
    // The hospital dispatches after a volley, before Battle compacts the
    // mob list. A survey made earlier in this tick can still contain the
    // patient as the last threat at the pickup.
    if (this.undead.length <= 16 && this.undead.some(m => !living(m))) this.survey = -1;
    this.refresh();
    if (!this.undead.length && !this.flames.length && !this.b.pyres.buildings.burning.size) return;
    if (this.dirty || nav !== this.terrain || nav.revision !== this.revision) {
      this.revision = nav.revision;
      this.terrain = nav;
      this.refreshWide = this.refreshClose = true;
      this.dirty = false;
    }
    if (!narrow) {
      if (this.refreshWide) {
        this.wide = nav.avoiding(this.undead, 8.5, this.wide);
        this.avoidFire(nav, this.wide);
        this.refreshWide = false;
      }
      return this.wide;
    }
    if (this.refreshClose || !this.close) {
      this.refreshClose = false;
      // Paint either the close or the wide circle once for each threat.
      this.dense.length = 0;
      const sparse: Mob[] = [];
      for (const p of this.undead) (this.swarmed(p) ? this.dense : sparse).push(p);
      this.close = nav.avoiding(sparse, 3.25, this.close);
      this.avoidFire(nav, this.close);
      if (this.dense.length) nav.avoiding(this.dense, 9, this.close, true);
    }
    return this.close;
  }
}
