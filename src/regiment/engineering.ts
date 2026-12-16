import { isPosition } from './defences';
import type { Building, Work } from './regiment';
import { clamp, dist2, Point } from './world';

export type Site = Point & { angle?: number; compact?: true; span?: number };
export type Footprint = Site & { kind: Work };
export const section = 7.2;

// Half extents are shared by the placement ghost, models, paths and collision.
export const fortSize = (s: Site) =>
  s.compact
    ? { x: 5.68, z: 3.84, gap: 2.96, w: 6.32, d: 4.4 }
    : { x: 11.28, z: 6.72, gap: 4.64, w: 11.93, d: 7.32 };
export function fortOutline(s: Site) {
  const { x, z, gap: g } = fortSize(s);
  return [
    [-g, z],
    [-x, z],
    [-x, -z],
    [x, -z],
    [x, z],
    [g, z],
  ];
}
export function dimensions(kind: Work, site?: Site) {
  if (kind === 'redoubt') return fortSize(site ?? { x: 0, z: 0 });
  if (isPosition(kind)) return { w: 10.8, d: 6.7 };
  if (kind === 'gate') return { w: section * 0.5, d: 0.84 };
  if (kind === 'beacon') return { w: 1, d: 1 };
  if (kind === 'barracks') return { w: 2.95, d: 2.12 };
  if (kind === 'aid') return { w: 1.92, d: 1.7 };
  return { w: (site?.span ?? section) * 0.5, d: kind === 'rampart' ? 0.91 : 0.68 };
}

export function pointAt(site: Site, along: number, across = 0) {
  const a = site.angle || 0,
    c = Math.cos(a),
    s = Math.sin(a);
  return { x: site.x + along * c - across * s, z: site.z + along * s + across * c };
}
export function corners(site: Footprint) {
  const { w, d } = dimensions(site.kind, site);
  return [pointAt(site, -w, -d), pointAt(site, w, -d), pointAt(site, w, d), pointAt(site, -w, d)];
}

export function local(site: Site, p: Point) {
  const a = site.angle || 0,
    c = Math.cos(a),
    s = Math.sin(a),
    x = p.x - site.x,
    z = p.z - site.z;
  return { x: x * c + z * s, z: z * c - x * s };
}
export function touches(site: Footprint, p: Point, padding = 0) {
  const { x, z } = local(site, p);
  const { w, d } = dimensions(site.kind, site);
  return Math.abs(x) <= w + padding && Math.abs(z) <= d + padding;
}

// Separating axes from both rotated footprints. Adjoining sections may
// touch, even with floating point error at the join.
function separated(a: Footprint, b: Footprint) {
  const p = local(a, b),
    ad = dimensions(a.kind, a),
    bd = dimensions(b.kind, b);
  const angle = (b.angle || 0) - (a.angle || 0),
    c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle));
  return (
    Math.abs(p.x) >= ad.w + bd.w * c + bd.d * s - 0.0001 ||
    Math.abs(p.z) >= ad.d + bd.d * c + bd.w * s - 0.0001
  );
}
export function overlaps(a: Footprint, b: Footprint) {
  return !separated(a, b) && !separated(b, a);
}
// The courtyard and the rear gate stay open. The outer parapet, flanks
// and two short rear wings take contact until the redoubt falls.
export function parapet(site: Footprint, p: Point) {
  if (!touches(site, p, 0.28)) return false;
  const q = local(site, p);
  const { x, z, gap } = fortSize(site);
  return q.z < -z + 0.74 || Math.abs(q.x) > x - 0.6 || (q.z > z - 0.61 && Math.abs(q.x) > gap);
}
export const redoubtTower = (site: Site, side: number) =>
  pointAt(site, side * fortSize(site).x, -fortSize(site).z);
export const gateHalfWidth = 2.19;
export const gateTravel = 2.68;
export type GateState = { lift: number; linger: number; held?: boolean };

// A company can march through its own gate. Once the entrance is open,
// anything still in the doorway keeps it from closing.
export function updateGate(
  site: Site,
  gate: GateState,
  dt: number,
  men: (Point & { hp: number; path: Point[]; goal: Point })[],
  mobs: (Point & { health: number })[],
  allies?: typeof men,
) {
  const usingGate = (p: (typeof men)[number]) => {
    if (p.hp <= 0 || dist2(site, p) > 30) return false;
    const start = local(site, p);
    if (Math.abs(start.x) < gateHalfWidth + 0.2 && Math.abs(start.z) < 1.13) return true;
    const next = local(site, p.path[0] ?? p.goal);
    if (start.z * next.z > 0 || Math.abs(start.z) > 4.1) return false;
    const at = start.z / (start.z - next.z);
    return Math.abs(start.x + (next.x - start.x) * at) < gateHalfWidth + 0.25;
  };
  const approach = men.some(usingGate) || allies?.some(usingGate);
  const jammed =
    gate.lift >= 0.73 &&
    mobs.some((m) => {
      if (m.health <= 0 || dist2(site, m) > 9) return false;
      const q = local(site, m);
      return Math.abs(q.x) < gateHalfWidth && Math.abs(q.z) <= dimensions('gate').d + 0.29;
    });
  gate.linger = gate.held || approach ? 0.46 : jammed ? 0.16 : Math.max(0, gate.linger - dt);
  gate.lift = clamp(gate.lift + (gate.linger ? dt * 5.5 : -dt * 2.75), 0, 1);
}
// Positions face forward. Keep a wide gate facing the baggage road,
// with an additional central exit for the cavalry.
export function postWall(site: Footprint, p: Point, margin = 0) {
  const q = local(site, p),
    x = Math.abs(q.x),
    z = q.z;
  if (x > 10.8 + margin || Math.abs(z) > 6.7 + margin) return false;
  return (
    x >= 9.2 - margin ||
    (z <= -5.38 + margin && (site.kind !== 'remount' || x >= 3.6 - margin)) ||
    (z >= 5.4 - margin && x > 4.7 - margin)
  );
}
export function garrison(site: Site) {
  return { x: site.x, z: site.z, angle: site.angle ?? 0, files: site.compact ? 9 : 18, station: true };
}
export function barrier(kind: unknown): kind is 'barricade' | 'wire' | 'rampart' {
  return kind === 'wire' || kind === 'barricade' || kind === 'rampart';
}
export function linear(kind: Work) {
  return kind === 'gate' || barrier(kind);
}
const shortest = 2;
// A little tolerance for a click one pixel past a full section.
const longest = section + 0.15;
export function validSpan(site: Footprint) {
  return (
    site.span === undefined ||
    (barrier(site.kind) && Number.isFinite(site.span) && site.span >= shortest && site.span <= longest)
  );
}
export const endpoint = (site: Footprint, side = 1) => pointAt(site, side * dimensions(site.kind, site).w);
export function snapPost(works: Building[], p: Point) {
  let nearest = p,
    best = 1.6 ** 2;
  for (const w of works) {
    if (!linear(w.kind) || w.life <= 0) continue;
    for (const side of [-1, 1]) {
      const tip = endpoint(w, side),
        distance = dist2(p, tip);
      if (distance < best) {
        nearest = tip;
        best = distance;
      }
    }
  }
  return nearest;
}

// Permit the inside faces of two adjoining sections to meet at a post.
// Doubling back along the last span or crossing another wall still fails.
export function sharesPost(a: Footprint, b: Footprint) {
  if (!linear(a.kind) || !linear(b.kind)) return false;
  const cosine = Math.cos((a.angle ?? 0) - (b.angle ?? 0));
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      if (cosine * i * j <= 0.500001 && dist2(endpoint(a, i), endpoint(b, j)) < 1e-8) return true;
  return false;
}

// Divide the actual distance evenly so the preview, path grid, saved
// sections and the next turn all end at exactly the same point.
export function design(works: Building[], kind: Work, start: Point, end?: Point, angle = 0): Footprint[] {
  if (!linear(kind) || !end) return [{ kind, x: start.x, z: start.z, angle }];
  const anchor = snapPost(works, start),
    tip = snapPost(works, end);
  const distance = Math.sqrt(dist2(tip, anchor));
  if (distance < shortest || !Number.isFinite(distance))
    return kind === 'gate' ? [{ kind, x: start.x, z: start.z, angle }] : [];
  angle = Math.atan2(tip.z - anchor.z, tip.x - anchor.x);
  if (kind === 'gate') return [{ ...pointAt({ ...anchor, angle }, section / 2), kind, angle }];
  const count = Math.ceil(distance / longest);
  const span = distance / count;
  return Array.from({ length: count }, (_, i) => ({
    ...pointAt({ ...anchor, angle }, span * (i + 0.5)),
    kind,
    angle,
    span,
  }));
}
