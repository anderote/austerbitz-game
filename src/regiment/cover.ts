import type { Surface } from './surface';
import { isPost } from './defences';
import { landmarks, type Feature } from './geography';
import { gateHalfWidth, gateTravel, redoubtTower, pointAt, type GateState } from './engineering';
import type { Building } from './regiment';
import { ground, type Point } from './world';

type Block = Point & {
  site?: Building;
  cos: number;
  sin: number;
  width: number;
  depth: number;
  bottom: number;
  top: number;
  leaf?: GateState;
  brokenSide?: boolean;
};

// Low walls give cover and let the defenders fire. The tall parts of the forts
// are solid. Cache their transforms once rather than testing rendered triangles.
export class Cover {
  private readonly blocks: Block[] = [];
  private x = NaN;
  private z = NaN;
  private base = 0;
  constructor(
    private map: number,
    works: Building[],
    gates: Map<Building, GateState>,
    readonly surface?: Surface,
    ruins?: ReadonlySet<Feature>,
    gate?: Feature,
  ) {
    for (const f of gate ? [...landmarks(map), gate] : landmarks(map))
      if (!ruins?.has(f)) this.blocks.push({
        x: f.x,
        z: f.z,
        cos: 1,
        sin: 0,
        width: f.w,
        depth: f.d,
        bottom: -Infinity,
        top: ground(f.x, f.z, map) + f.height,
      });
    for (const site of works) {
      const cos = Math.cos(site.angle || 0),
        sin = Math.sin(site.angle || 0);
      const box = (
        p: Point,
        width: number,
        depth: number,
        bottom: number,
        top: number,
        leaf?: GateState,
        brokenSide = false,
      ) => {
        this.blocks.push({ x: p.x, z: p.z, site, cos, sin, width, depth, bottom, top, leaf, brokenSide });
      };
      if (site.kind === 'barracks') box(site, 2.77, 1.95, -Infinity, ground(site.x, site.z, map) + 2.9);
      if (
        isPost(site) &&
        site.kind !== 'redoubt' &&
        (site.kind === 'farmhouse' || site.kind === 'remount' || (site.tier ?? 1) >= 3)
      ) {
        for (const side of [-1, 1]) {
          const base = pointAt(site, side * 9.88, 3.87);
          box(
            base,
            1.275,
            2.48,
            -Infinity,
            ground(base.x, base.z, map) +
              (site.kind === 'farmhouse' ? 4.8 : 2.7) +
              ((site.tier ?? 1) > 3 ? 2.8 : 0),
          );
        }
      }
      if (site.kind === 'gate') {
        const y = ground(site.x, site.z, map);
        for (const side of [-1, 1]) box(pointAt(site, side * 2.91), 0.73, 0.78, -Infinity, y + 4.12);
        box(site, gateHalfWidth, 0.49, y + 3.13, y + 3.61);
        box(site, gateHalfWidth, 0.16, y - 0.14, y + 2.43, gates.get(site));
      }
      if (site.kind === 'redoubt')
        for (const side of [-1, 1]) {
          const p = redoubtTower(site, side);
          box(p, 1.06, 1.06, -Infinity, ground(p.x, p.z, map) + 3.38, undefined, side === 1);
        }
    }
  }

  clear(from: Point & { lift?: number }, to: Point & { lift?: number }, lob = false) {
    if (!this.surface && !this.blocks.length) return true;
    // Reuse the fixed terrain under a stationary figure and still apply
    // its current lift when testing each candidate.
    if (from.x !== this.x || from.z !== this.z) {
      this.x = from.x;
      this.z = from.z;
      this.base = ground(from.x, from.z, this.map);
    }
    const y = this.base + (from.lift ?? 0) + 1.48;
    const h = ground(to.x, to.z, this.map) + (to.lift ?? 0) + 0.92;
    const d2 = (to.x - from.x) ** 2 + (to.z - from.z) ** 2;
    const arc = lob ? 4 * Math.min(6, Math.sqrt(d2) * 0.105) : 0.55;
    if (this.surface && d2 > 2.25 && !this.surface.visible(from.x, from.z, y, to.x, to.z, h, arc))
      return false;
    if (!this.blocks.length) return true;
    if (lob && d2 > 100) {
      const mx = (from.x + to.x) * 0.5,
        mz = (from.z + to.z) * 0.5,
        my = (y + h) * 0.5 + arc * 0.25;
      return (
        this.first(from.x, from.z, y, mx, mz, my) === Infinity &&
        this.first(mx, mz, my, to.x, to.z, h) === Infinity
      );
    }
    return this.first(from.x, from.z, y, to.x, to.z, h) === Infinity;
  }
  // Clip a segment against each rotated volume. Return its first contact as
  // a fraction of this step, for comparison with creature and terrain hits.
  first(x: number, z: number, y: number, u: number, v: number, h: number) {
    const dx = u - x,
      dz = v - z,
      dy = h - y;
    const west = Math.min(x, u) - 2.4,
      east = Math.max(x, u) + 2.4,
      north = Math.min(z, v) - 2.4,
      south = Math.max(z, v) + 2.4;
    let first = Infinity;
    for (const b of this.blocks) {
      if (
        b.x + b.width < west ||
        b.x - b.width > east ||
        b.z + b.depth < north ||
        b.z - b.depth > south ||
        (b.site && b.site.life <= 0)
      )
        continue;
      const lift = b.leaf ? b.leaf.lift * gateTravel : 0;
      const top = b.top + lift - (b.brokenSide && b.site && b.site.life < b.site.max * 0.33 ? 1.68 : 0),
        bottom = b.bottom + lift;
      if ((y > top && h > top) || (y < bottom && h < bottom)) continue;
      const rx = x - b.x,
        rz = z - b.z;
      let enter = 0,
        exit = Math.min(1, first);
      const a = rx * b.cos + rz * b.sin,
        da = dx * b.cos + dz * b.sin;
      if (Math.abs(da) < 1e-9) {
        if (Math.abs(a) > b.width) continue;
      } else {
        const l = (-b.width - a) / da,
          r = (b.width - a) / da;
        enter = Math.max(enter, Math.min(l, r));
        exit = Math.min(exit, Math.max(l, r));
        if (enter > exit) continue;
      }
      const c = rz * b.cos - rx * b.sin,
        dc = dz * b.cos - dx * b.sin;
      if (Math.abs(dc) < 1e-9) {
        if (Math.abs(c) > b.depth) continue;
      } else {
        const l = (-b.depth - c) / dc,
          r = (b.depth - c) / dc;
        enter = Math.max(enter, Math.min(l, r));
        exit = Math.min(exit, Math.max(l, r));
        if (enter > exit) continue;
      }
      if (Math.abs(dy) > 1e-9) {
        const l = (bottom - y) / dy,
          r = (top - y) / dy;
        enter = Math.max(enter, Math.min(l, r));
        exit = Math.min(exit, Math.max(l, r));
      }
      if (enter <= exit) first = enter;
    }
    return first;
  }
}
