import { clamp, dist2, type Point } from './world';
import type { Navigation, Reservations } from './navigation';

// Balance is in simulation time. A move never resets a partially spent
// cooldown. A company can always march at full pace by holding fire.
export const march = { pace: 0.6, aim: 0.3, reload: 0.25, penalty: 0.19 } as const;

// A broken column still uses the shared exit field. Give each file a
// different destination and spread it across the cleared stretches of the
// path. Preserve gates, river crossings and the order to return to post.
export function escapeRoute(
  nav: Navigation,
  from: Point,
  north: boolean,
  id: number,
  flank: number,
  spots?: Reservations,
) {
  const path = nav.flee(from, north);
  if (!path?.length) return path;
  const { left, right } = nav.bounds;
  const noise = (Math.imul(id, 0x9e3779b1) >>> 0) / 4294967296 - 0.5;
  const outward = clamp(flank * 0.32 + noise * 2.76, -7.4, 7.4);
  const exit = path[path.length - 1];
  const before = path.at(-2) ?? from;
  const depth = Math.abs(exit.z - before.z);
  const width = Math.min(1, depth / 9);
  const spread = clamp(from.x + outward - exit.x, -10, 10) * width;
  // Only the defenders can stop on the field at the end of a retreat.
  // Reserve several rows there instead of stacking men on the same spot.
  const tries = spots ? 19 : 4;
  for (let j = 0; j < tries; j++) {
    const lateral = spots ? spread + [0, 1, -1, 2, -2][j % 5] * 0.86 : spread * (1 - j * 0.27);
    const point = {
      x: clamp(exit.x + lateral, left, right),
      z: exit.z - (spots ? ((Math.floor(j / 5) + id) % 4) * 0.86 : 0),
    };
    if ((!spots || spots.free(point)) && nav.clear(before, point)) {
      path[path.length - 1] = point;
      break;
    }
  }
  spots?.push(path[path.length - 1]);
  // Two men emerging through the same gate need room immediately, even
  // when the far edge is hundreds of metres away.
  for (let j = path.length - 1; j >= 0; j--) {
    const a = j ? path[j - 1] : from,
      b = path[j];
    const distance = Math.sqrt(dist2(a, b));
    if (distance < 5) continue;
    const t = Math.min(0.48, 7.2 / distance);
    const along = (b.x - a.x) * t;
    const bend = clamp((j ? spread : outward) * 0.69 + noise * 0.58, -2.95, 2.95);
    if (Math.abs(bend) < 0.21) continue;
    for (const factor of [1, 0.47]) {
      const point = { x: clamp(a.x + along + bend * factor, left, right), z: a.z + (b.z - a.z) * t };
      if (nav.clear(a, point) && nav.clear(point, b)) {
        path.splice(j, 0, point);
        break;
      }
    }
  }
  return path;
}

// Resolve short-range crowding without dropping waypoints or changing
// the goal. Rejected offsets simply follow the original legal segment.
export function spreadStep<T extends Point>(
  nav: Navigation,
  at: T,
  goal: Point,
  near: Iterable<T>,
  id: number,
  radius: number,
  amount: number,
  alive: (q: T) => boolean,
) {
  const dx = goal.x - at.x,
    dz = goal.z - at.z,
    len = Math.hypot(dx, dz);
  if (len < 0.32 || amount <= 0) return;
  const ux = dx / len,
    uz = dz / len;
  let sideways = 0,
    rate = 1;
  for (const other of near) {
    if (other === at || !alive(other)) continue;
    const x = at.x - other.x,
      z = at.z - other.z;
    const d2 = x * x + z * z;
    if (d2 > radius * radius) continue;
    const ahead = -(x * ux + z * uz),
      offset = x * uz - z * ux;
    const sign = Math.abs(offset) < 0.035 ? (id % 2 ? 1 : -1) : Math.sign(offset);
    const weight = 1 - Math.sqrt(d2) / radius;
    sideways += sign * weight;
    if (ahead > 0.05 && Math.abs(offset) < radius * 0.54)
      rate = Math.min(rate, Math.max(0.34, 1 - weight * 1.24));
  }
  if (Math.abs(sideways) < 0.001 && rate === 1) return;
  const slide = clamp(sideways * 1.21, -0.77, 0.77);
  const step = Math.min(amount, len) * rate;
  const forward = step * Math.sqrt(1 - slide * slide),
    side = step * slide;
  const point = { x: at.x + ux * forward + uz * side, z: at.z + uz * forward - ux * side };
  if (nav.clear(at, point) && nav.clear(point, goal)) return point;
}
