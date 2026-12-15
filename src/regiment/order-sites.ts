import { marches } from './march-routes';
import type { DispatchOrders, Station } from './orders-book';
import type { Navigation } from './navigation';
import { landmarks } from './geography';
import { scene } from './road';
import { arena, clamp, signalHills, river, brook, crossings, type Point } from './world';

// Both the printed reconnaissance and the live orders must resolve each post
// against the same water, buildings and works. A posting can move two posts.
export function orderSites(field: number, number: number, nav: Navigation, script: DispatchOrders) {
  const hills = signalHills[field];
  const make = (x: number, z: number) => {
    const p = nav.space({ x, z });
    return { x: p.x, z: p.z };
  };
  const post = (i: number) => (hills[i] ? make(hills[i].x, hills[i].z) : make(0, -43));
  const bank = (i: number) => {
    const x = crossings[field][i];
    return make(x, river(field) ? brook(x, field) + 5.3 : -13);
  };
  const [x] = scene(field).dispatch;
  const sites: Record<Station, Point> = {
    west: post(0),
    east: post(1),
    line: make(0, -5),
    road: make(0, 4),
    rear: make(0, 22),
    left: make(-49, -6),
    right: make(49, -6),
    upper: make(0, -36),
    crest: post(3),
    orchard: make(-37, -28),
    gate: make(37, -28),
    span: bank(1),
    ford: bank(0),
    bridge: bank(2),
    far: make(crossings[field][1], -37),
    seat: make(-23, -9),
    ally: make(36, -7),
    reserve: make(16, 15),
    drum: make(x, -18),
  };
  const plan = scene(field).design;
  if (plan)
    plan.orders.forEach(({ x, z }, i) => {
      sites[script.path[i].at[0]] = make(x, z);
    });
  if (number === 1) sites.crest = make(-14, -29);
  if (number === 6) sites.crest = make(6, -14);
  if (number === 10) sites.gate = make(sites.far.x + 18, -35);
  if (number === 49) sites.east = make(31, -13);
  if (number === 143) {
    sites.left = make(-56, -12);
    sites.right = make(56, -12);
    sites.line = make(10, -15);
    sites.road = make(0, -2);
  }
  // Scale lateral marches with the playable ground, including the smaller
  // Russian itinerary. Leave the far edge free for enemy reserves.
  const { right, front } = arena(field);
  const reach = Math.round(right * 0.53);
  const depth = Math.round(front * 0.34);
  switch (script.engagement) {
    case 'breakout':
      sites.orchard = make(-reach * 0.72, depth + 7);
      sites.gate = make(reach * 0.72, depth - 7);
      sites.west = make(-reach * 1.14, front * 0.64);
      sites.east = make(reach * 1.14, front * 0.64);
      break;
    case 'march': {
      const { first } = marches[scene(field).name]!;
      sites.orchard = make(first.x, first.z);
      break;
    }
    case 'ambush': {
      const side = right * 0.76;
      sites.left = make(-side, depth + 9);
      sites.right = make(side, depth - 7);
      break;
    }
    case 'wings':
      sites.west = make(-reach, depth + 10);
      sites.east = make(reach, depth + 3);
      sites.upper = make(0, depth - 15);
      break;
    case 'heights':
      // Keep the real crest. The tracks straddle it, rather than replacing it.
      sites.orchard = make(sites.crest.x - reach * 0.64, sites.crest.z + 12);
      sites.gate = make(sites.crest.x + reach * 0.64, sites.crest.z + 12);
      sites.upper = make(sites.crest.x, sites.crest.z - 28);
      break;
    case 'colours':
      sites.orchard = make(-reach, depth - 14);
      sites.gate = make(reach, depth - 14);
      break;
    case 'assault': {
      // Target the accessible face of the most central surviving landmark.
      const fort = landmarks(field)
        .filter((f) => f.kind === 'fort')
        .sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0];
      const x = clamp(fort?.x ?? 0, -right + 54, right - 54);
      const z = clamp((fort?.z ?? front * 0.62) + 10, front + 38, -58);
      sites.orchard = make(x - 31, z + 23);
      sites.gate = make(x + 31, z + 23);
      sites.upper = make(x, z);
      sites.west = make(x - 42, z + 41);
      sites.east = make(x + 42, z + 41);
      break;
    }
    case 'withdrawal':
      if (number === 101) sites.line = make(reach, depth);
      if (number === 104) {
        sites.west = make(-reach, depth);
        sites.line = make(0, depth - 14);
        sites.east = make(reach, depth);
      }
      if (number === 111) {
        sites.orchard = make(-reach, depth);
        sites.upper = make(0, depth - 16);
        sites.gate = make(reach, depth);
      }
      if (number === 121) sites.far = make(0, depth - 16);
      break;
  }
  return sites;
}
export function applyPosting(
  sites: Record<Station, Point>,
  number: number,
  script: DispatchOrders,
  posting: number,
) {
  const key = script.posts?.[posting]?.[0];
  if (key) {
    sites.seat = sites[key];
    sites.ally = sites.seat.x >= 0 ? sites.left : sites.right;
    if (number === 84) sites.ally = posting ? sites.west : sites.east;
  }
}
