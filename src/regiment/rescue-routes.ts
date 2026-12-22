import type { Battle, Mob } from './battle';
import type { Navigation } from './navigation';
import { Spatial } from './spatial';
import { dist2, type Point } from './world';

// Which errands are still worth the risk? Count live undead, never the
// friendly ranks or opposing regulars. Share the last survey between both
// medical services, scattered packs and colour guards.
export class RescueRoutes {
  private grid = new Spatial<Mob>();
  private undead: Mob[] = [];
  private survey = -1;
  private count = -1;
  private wide?: Uint8Array;
  private close?: Uint8Array;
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
    this.grid.update(this.undead);
    this.dirty = true;
  }

  swarmed(p: Point) {
    this.refresh();
    if (this.undead.length < 5) return false;
    let close = 0,
      crowd = 0;
    for (const m of this.grid.near(p, 14)) {
      if (m.health <= 0) continue;
      const d = dist2(m, p);
      if ((d < 9 ** 2 && ++close >= 5) || (d < 14 ** 2 && ++crowd >= 10)) return true;
    }
    return false;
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
  mask(nav: Navigation, narrow = false) {
    this.refresh();
    if (!this.undead.length) return;
    if (this.dirty || nav !== this.terrain || nav.revision !== this.revision) {
      this.revision = nav.revision;
      this.terrain = nav;
      this.wide = nav.avoiding(this.undead, 8.5, this.wide);
      this.close = undefined;
      this.dirty = false;
    }
    if (!narrow) return this.wide;
    if (!this.close) {
      const dense = this.undead.filter((p) => this.swarmed(p));
      this.close = nav.avoiding(this.undead, 3.25);
      if (dense.length) nav.avoiding(dense, 9, this.close, true);
    }
    return this.close;
  }
}
