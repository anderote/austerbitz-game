import type { Battle, Man } from './battle';
import { dimensions, local, pointAt, touches } from './engineering';
import { landmarks, type Feature } from './geography';
import { damageCamp, siteAt, type CampSite } from './rear';
import type { Depot } from './rival-camp';
import type { TorchKit } from './studies';
import type { Building } from './regiment';
import { clamp, type Point } from './world';

export type Structure = Feature | Building | CampSite | Depot;
export function flammable(f: Feature) {
  return (f.kind === 'house' || f.kind === 'mill') &&
    f.design !== 'grave' && f.design !== 'obelisk' && f.design !== 'balloon';
}

export function torchTarget(b: Battle, p: Point): Structure | undefined {
  const target = b.rivalCamp?.at(p);
  if (target) return target;
  const work = b.c.works.find(w => w.life > 0 && w.kind !== 'wire' && touches(w, p, 0.3));
  if (work) return work;
  const camp = siteAt(b.base, p);
  if (camp && !camp.walls) return camp;
  return landmarks(b.map).find(f =>
    flammable(f) && !b.ruins.has(f) &&
    Math.abs(p.x - f.x) <= f.w + 0.3 && Math.abs(p.z - f.z) <= f.d + 0.3);
}

export function structureHeight(t: Structure) {
  return 'height' in t ? t.height : 'floors' in t ? 2.65 * (t.floors ?? 1) + 1 : 3;
}
// Fraction of the roof height still supported by the burning walls.
export function roofScale(progress: number) {
  return 1 - .96 * clamp((progress - .66) / .2, 0, 1) ** 2;
}
export function size(t: Structure) {
  if ('depth' in t) return { w: t.w, d: t.depth };
  return 'height' in t ? t : dimensions(t.kind, t);
}

// The collision grid blocks the interior. Aim at the accessible face.
export function nearWall(t: Structure, from: Point) {
  const { w, d } = size(t);
  const p = local(t, from);
  const x = w + 1.15, z = d + 1.15;
  return Math.abs(p.x) / x > Math.abs(p.z) / z
    ? pointAt(t, p.x < 0 ? -x : x, clamp(p.z, -d, d))
    : pointAt(t, clamp(p.x, -w, w), p.z < 0 ? -z : z);
}

export class BuildingFire {
  private duration = new WeakMap<Structure,number>();
  readonly cooled = new Set<Feature>();
  readonly ashes = new Map<Structure, number>();
  progress(t: Structure, now: number) {
    const start = this.burning.get(t);
    if (start === undefined) return this.ashes.has(t) ? 1 : 0;
    return clamp('height' in t ? (now - start) * (this.torch.get(t)?.power ?? 1) / (this.duration.get(t) ?? 10) : 1 - t.life / t.max, 0, 1);
  }
  readonly burning = new Map<Structure, number>();
  private source = new WeakMap<Structure, Man>();
  private torch = new WeakMap<Structure, {owner: Man; power: number; wet: number}>();
  extinguish(t:Feature) {
    if(!this.burning.delete(t))return false;
    this.cooled.add(t);
    this.source.delete(t);
    this.torch.delete(t);
    this.duration.delete(t);
    return true;
  }
  light(t: Structure, now: number, owner?: Man, kit?: TorchKit, seconds=10) {
    if (this.burning.has(t) || this.ashes.has(t)) return;
    if ('height' in t)this.cooled.delete(t);
    if (seconds!==10) this.duration.set(t,seconds);
    if (owner && kit) this.torch.set(t, {owner, power:kit.power, wet:kit.wet});
    else if (owner) this.source.set(t, owner);
    this.burning.set(t, now);
  }
  ignite(b: Battle, at: Point, radius: number, owner?: Man) {
    // Measure against the nearest wall, including the corners of rotated works.
    const light = (t: Structure) => {
      if (this.burning.has(t)) return;
      const { w, d } = size(t);
      const q = local(t, at);
      if (Math.max(0, Math.abs(q.x) - w) ** 2 + Math.max(0, Math.abs(q.z) - d) ** 2 <= radius ** 2)
        this.light(t, b.time, owner);
    };
    // A stray incendiary cannot set the firing side's own works alight.
    if (!owner) for (const w of b.c.works) if (w.life > 0 && w.kind !== 'wire') light(w);
    if (!owner) for (const c of b.base) if (c.life > 0 && !c.walls) light(c);
    if (b.rivalCamp && !(owner && (b.rivalCamp.seized || b.ceasefire))) for (const t of b.rivalCamp.buildings) if (t.life > 0) light(t);
    for (const f of landmarks(b.map)) if (flammable(f) && !b.ruins.has(f)) light(f);
  }
  touches(p: Point) {
    for (const t of this.burning.keys()) {
      const { w, d } = size(t);
      const q = local(t, p);
      if (Math.abs(q.x) <= w + 0.75 && Math.abs(q.z) <= d + 0.75) return this.torch.get(t) ?? this.source.get(t) ?? true;
    }
    return false;
  }
  update(b: Battle, dt: number) {
    for (const [target, start] of this.burning) {
      if ('height' in target) {
        if (!b.ruins.has(target)) {
          if ((b.time - start) * (this.torch.get(target)?.power ?? 1) < (this.duration.get(target) ?? 10)) continue;
          b.collapseBuilding(target);
        }
      } else if (target.life > 0) {
        const damage = dt * (this.torch.get(target)?.power ?? 1) * target.max / 10;
        if ('section' in target) b.rivalCamp?.damage(b, target, damage);
        else if ('depth' in target) damageCamp(b, target, damage);
        else {
          target.life = Math.max(0, target.life - damage);
          if (!target.life) b.collapseBuilding(target);
        }
        if (target.life > 0) continue;
      }
      this.ashes.set(target, b.time);
      this.burning.delete(target);
      this.source.delete(target);
      this.torch.delete(target);
    }
  }
}
