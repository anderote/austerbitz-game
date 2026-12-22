import type { Battle, Man, Mob, Squad } from './battle';
import { offLimits } from './deployment';
import { corps } from './units';
import { clamp, dist2, order, slot, type Point } from './world';

export const chargeRange = 40;
export const braceTime = 1.5;
export const strokeTime = 0.5;
export const touchTime = strokeTime / 3;
export type CloseOrder = { mode: 'brace' | 'charge' | 'clash'; started: number; until: number };
export type Thrust = { foe: Mob; momentum: number; guard: number; angle: number };

export function infantry(s: Squad) {
  return corps(s.kit.arm) === 'Infantry';
}

export function stance(s: Squad, now: number) {
  const o = s.steel;
  if (s.routing) return '';
  if (!o) return s.melee ? 'Bayonets fixed' : '';
  if (o.mode === 'charge') return 'Charging';
  if (o.mode === 'clash') return 'Melee';
  return now >= o.started + braceTime ? 'Braced' : 'Bracing';
}

// The facing belongs to the formation. A soldier turning to answer a
// different attacker must not turn the entire company's protected arc.
function faces(p: Point, other: Point, angle: number) {
  return (
    (other.x - p.x) * Math.sin(angle) - (other.z - p.z) * Math.cos(angle) > 0.52 * Math.sqrt(dist2(p, other))
  );
}
export function meetsCharge(s: Squad | undefined, p: Man, foe: Mob, now: number) {
  if (p.wing) {
    const w = p.wing;
    return w.square && !w.routingOut && w.moving < w.men.length * 0.15 &&
      !p.moving && !p.settle && !p.gun && faces(p, foe, w.outward(p));
  }
  return (
    !!s &&
    s.steel?.mode === 'brace' &&
    !s.routing &&
    !p.moving &&
    !p.settle &&
    now >= s.steel.started + braceTime &&
    (s.formation === 'square' || faces(p, foe, s.order.angle))
  );
}

export function chargeTarget(b: Battle, s: Squad) {
  let closest: Mob | undefined;
  let d = chargeRange ** 2;
  for (const m of b.mobs) {
    if (m.health <= 0 || offLimits(b.map, true, m)) continue;
    const gap = dist2(s.at, m);
    if (m === s.marked) return gap <= chargeRange ** 2 ? m : undefined;
    if (gap >= d || (m.troop?.unit.retreat && !s.marked)) continue;
    closest = m;
    d = gap;
  }
  return closest;
}

// Send the front of the formation to the contact point, not the centre
// of a deep column. The existing group planner still owns every route.
export function contactOrder(b: Battle, s: Squad, m: Mob) {
  const angle = Math.atan2(m.x - s.at.x, s.at.z - m.z);
  const first = slot({ ...s.order, x: 0, z: 0, angle: 0 }, 0, s.men.length);
  const distance = Math.max(0, Math.sqrt(dist2(s.at, m)) + first.z - 1.35);
  return order(
    { x: s.at.x + distance * Math.sin(angle), z: s.at.z - distance * Math.cos(angle) },
    { ...s.order, angle },
    undefined,
    s.men.length,
    b.map,
  );
}

export function runUp(p: Man, s: Squad, dx: number, dz: number, dt: number) {
  const along = dx * Math.sin(s.order.angle) - dz * Math.cos(s.order.angle);
  p.impetus = clamp((p.impetus ?? 0) + (along > 0 ? along / 8 : -dt * 2), 0, 1);
}

export function windUp(p: Man, s: Squad, m: Mob, now: number) {
  const angle = Math.atan2(m.x - p.x, p.z - m.z);
  const guard = meetsCharge(s, p, m, now) ? (horseBody(m) ? 1.2 : 0.45) : 0;
  const momentum =
    s.steel && s.steel.mode !== 'brace' && faces(p, m, s.order.angle)
      ? (p.impetus ?? 0) * (1 - 0.48 * s.kit.burden) * (0.6 + 0.004 * s.kit.cohesion)
      : 0;
  p.closeVariant = guard ? 1 : momentum ? 0 : 1 - ((p.closeVariant ?? p.man.id) & 1);
  p.thrust = { foe: m, angle, guard, momentum };
  p.impetus = 0;
  p.face = angle;
  p.combat = true;
  p.stroke = strokeTime;
  p.shot = strokeTime;
}

export function touchesFoe(b: Battle, p: Man, t: Thrust) {
  const m = t.foe;
  return m.health > 0 && dist2(p, m) <= 2.3 ** 2 && faces(p, m, t.angle) && b.roads.clear(p, m);
}

// Limited follow-through. Only one adjacent figure in the same lane
// can be caught, and the extra contact cannot chain into a third one.
export function secondContact(
  b: Battle,
  p: Man,
  t: Pick<Thrust, 'angle' | 'foe'>,
  neighbours: Iterable<Mob>,
) {
  const x = Math.sin(t.angle),
    z = -Math.cos(t.angle);
  let next: Mob | undefined;
  let depth = 2.86;
  for (const q of neighbours) {
    if (q === t.foe || q.health <= 0) continue;
    const a = q.x - p.x,
      d = q.z - p.z;
    const along = a * x + d * z;
    if (along >= depth || Math.abs(a * z - d * x) > 0.48 || along <= Math.sqrt(dist2(p, t.foe)) + 0.12)
      continue;
    if (!b.roads.clear(p, q)) continue;
    next = q;
    depth = along;
  }
  return next;
}

// Contact distances are centre to centre. A mounted figure takes more
// space, but both sides must still be able to reach each other in melee.
export function horseBody(p: Man | Mob) {
  return 'kind' in p ? p.troop?.role === 'horse' : p.gallop !== undefined;
}

// Intersect the proposed step with a standing body. Stop at first contact,
// allowing tangential motion and withdrawal even if a spawn already overlaps.
export function contactFraction(p: Point, dx: number, dz: number, other: Point, gap: number) {
  const x = other.x - p.x,
    z = other.z - p.z;
  const approach = x * dx + z * dz;
  if (approach <= 0) return 1;
  const clearance = x * x + z * z - gap * gap;
  if (clearance <= 0) return 0;
  if (clearance >= 2 * approach) return 1;
  const discriminant = approach * approach - (dx * dx + dz * dz) * clearance;
  if (discriminant <= 0) return 1;
  return Math.min(1, clearance / (approach + Math.sqrt(discriminant)));
}

export function meleeGap(mounted: boolean, other: Man | Mob) {
  return 1.02 + (mounted ? 0.28 : 0) + (horseBody(other) ? 0.28 : 0);
}
