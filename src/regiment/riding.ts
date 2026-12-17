import type { Man, Mob } from './battle';
import type { Navigation } from './navigation';
import { clamp, dist2, type Point } from './world';

// Radians per metre, shared by the simulation and planted hoof poses.
export const horseCadence = (fast: boolean) => fast ? 1.39 : 2.48;
export const gallopSpeed = 4.4;

// Only nearby undead in the same open space can pin a horse. Count the
// occupied quarters as well as bodies so an open flank still offers an exit.
export function encirclement(p: Man, near: Iterable<Mob>, nav: Navigation) {
  let n = 0,
    sectors = 0;
  for (const z of near) {
    if (z.troop || z.health <= 0) continue;
    const dx = z.x - p.x,
      dz = z.z - p.z;
    if (dx * dx + dz * dz > 3.97 || !nav.clear(p, z)) continue;
    const sector = 1 << ((dx > 0 ? 1 : 0) + (dz > 0 ? 2 : 0));
    sectors |= sector;
    n += z.kind === 'brute' ? 2 : 1;
    if (n >= 8 && sectors === 15) return 1;
  }
  const quarters =
    Number(!!(sectors & 1)) + Number(!!(sectors & 2)) + Number(!!(sectors & 4)) + Number(!!(sectors & 8));
  return clamp((n - 2) * 0.135 + Math.max(0, quarters - 2) * 0.2, 0, 1);
}

// Momentum follows distance actually covered, so ordering a trapped horse
// to move is never enough by itself. Congestion drains momentum quickly.
export function gallop(momentum: number, speed: number, press: number, dt: number) {
  const target = clamp((speed - 2.1) / 3.7, 0, 1) * (1 - press);
  return momentum + clamp(target - momentum, -dt * (2.4 + press * 3), dt * 1.85);
}
export function undeadContact(p: Man) {
  const k = p.gallop ?? 0,
    press = p.press ?? 0;
  return (1.17 + press * 1.72) * (1 - 0.81 * k);
}
export function rideStatus(p: Man) {
  if ((p.press ?? 0) > 0.55) return 'Swarmed';
  if (p.pursuit?.troop?.unit.retreat) return 'Pursuing rout';
  if ((p.gallop ?? 0) > 0.52) return 'Galloping';
  if (p.pursuit) return 'Pursuing';
  return p.moving ? 'Riding' : 'Ready';
}

// A right-click tracks the original opposing regiment, or the knot of
// undead around the clicked figure. New arrivals do not extend the order.
export type Charge = {
  targets: Mob[];
  next: number;
};
export function chargeGroup(target: Mob, mobs: readonly Mob[], front: number): Charge {
  const unit = target.troop?.unit;
  return {
    targets: mobs.filter(
      (m) =>
        m.health > 0 && m.z >= front && (unit ? m.troop?.unit === unit : !m.troop && dist2(m, target) <= 100),
    ),
    next: 0,
  };
}
export function regroupCharge(c: Charge, mark: Mob | undefined, front: number, center: Point) {
  let best: Mob | undefined,
    cost = Infinity,
    n = 0;
  for (const m of c.targets) {
    if (m.health <= 0 || m.z < front) continue;
    c.targets[n++] = m;
    const d = m === mark ? -1 : dist2(m, center);
    if (d < cost) {
      best = m;
      cost = d;
    }
  }
  c.targets.length = n;
  return best;
}
// Assign the nearest reachable files first. Riders on opposite flanks
// meet different targets rather than collapsing on the clicked figure.
export function chargeTarget(p: Man, order: Charge, mark: Mob, chasers: Map<Mob, number>, nav: Navigation) {
  let best: Mob | undefined,
    priority = Infinity;
  for (const m of order.targets) {
    if (m.health <= 0) continue;
    const d = dist2(p, m);
    const weight =
      Math.sqrt(d) + 7.8 * (chasers.get(m) ?? 0) - (p.pursuit === m ? 2.8 : 0) - (m === mark ? 2 : 0);
    if (weight >= priority) continue;
    priority = weight;
    best = m;
  }
  if (best && nav.clear(p, best)) return best;
  // A second choice alongside a blocked file is often already in reach.
  priority = Infinity;
  best = undefined;
  for (const m of order.targets) {
    if (m.health <= 0) continue;
    const d = dist2(p, m);
    if (d > 100) continue;
    const weight = d + 34 * (chasers.get(m) ?? 0);
    if (weight < priority && nav.clear(p, m)) {
      best = m;
      priority = weight;
    }
  }
  return best;
}
export function chargePoint(m: Mob, from: Point) {
  const t = Math.min(1.25, Math.sqrt(dist2(m, from)) / 14);
  return { x: m.x + clamp(m.vx * t, -9, 9), z: m.z + clamp(m.vz * t, -11, 11) };
}
