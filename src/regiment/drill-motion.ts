import type { Man, Squad } from './battle';
import type { Navigation, Reservations } from './navigation';
import { clamp, dist2, formationPitch, slot, type Formation, type Point } from './world';

export function turnToward(from: number, to: number, radians: number) {
  const delta = to - from;
  const arc = Math.atan2(Math.sin(delta), Math.cos(delta));
  return Math.abs(arc) <= radians ? to : from + clamp(arc, -radians, radians);
}

// Each leg of a wheel has one clock, set by the file travelling furthest.
// Retain ordinary path nodes so a change to the ground can break ranks safely.
export type Wheel = {
  nav: Navigation;
  revision: number;
  lengths: number[];
  left: number;
  angle: number;
  turn: number;
  count: number;
};

export function wheelPlan(s: Squad, to: Formation, nav: Navigation, reserved: Reservations) {
  const from = s.order,
    n = s.men.length;
  if (
    n < 2 ||
    from.station ||
    to.station ||
    from.files !== to.files ||
    formationPitch(from) !== formationPitch(to) ||
    s.routing ||
    s.refit
  )
    return;
  const arc = Math.atan2(Math.sin(to.angle - from.angle), Math.cos(to.angle - from.angle));
  if (Math.abs(arc) < 0.001 && dist2(from, to) < 0.25) return;
  // Match actual places, including a previously reversed or reordered line.
  const key = (p: Point) => Math.round(p.x * 1000) + ',' + Math.round(p.z * 1000);
  const slots = new Map<string, number>();
  for (let i = 0; i < n; i++) slots.set(key(slot(from, i, n)), i);
  const steps = Math.max(1, Math.ceil(Math.abs(arc) / 0.135));
  const lengths = Array<number>(steps).fill(0);
  const goals: Point[] = [],
    routes: Point[][] = [];
  for (const p of s.men) {
    const id = key(p.goal),
      i = slots.get(id);
    if (i === undefined || p.path.length || dist2(p, p.goal) > 0.012) return;
    slots.delete(id);
    let prev: Point = p;
    const route: Point[] = [];
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const next = slot(
        k === steps
          ? to
          : {
              ...from,
              x: from.x + (to.x - from.x) * t,
              z: from.z + (to.z - from.z) * t,
              angle: from.angle + arc * t,
            },
        i,
        n,
      );
      const b = nav.bounds;
      if (
        next.x < b.left ||
        next.x > b.right ||
        next.z < b.front ||
        next.z > b.rear ||
        nav.formationRoute(prev, next, [])?.length !== 0
      )
        return;
      lengths[k - 1] = Math.max(lengths[k - 1], Math.sqrt(dist2(prev, next)));
      if (k < steps) route.push(next);
      prev = next;
    }
    if (nav.space(prev, reserved) !== prev) return;
    goals.push(prev);
    routes.push(route);
  }
  for (const g of goals) reserved.push(g);
  const wheel: Wheel = {
    nav,
    revision: nav.revision,
    lengths,
    left: lengths[0],
    angle: from.angle,
    turn: arc / steps,
    count: n,
  };
  return { goals, routes, wheel };
}

export function advanceWheel(w: Wheel, distance: number) {
  const part = Math.min(1, distance / Math.max(1e-6, w.left));
  w.angle += (w.turn * part * w.left) / Math.max(1e-6, w.lengths[0]);
  w.left *= 1 - part;
  if (part === 1) {
    w.lengths.shift();
    w.left = w.lengths[0] ?? 0;
  }
  return part;
}

// A mount gathers before reversing. A curved stride is only allowed if
// both it and the remaining approach to the next waypoint are clear.
export function rideStep(p: Man, sx: number, sz: number, dt: number, nav: Navigation) {
  const length = Math.hypot(sx, sz);
  if (!length) return;
  const heading = Math.atan2(sx, -sz);
  const facing = turnToward(p.face, heading, dt * (7.6 - 3.9 * (p.gallop ?? 0)));
  const alignment = Math.max(0, Math.cos(heading - facing));
  const stride = Math.min(length, (p.rideSpeed ?? 0) * dt + 25 * dt * dt) * alignment;
  let x = Math.sin(facing) * stride,
    z = -Math.cos(facing) * stride;
  if (facing !== heading && stride > 0) {
    const candidate = { x: p.x + x, z: p.z + z };
    if (!nav.clear(p, candidate) || !nav.clear(candidate, p.path[0] ?? p.pursuit ?? p.goal)) x = z = 0;
  }
  p.face = facing;
  p.rideSpeed = Math.hypot(x, z) / dt;
  return { x, z };
}
