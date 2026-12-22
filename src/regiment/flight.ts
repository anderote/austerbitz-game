import { bursts, piecePower, type Shell } from './battery-orders';
import { sameArmy, type Bearer } from './bearers';
import type { Cover } from './cover';
import type { Man, Mob } from './battle';
import { dist2, ground, Point, water, pace, arena } from './world';

export type Flight = Point & {
  from: Point;
  end: Point;
  y: number;
  startY: number;
  endY: number;
  t: number;
  duration: number;
  power: number;
  target: number;
  size?: number;
  rise?: number;
  ball?: {
    skips: number;
    energy: number;
    touched: Set<number>;
    counted: boolean;
    contact: number;
  };
  deflected?: boolean;
};

export type Projectile = Flight & { owner: Man; claim?: Mob; shell?: Shell; group?: { counted: boolean } };
export type Incoming = Flight & { undead: boolean; feral?: boolean; cursed?: boolean; picket?: boolean; wing?: number };

// This is the chance of getting a tight flight, not a guaranteed hit. A
// loose flight can still be intercepted by another member of the formation.
export function infantryPrecision(distanceSquared: number, reach: number, training = 0) {
  const ratio = Math.min(1, Math.sqrt(distanceSquared) / Math.max(1, reach));
  const veteran = Math.min(0.47, training * 0.69);
  return Math.min(0.97, 0.94 - 0.29 * ratio - 0.53 * ratio * ratio + veteran * (0.4 + 0.6 * ratio));
}
export function launch(
  map: number,
  owner: Man,
  target: Mob | Point,
  power: number,
  precision: number,
  rng: () => number,
  size = 0,
  shell: Shell = 'round',
  index = 0,
): Projectile {
  if (size && shell === 'canister') {
    const distance = Math.sqrt(dist2(owner, target));
    const offset =
      ((index ? (index % 2 ? 1 : -1) * Math.ceil(index / 2) : 0) + rng() - 0.5) *
      distance *
      (0.031 + 0.023 * (1 - precision));
    const point = {
      ...target,
      x: target.x + Math.cos(owner.face) * offset,
      z: target.z + Math.sin(owner.face) * offset,
    };
    return { ...arc(map, owner, point, power * piecePower, 1, rng), owner, shell };
  }
  if (size && 'kind' in target) {
    const spread = Math.sqrt(dist2(owner, target)) * (0.024 + 0.024 * (1 - precision));
    target = { ...target, x: target.x + (rng() - rng()) * spread, z: target.z + (rng() - rng()) * spread };
  }
  const shot = arc(map, owner, target, power, precision, rng, !!size);
  return size
    ? {
        ...shot,
        owner,
        shell,
        size,
        ball: { skips: 0, energy: 1, touched: new Set<number>(), counted: false, contact: 1 },
        rise: Math.min(6, Math.sqrt(dist2(shot.from, shot.end)) * 0.105),
      }
    : { ...shot, owner };
}
export function countershot(
  map: number,
  owner: Point & { face: number; lift?: number },
  target: Man | Mob | Point,
  power: number,
  precision: number,
  rng: () => number,
  size = 0,
): Incoming {
  const shot = arc(map, owner, target, power, precision, rng, !!size);
  const undead = 'kind' in target;
  if (!size) return { ...shot, undead };
  return { ...shot, undead, size, rise: Math.min(6, Math.sqrt(dist2(shot.from, shot.end)) * 0.105) };
}
// Each release commits to a point in the game world. The shot never tracks the
// victim in flight, and another creature can move into its path.
function arc(
  map: number,
  owner: Point & { face: number; lift?: number },
  target: Mob | Man | Point,
  power: number,
  precision: number,
  rng: () => number,
  lob = false,
): Flight {
  const face = owner.face;
  const from = {
    x: owner.x + Math.sin(face) * 1.37 + Math.cos(face) * 0.23,
    z: owner.z - Math.cos(face) * 1.37 + Math.sin(face) * 0.23,
  };
  const d = Math.sqrt(dist2(from, target));
  const duration = lob ? 0.29 + d * 0.015 : 0.095 + Math.min(0.45, d * 0.018);
  const spread = rng() - 0.5,
    loose = rng() >= precision;
  const offset = spread * (loose ? (lob ? Math.max(5.3, d * 0.135) : Math.min(20, 1.8 + d * 0.44)) : 0.66);
  // Let some misses clear a massed rank or strike the ground before it.
  const drift = !lob && loose ? (rng() - 0.5) * Math.min(18, d * 0.37) : 0;
  const end = {
    x: target.x + ('vx' in target ? target.vx : 0) * duration + Math.cos(face) * offset,
    z: target.z + ('vz' in target ? target.vz : 0) * duration + Math.sin(face) * offset,
  };
  const y = ground(owner.x, owner.z, map) + (owner.lift ?? 0) + 1.48;
  return {
    ...from,
    from,
    end,
    y,
    startY: y,
    endY:
      ground(end.x, end.z, map) + drift + (lob ? 0.08 : 0.92 + ('lift' in target ? (target.lift ?? 0) : 0)),
    t: 0,
    duration,
    power,
    target: 'id' in target ? target.id : 'man' in target ? target.man.id : -1,
  };
}
export const heightAt = (shot: Flight, t: number) =>
  shot.startY + (shot.endY - shot.startY) * t + (shot.rise ? 4 * shot.rise : 0.55) * t * (1 - t);

// Keep the ball in game space. A tilted patch changes the next hop,
// soft ground absorbs speed, water and solid fortifications end the track.
export function rebound(shot: Projectile, map: number) {
  const a = shot.ball;
  if (
    !a ||
    bursts(shot.shell) ||
    shot.deflected ||
    a.skips >= 2 ||
    a.energy < 0.19 ||
    water(shot.x, shot.z, map)
  )
    return false;
  const { x, z } = shot;
  const nx = ground(x - 0.5, z, map) - ground(x + 0.5, z, map);
  const nz = ground(x, z - 0.5, map) - ground(x, z + 0.5, map);
  let dx = (shot.end.x - shot.from.x) / shot.duration;
  let dz = (shot.end.z - shot.from.z) / shot.duration;
  const vy = (shot.endY - shot.startY + 4 * (shot.rise ?? 0) * (1 - 2 * a.contact)) / shot.duration;
  const normal = (dx * nx + vy + dz * nz) / (1 + nx * nx + nz * nz);
  const keep = (pace(x, z, map) < 1 ? 0.52 : 0.74) * Math.sqrt(a.energy);
  dx = (dx - 1.47 * normal * nx) * keep;
  dz = (dz - 1.47 * normal * nz) * keep;
  const duration = Math.min(0.41, 0.22 + Math.abs(normal) * 0.009);
  const reach = Math.hypot(dx, dz) * duration;
  if (reach < 1.4 || normal >= 0) return false;
  const end = { x: x + dx * duration, z: z + dz * duration };
  const bounds = arena(map);
  if (Math.abs(end.x) > bounds.right + 5 || end.z < bounds.front - 5 || end.z > bounds.rear + 5) return false;
  shot.startY = shot.y = ground(x, z, map) + 0.13;
  shot.endY = ground(end.x, end.z, map) + 0.075;
  shot.rise = Math.min(1.43, reach * 0.115) * Math.sqrt(a.energy);
  shot.from = { x, z };
  shot.end = end;
  shot.duration = duration;
  shot.t = 0;
  a.energy *= keep;
  a.skips++;
  a.contact = 1;
  return true;
}
export function advance<T extends Mob | Man, Extra extends Bearer = never>(
  shot: Flight,
  dt: number,
  map: number,
  crowd: T[],
  cover?: Cover,
  undeadOnly = false,
  incidental?: Extra[],
) {
  const x = shot.x,
    z = shot.z,
    y = shot.y;
  const before = shot.t;
  shot.t = Math.min(1, shot.t + dt / shot.duration);
  const t = shot.t;
  shot.x = shot.from.x + (shot.end.x - shot.from.x) * t;
  shot.z = shot.from.z + (shot.end.z - shot.from.z) * t;
  shot.y = heightAt(shot, t);
  const dx = shot.x - x,
    dz = shot.z - z,
    dy = shot.y - y;
  const length2 = dx * dx + dz * dz;
  const obstacle = cover?.first(x, z, y, shot.x, shot.z, shot.y) ?? Infinity;
  let first = obstacle;
  let hit: T | Extra | undefined;
  const count = crowd.length + (incidental?.length ?? 0);
  for (let k = 0; k < count; k++) {
    const m = k < crowd.length ? crowd[k] : incidental![k - crowd.length];
    // A friendly litter is transparent to the entire trajectory. Filtering
    // after collision would still consume the round or detonate it in place.
    if ('carrier' in m && sameArmy(m, shot)) continue;
    if (shot.ball && 'health' in m && shot.ball.touched.has(m.id)) continue;
    const mx = m.x - x,
      mz = m.z - z;
    if (
      ('health' in m ? m.health : m.hp) <= 0 ||
      (undeadOnly && 'troop' in m && m.troop) ||
      Math.abs(mx) > Math.abs(dx) + 1.65 ||
      Math.abs(mz) > Math.abs(dz) + 1.65
    )
      continue;
    const r = !('kind' in m) ? 0.54 : m.kind === 'runner' ? 0.49 : 0.58;
    // Use the same human-sized bounds for officers and ordinary walkers.
    let entry = 0,
      exit = 1;
    if (length2 > 1e-8) {
      const mid = (mx * dx + mz * dz) / length2;
      const l2 = (mx - mid * dx) ** 2 + (mz - mid * dz) ** 2;
      if (l2 > r * r) continue;
      const half = Math.sqrt((r * r - l2) / length2);
      entry = Math.max(0, mid - half);
      exit = Math.min(1, mid + half);
      if (entry > exit || entry >= first) continue;
    } else if (mx * mx + mz * mz > r * r) continue;
    const base = ground(m.x, m.z, map) + (m.lift ?? 0);
    const bottom = base - 0.02,
      top = base + 1 + 1.8 * r;
    if (Math.abs(dy) < 1e-8) {
      if (y < bottom || y > top) continue;
    } else {
      const low = (bottom - y) / dy,
        high = (top - y) / dy;
      entry = Math.max(entry, Math.min(low, high));
      exit = Math.min(exit, Math.max(low, high));
    }
    if (entry <= exit && entry < first) {
      first = entry;
      hit = m;
    }
  }
  // Test the terrain before the first contact. Even at fast-forward, the
  // projectile cannot jump an intervening ridge or hit a creature behind it.
  const samples = Math.max(1, Math.ceil(Math.sqrt(length2) * 2));
  const span = Math.min(1, first);
  for (let i = 0; i <= samples; i++) {
    const u = (span * i) / samples;
    const px = x + dx * u,
      pz = z + dz * u;
    if (y + dy * u <= (cover?.surface?.level(px, pz) ?? ground(px, pz, map)) + 0.06) {
      hit = undefined;
      first = u;
      break;
    }
  }
  if (first <= 1) {
    shot.deflected = first === obstacle;
    shot.x = x + first * dx;
    shot.z = z + first * dz;
    shot.y = y + dy * first;
    if (shot.ball) {
      shot.ball.contact = before + (shot.t - before) * first;
      shot.t = hit ? shot.ball.contact : 1;
    } else shot.t = 1;
  }
  return hit;
}
