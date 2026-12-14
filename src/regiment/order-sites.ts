import type { DispatchOrders, Station } from './orders-book';
import type { Navigation } from './navigation';
import { scene } from './road';
import { signalHills, river, brook, crossings, type Point } from './world';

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
