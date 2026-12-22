import { throughRoad } from './carriageways';
import { studyOf } from './battlefields';
import { medicalTent } from './camp';
import { marches } from './march-routes';
import type { DispatchOrders, Station } from './orders-book';
import type { Navigation } from './navigation';
import { landmarks } from './geography';
import { scene } from './road';
import { arena, clamp, signalHills, river, brook, road, crossings, type Point } from './world';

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
  if (plan) return sites;
  const { right, front } = arena(field);
  // Sites use map dimensions and real rise / village locations. Keep the
  // reserve strip clear even on the short Russian boards.
  const forward = (x: number, z: number) =>
    make(clamp(x, -right + 21, right - 21), clamp(z, front + 37, -12));
  const side = number % 2 ? 1 : -1;
  const deep = Math.min(-front - 42, Math.round(-front * (0.34 + 0.065 * (number % 4))));
  const lateral = Math.min(right - 27, Math.round(right * (0.37 + 0.065 * ((number + 1) % 4))));
  const ramp = side * Math.min(21, deep * 0.21);
  const crest = hills
    .filter((p) => p.z <= -52 && p.z >= front + 48 && Math.abs(p.x) < right * 0.55)
    .sort((a, b) => Math.abs(a.z + deep) - Math.abs(b.z + deep))[0];
  if (crest) sites.crest = make(crest.x, crest.z);
  if (!script.engagement || ['relief', 'defence', 'withdrawal'].includes(script.engagement)) {
    // A close perimeter, a forward screen, a diagonal advance, or a long
    // two-wing relief. Escort exits stay on the home road.
    const defensive = script.engagement === 'defence';
    const line = defensive ? Math.min(38, deep * 0.6) : deep;
    const width = defensive ? lateral * 0.72 : lateral;
    const drift = side * right * (number % 3 === 0 ? 0.26 : number % 3 === 1 ? 0.12 : 0);
    sites.west = forward(-width, -line + ramp);
    sites.east = forward(width, -line - ramp);
    sites.left = forward(-right * 0.69, -line * 0.86 - ramp);
    sites.right = forward(right * 0.69, -line * 0.86 + ramp);
    sites.line = forward(drift, -line);
    sites.road = forward(-drift, -Math.max(30, line * 0.56));
    sites.upper = forward(-drift * 0.55, -deep - 29);
    sites.ally = forward(width, -line * 0.85);
    sites.seat = forward(-width, -line * 0.85);
    sites.reserve = make(-side * width * 0.48, 9);
    sites.far = forward(crossings[field][1], -deep - 11);
    // Anchor the two roads to nearby hamlets when the map provides one.
    const features = landmarks(field).filter((h) => h.kind === 'house' || h.kind === 'mill');
    for (const sign of [-1, 1]) {
      const target = { x: sign * width * 0.8, z: -deep - 12 + sign * ramp };
      const cost = (p: Point) => (p.x - target.x) ** 2 + (p.z - target.z) ** 2;
      const farm = features
        .filter((h) => cost(h) < 29 ** 2 && h.x * sign > 23 && h.z < -54)
        .sort((a, b) => cost(a) - cost(b))[0];
      sites[sign < 0 ? 'orchard' : 'gate'] = farm
        ? forward(farm.x, farm.z + farm.d + 5)
        : forward(target.x, target.z);
    }
  }
  if (number === 1) {
    sites.line = make(-16, -31);
    sites.crest = make(-1, -72);
  }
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
  const reach = Math.round(right * 0.53);
  const depth = Math.round(front * 0.34);
  switch (script.engagement) {
    case 'holdout':
      sites.line = forward(-side * 19, -38);
      sites.road = forward(side * 14, -16);
      break;
    case 'sectors': {
      const width = Math.min(52, right * 0.29);
      sites.west = forward(-width, depth + 8);
      sites.east = forward(width, depth - 4);
      sites.upper = forward(side * 9, depth - 49);
      break;
    }
    case 'camp': {
      const rear = arena(field).rear;
      const width = number === 84 ? 45 : 29;
      sites.west = make(-width, rear - 18);
      sites.east = make(width, rear - 18);
      sites.rear = make(0, rear - 7);
      const wardX = medicalTent(field).x;
      sites.seat = make(wardX, rear - 14);
      sites.gate = make(-wardX, rear - 12);
      sites.line = make(0, rear - 33);
      sites.upper = make(right * 0.39, -49);
      sites.orchard = make(-right * 0.38, -40);
      break;
    }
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
      const { west, east } = throughRoad(nav, depth);
      sites.left = west;
      sites.right = east;
      break;
    }
    case 'wings':
      sites.west = make(-reach, depth + 10);
      sites.east = make(reach, depth + 3);
      sites.upper = make(0, depth - 15);
      break;
    case 'heights':
      // Keep the real crest. The tracks straddle it, rather than replacing it.
      sites.orchard = forward(sites.crest.x - reach * 0.78, sites.crest.z + 12);
      sites.gate = forward(sites.crest.x + reach * 0.78, sites.crest.z + 12);
      sites.upper = forward(sites.crest.x, sites.crest.z - 28);
      sites.road = forward(-side * lateral, -deep * 0.75);
      sites.line = forward(side * lateral, -deep * 0.67);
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
  // The same landmarks drive the paper plan, the initial brief and live rings.
  // Keep alternate duties, moving convoys and custom plans on their own sites.
  const study = studyOf(scene(field).field);
  if (study?.orders && script.engagement !== 'ambush' && script.engagement !== 'camp') {
    for (const [key, [x, z]] of Object.entries(study.orders)) sites[key as Station] = make(x, z);
  }
  // Crossing orders have a near and a far bank. Never send a wagon
  // over a bridge twice because the generic forward line moved upfield.
  if (river(field))
    for (const step of script.path) {
      if (step.action !== 'escort' || !(step.via === 'span' || step.via === 'bridge' || step.via === 'ford'))
        continue;
      if (step.to === 'far' && step.at.includes('line')) {
        sites.line = make(road(8, field), 8);
        sites.far = make(road(sites.far.z, field), sites.far.z);
      }
      if (step.at.includes('far') && step.to === 'road') sites.road = make(road(6, field), 6);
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
