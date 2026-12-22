import { marches } from './march-routes';
import { fieldParty } from './field-party';
import { orderBook, alternateDuty } from './orders-book';
import { corners } from './engineering';
import type { Trace } from './battlefields';
import { country, landmarks } from './geography';
import type { Campaign, Arm } from './regiment';
import { battery, initialSize, mounted } from './units';
import {
  arena,
  clamp,
  fieldIndex,
  initialOrders,
  room,
  river,
  bankWidth,
  brook,
  crossings,
  type Formation,
  type Point,
} from './world';
import { mapOffset, grandBook, scene, workshop } from './road';

// Northern edge of the French line, shift of the centre, then the depth
// of the four leading companies. Narrow approaches get a recessed reserve.
const fields: [number, number, number, number, number, number][] = [
  [-17, 0, 4, 4, 4, 4],
  [-29, -3, 2, 4, 6, 8],
  [-26, 1, 7, 4, 4, 7],
  [-32, 0, 5, 3, 3, 5],
  [-17, 3, 8, 6, 4, 2],
  [-24, -2, 4, 6, 6, 4],
  [-28, -4, 8, 6, 5, 3],
  [-30, 3, 4, 4, 7, 7],
  [-26, 0, 3, 5, 5, 3],
  [-27, 2, 7, 6, 4, 3],
  [-17, 0, 6, 4, 4, 6],
  [-17, -1, 6, 3, 3, 6],
];
for (const stage of grandBook) {
  const { id, w, h } = stage.field!;
  const offset = ((w + h + id) % 9) - 4;
  fields.push([
    stage.width ? -17 : -24 - (id % 11),
    offset,
    2 + (id % 6),
    2 + (w % 5),
    2 + (h % 5),
    2 + ((h + w) % 6),
  ]);
}
export function setLine(map: number, river: boolean) {
  fields[map - mapOffset] = [river ? -17 : -25, 0, 3, 3, 3, 3];
}
export const arrivalDepth = 22;
const boundaries = new Map<number, Trace>();

// Frontage is signed, in map space. The same polyline drives the blue overlay,
// works, formation previews and the most advanced file allowed on either wing.
function profile(map: number): Trace | undefined {
  const district = country(map)?.district;
  if (!district) return;
  const cached = boundaries.get(map);
  if (cached) return cached;
  const width = arena(map).right;
  const advance = Math.min(39, -fields[map - mapOffset][0] + 3);
  let trace: Trace;
  if (district.study?.perimeter) {
    trace = [[-width,2],...district.study.perimeter,[width,2]];
  } else if (river(map)) {
    const [lo, mid, hi] = crossings[map];
    // Leave the banks and the decks themselves neutral. Each approach has
    // room for a short column, with a deeper wedge at the principal span.
    trace = [
      [-width, 3],
      [lo - 17, -8],
      [lo, -13],
      [lo + 8, -11],
      [mid, -15],
      [hi - 8, -10],
      [hi, -13],
      [hi + 17, -6],
      [width, 4],
    ];
    trace = trace
      .filter(([x], i) => i === 0 || i === trace.length - 1 || (x > -width && x < width))
      .sort((a, b) => a[0] - b[0]);
  } else {
    const w = Math.min(142, width * 0.87);
    switch (district.formation) {
      case 'left':
      case 'right': {
        const sign = district.formation === 'left' ? 1 : -1;
        trace = [
          [-width, 1],
          [-w * 0.86, -advance * 0.74],
          [-w * 0.45, -advance - 5],
          [w * 0.25, -19],
          [w * 0.68, -13],
          [width, 3],
        ];
        if (sign < 0) trace = trace.reverse().map(([x, z]) => [-x, z]);
        break;
      }
      case 'wings':
        trace = [
          [-width, 1],
          [-w * 0.79, -advance],
          [-w * 0.43, -advance + 3],
          [-w * 0.24, -10],
          [w * 0.25, -10],
          [w * 0.47, -advance],
          [w * 0.75, -advance],
          [width, 2],
        ];
        break;
      case 'steps':
        trace = [
          [-width, 2],
          [-w * 0.74, -12],
          [-w * 0.38, -12],
          [-w * 0.32, -advance],
          [w * 0.13, -advance],
          [w * 0.2, -20],
          [w * 0.81, -20],
          [width, 2],
        ];
        if (district.hand < 0) trace = trace.reverse().map(([x, z]) => [-x, z]);
        break;
      case 'column':
      case 'bridgehead':
        trace = [
          [-width, 6],
          [-w * 0.55, -3],
          [-22, -advance],
          [22, -advance],
          [w * 0.55, -3],
          [width, 6],
        ];
        break;
      case 'arc':
        trace = [
          [-width, 2],
          [-w * 0.75, -17],
          [-w * 0.38, -advance + 2],
          [0, -advance - 5],
          [w * 0.38, -advance + 2],
          [w * 0.75, -17],
          [width, 2],
        ];
        break;
      default:
        trace = [
          [-width, 0],
          [-w * 0.84, -advance + 5],
          [w * 0.84, -advance + 5],
          [width, 0],
        ];
    }
  }
  if (scene(map).field?.chapter === 'russia') {
    // Keep the original redoubts and their rear entrances deployable on
    // both marches. The bridge approaches stay on our side of the water.
    const ridge = -17;
    const keys = [...new Set([...trace.map(([x]) => x), -56, -34, 34, 56])].sort((a, b) => a - b);
    trace = keys.map(x => [x, Math.min(heightAt(trace, x), Math.abs(x) <= 56 ? ridge : Infinity)]);
  }
  boundaries.set(map, trace);
  return trace;
}
function heightAt(trace: Trace, x: number) {
  const last = trace[trace.length - 1];
  if (x <= trace[0][0]) return trace[0][1];
  if (x >= last[0]) return last[1];
  for (let k = 1; k < trace.length; k++) {
    const [u, v] = trace[k];
    if (x > u) continue;
    const [a, b] = trace[k - 1];
    return b + ((v - b) * (x - a)) / (u - a);
  }
  return last[1];
}
export function deploymentEdge(map: number, extent = arena(map).right): Trace {
  const trace = profile(map);
  if (!trace) {
    const z = lineLimit(map, false);
    return extent <= 80
      ? [
          [-extent, z],
          [extent, z],
        ]
      : [
          [-extent, -1],
          [-80, -1],
          [-80, z],
          [80, z],
          [80, -1],
          [extent, -1],
        ];
  }
  return [
    [-extent, heightAt(trace, -extent)],
    ...trace.filter(([x]) => Math.abs(x) < extent),
    [extent, heightAt(trace, extent)],
  ];
}
export function lineLimit(map: number, fighting: boolean, x = 0, halfWidth = 0) {
  const bounds = arena(map);
  if (map < mapOffset) return bounds.front;
  if (fighting) return bounds.front + arrivalDepth;
  const trace = profile(map);
  if (!trace) return Math.abs(x) + halfWidth > 80 ? -1 : fields[map - mapOffset][0];
  if (!halfWidth) return heightAt(trace, x);
  const left = x - halfWidth,
    right = x + halfWidth;
  let z = Math.max(heightAt(trace, left), heightAt(trace, right));
  for (const [u, v] of trace) if (u > left && u < right) z = Math.max(z, v);
  return z;
}
export function offLimits(map: number, fighting: boolean, p: Point) {
  return p.z < lineLimit(map, fighting, p.x) - 1e-6;
}
export function limitOrder(map: number, fighting: boolean, f: Formation, n: number) {
  if (map < mapOffset) return f;
  const bounds = arena(map);
  const r = room(f, n, map);
  const z = lineLimit(map, fighting, f.x, bounds.right - r.right) + (r.front - bounds.front);
  if (z > r.rear && f.files < Math.min(60, n)) {
    const wider = { ...f, files: f.files + 1 };
    const fit = room(wider, n, map);
    wider.x = clamp(wider.x, fit.left, fit.right);
    wider.z = Math.min(wider.z, fit.rear);
    return limitOrder(map, fighting, wider, n);
  }
  return f.z < z ? { ...f, z: Math.min(r.rear, z) } : f;
}
type Block = Point & { w: number; d: number };
function block(map: number, f: Formation, n: number): Block {
  const r = room(f, n, map),
    bounds = arena(map);
  return { x: f.x, z: f.z, w: bounds.right - r.right, d: bounds.rear - r.rear };
}
function conflicts(v: Block, b: Block) {
  return Math.abs(v.x - b.x) < v.w + b.w + 1.15 && Math.abs(v.z - b.z) < v.d + b.d + 1.15;
}
function obstacles(c: Campaign, map: number) {
  const blocks: Block[] = [...landmarks(map)];
  for (const w of c.works)
    if (w.life > 0) {
      const p = corners(w);
      blocks.push({
        x: w.x,
        z: w.z,
        w: Math.max(...p.map((q) => Math.abs(q.x - w.x))),
        d: Math.max(...p.map((q) => Math.abs(q.z - w.z))),
      });
    }
  return blocks;
}
export function anchor(map: number, i: number, arm: Arm, layout: Campaign['deployment'] = 'wide'): Formation {
  const shape = {
    angle: 0,
    files: mounted(arm) ? 10 : battery(arm) ? 8 : 20,
    spread: mounted(arm) ? 1.66 : battery(arm) ? 2.3 : undefined,
  };
  if (map < mapOffset) return { ...initialOrders[i], ...(shape.spread ? { spread: shape.spread } : {}) };
  const start = scene(map)?.design?.positions[i];
  if (start) return { ...shape, ...start, files: workshop.album!.units[i].files };
  const [, x, a, b, c, d] = fields[map - mapOffset],
    depth = Math.max(a, b, c, d);
  const base = [
    [-42, a],
    [-14, b],
    [14, c],
    [42, d],
    [-16, depth + 12],
    [16, depth + 12],
    [-68, Math.max(7, a + 3)],
    [68, Math.max(7, d + 3)],
    [0, depth + 6],
    [-44, depth + 12],
    [44, depth + 12],
    [0, depth + 22],
    [-69, depth + 15],
    [69, depth + 15],
    [-29, depth + 24],
    [29, depth + 24],
    [-94, 10],
    [94, 10],
    [-120, 10],
    [120, 10],
    [-94, 24],
    [94, 24],
    [-120, 24],
    [120, 24],
    [-13, depth + 32],
    [13, depth + 32],
  ][i] ?? [(((i - 26) % 7) - 3) * 27, depth + 12 + 10 * Math.floor((i - 26) / 7)];
  // Cover breakthroughs on the rear road without pulling the two Guard
  // companies out of their own posts. The final fit checks nearby works.
  if (layout === 'reserve') {
    const back: Record<number, number[]> = {
      6: [-58, depth + 13],
      7: [58, depth + 13],
      9: [-28, depth + 9],
      10: [28, depth + 9],
      11: [0, depth + 19],
      12: [-84, depth + 6],
      13: [84, depth + 6],
      14: [-26, depth + 22],
      15: [26, depth + 22],
      16: [-77, 7],
      17: [77, 7],
      18: [-8, depth + 28],
      19: [38, depth + 31],
      20: [-48, depth + 20],
      21: [48, depth + 20],
      22: [-72, depth + 25],
      23: [72, depth + 25],
      24: [-14, depth + 39],
      25: [14, depth + 39],
    };
    const [a, b] = back[i] ?? base;
    return { ...shape, x: x + a, z: b, angle: i === 6 ? -0.2 : i === 7 ? 0.2 : 0 };
  }
  return { ...shape, x: base[0] + x, z: base[1], angle: i === 6 ? -0.12 : i === 7 ? 0.12 : 0 };
}
// The detachment may be companies II, VII and XII. Centre those three blocks
// in the preview instead of leaving holes for all nine companies at camp.
function detachmentAnchor(c: Campaign, map: number, ids: number[], i: number, origin: Formation) {
  const rear = c.deployment === 'reserve';
  const width = rear ? Math.min(6, Math.ceil(ids.length * 0.58)) : Math.min(7, ids.length);
  const position = ids.indexOf(i),
    row = Math.floor(position / width);
  const n = Math.min(width, ids.length - row * width);
  const [, centre, ...depths] = fields[map - mapOffset];
  return {
    ...origin,
    angle: 0,
    x: centre + ((position % width) - (n - 1) * 0.5) * (rear ? 25 : 29),
    z: Math.max(...depths) + row * (rear ? 19 : 13) + (rear && ids.length === 1 ? 12 : 0),
  };
}
// Find room for the *whole* formation. Per-man nudges alone let distinct
// battalions interleave. Leave the other companies untouched when recruiting.
export function deployLine(c: Campaign, selection?: number[], detachment = false) {
  // Only the vanguard occupies deployment ground. Reinforcements keep their
  // company records and take a fresh position when they arrive on the road.
  const party = c.companies.length > 24 ? fieldParty(c) : undefined;
  const ids = selection ?? party?.ids ?? c.companies.map((_, i) => i);
  if (!selection && party) detachment = true;
  const map = fieldIndex(c),
    bounds = arena(map);
  const sizes: number[] = c.companies.map((co) => (c.route?.custom ? 0 : initialSize(co.arm, c))),
    live = sizes.map(() => 0);
  for (const man of c.roster) if (!man.fallen) live[man.company]++;
  for (let i = 0; i < sizes.length; i++) sizes[i] = Math.max(1, sizes[i], live[i]);
  const taken = obstacles(c, map);
  const coast = country(map)?.coast;
  for (const [i, co] of c.companies.entries()) {
    if (!detachment && !ids.includes(i) && (!party || party.ids.includes(i)) && live[i])
      taken.push(block(map, co.order, live[i]));
  }
  const chosen = new Map<number, Formation>();
  const engagement =
    c.route && !c.route.custom && ids.length > 1 && c.deployment !== 'reserve'
      ? orderBook(c)?.engagement
      : undefined;
  const march = engagement === 'march' && marches[scene(map).name];
  const opening =
    c.route && !c.route.custom && ids.length > 1 && c.deployment !== 'reserve'
      ? orderBook(c)?.path[0]
      : undefined;
  const crossing =
    opening?.at.some((k) => k === 'bridge' || k === 'ford' || k === 'span') || opening?.via === 'span';
  const wings = engagement === 'wings' || engagement === 'ambush';
  const deployed = ids.filter((i) => live[i]);
  const district = country(map)?.district;
  // The smaller army's opening and the retreat from Krasny must keep the
  // reserves within reach of their hospital and clear of the ice.
  const homeGuard = !c.route?.grand && (scene(map)?.name === 'Smolensk' || scene(map)?.name === 'Krasny');
  const local = district && !homeGuard && !c.wing && !c.coop && c.deployment !== 'reserve' && !march && !wings;
  const perimeter = district?.study?.perimeter;
  const forward = local && perimeter ? Math.min(...perimeter.map(([,z])=>z)) : 0;
  const front = forward || (homeGuard ? -3 : c.wing
    ? -17
    : c.route?.custom
      ? -15
      : district
        ? engagement === 'assault' || scene(map)?.name === 'Valmy'
          ? -7
          : -35
        : -3);
  const frame = (x: number, w: number) => Math.max(front, lineLimit(map, false, x, w));
  for (const i of ids) {
    const co = c.companies[i];
    if (!co) continue;
    const origin = anchor(map, c.wing ? i % 6 : i, co.arm, c.deployment);
    const ideal =
      detachment && !c.wing && map >= mapOffset ? detachmentAnchor(c, map, ids, i, origin) : origin;
    if (!c.route && !c.wing) {
      chosen.set(i, ideal);
      continue;
    }
    if (local) {
      const layout = district.formation;
      const n = live[i] ? deployed.indexOf(i) : deployed.length + ids.indexOf(i);
      const file = n % 4;
      const side = n % 2 ? 1 : -1;
      const flank = layout === 'left' ? -1 : layout === 'right' ? 1 : 0;
      // Form a real echelon or advance guard. Keep intact companies and
      // use the usual fit pass for town walls, deployed works and reserves.
      const picket = district.study?.pickets?.[n];
      if (picket) {
        [ideal.x,ideal.z]=picket;
        ideal.files = Math.min(ideal.files,16);
      } else if (layout === 'bridgehead' || layout === 'column') {
        const [left, mid, right] = crossings[map];
        const funnel = layout === 'column';
        const width = funnel ? 3 : 4;
        const row = Math.floor(n / width);
        ideal.x = funnel ? [0, -21, 21][n % width] : [mid - 11, mid + 11, left - 5, right + 5][file];
        ideal.z = (funnel ? -12 : 11) + row * (funnel ? 15 : 12) + (n % width === 0 ? 0 : 3);
        ideal.files = Math.min(ideal.files, funnel ? 11 : 15);
        ideal.angle = funnel ? -0.11 * Math.sign(ideal.x) : 0;
      } else if (layout === 'wings') {
        ideal.x = side * (Math.min(82, bounds.right * 0.55) + [0, 0, -26, -26, 26, 26][n % 6]);
        ideal.z = -19 + 14 * Math.floor(n / 6);
        ideal.angle = -side * 0.2;
      } else {
        const lean = layout === 'steps' ? district.hand : flank;
        ideal.x += lean * Math.min(31, bounds.right * 0.17);
        if (n < 8) {
          if (layout === 'arc') ideal.angle = -clamp(ideal.x / 168, -0.36, 0.36);
          else if (flank) ideal.angle = -flank * 0.19;
          ideal.z =
            frame(ideal.x, 12) +
            (engagement === 'holdout' ? 8 : 16) +
            (n === 4 || n === 5 ? 15 : 0) +
            (n === 6 || n === 7 ? 4 : 0);
        } else if (battery(co.arm)) {
          if (scene(map).name === 'Valmy' && n === 8) {
            // Cover the mill from the forward shoulder, with a clear gap
            // for dispatch riders and wagons on the centre road.
            ideal.x = -22;
            ideal.z = -4;
          } else ideal.z -= 6;
        }
      }
    } else if (homeGuard && scene(map)?.name === 'Smolensk') {
      // The lead company covers the central crossing. Leave space on
      // its left for the files coming over from the western road.
      ideal.x += 35;
      ideal.angle = -.31;
      ideal.z += Math.max(0, 10 - ideal.x * .12);
    } else if (opening && !engagement && map >= mapOffset && deployed.length <= 12) {
      // Approach a bridge from a recessed column. Elsewhere vary the axis
      // of approach, leaving hand-placed deployments and reserves intact.
      const side = map % 2 ? 1 : -1;
      if (crossing) {
        ideal.z += 14;
        ideal.x *= 0.82;
      } else if (map % 3 === 0) {
        ideal.x += side * bounds.right * 0.23;
        ideal.angle = -side * 0.31;
        ideal.z += Math.max(0, 10 - side * ideal.x * 0.12);
      } else if (map % 3 === 1 && opening.at.length === 1 && i < 9) {
        ideal.z += Math.min(19, Math.abs(ideal.x) * 0.28);
        ideal.angle = -Math.sign(ideal.x) * 0.26;
      }
    }
    if (march) {
      const n = live[i] ? deployed.indexOf(i) : deployed.length + ids.indexOf(i);
      const width = Math.max(2, Math.ceil(deployed.length / 3));
      ideal.files = Math.min(ideal.files, 12);
      ideal.x = march.approach + ((n % width) - (width - 1) / 2) * 26;
      ideal.z = 6 + Math.floor(n / width) * 15 + (n % width) * 1.4;
      ideal.angle = Math.sign(march.first.x) * 0.24;
    }
    if (wings) {
      // Alternate active companies across approaches, even for a sparse roster.
      const iWing = live[i] ? deployed.indexOf(i) : deployed.length + ids.indexOf(i);
      const side = iWing % 2 ? 1 : -1;
      ideal.x =
        side *
        (bounds.right * (engagement === 'ambush' ? 0.35 : 0.53) + (Math.floor(iWing / 2) % 2 ? 15 : -15));
      ideal.z = 6 + Math.floor(iWing / 4) * 14;
      ideal.angle = engagement === 'ambush' ? -side * 0.38 : 0;
    }
    if (c.wing) {
      const right = i >= c.wing.split;
      const line = c.wing.active.filter((id) => id >= c.wing!.split === right);
      const k = line.indexOf(i),
        width = Math.max(2, Math.min(5, Math.ceil(bounds.right / 28)));
      ideal.x = (right ? 1 : -1) * (14 + 26 * (k % width));
      ideal.z = 6 + 14 * Math.floor(k / width);
      if (!c.route) {
        ideal.files = 10;
        ideal.x = (right ? 1 : -1) * (12 + 19 * (k % 3));
        ideal.z = -5 + 11 * Math.floor(k / 3);
        chosen.set(i, ideal);
        continue;
      }
    } else if (c.coop) {
      // Keep counterparts on opposite banks of the deployment line.
      const local = i % 9;
      const side = i < 9 ? -1 : 1;
      ideal.x = side * [14, 41, 68, 14, 41, 68, 93, 93, 24][local];
      ideal.z = [6, 6, 6, 19, 19, 19, 8, 21, 32][local];
    }
    const candidate = block(map, ideal, sizes[i]);
    const free = (x: number, z: number) => {
      if (c.route?.custom && (Math.abs(x) > bounds.right - 4 || z > 48)) return false;
      if (
        Math.abs(x) + candidate.w > bounds.right ||
        z + candidate.d > bounds.rear ||
        z - candidate.d < frame(x, candidate.w)
      )
        return false;
      if (forward && river(map) && Math.abs(z-brook(x,map))<bankWidth[map]+candidate.d+3) return false;
      candidate.x = x;
      candidate.z = z;
      if (coast?.shores.some((s) => s.touches(x,z,candidate.w+1,candidate.d+1))) return false;
      return !taken.some((a) => conflicts(candidate, a));
    };
    let spot = free(ideal.x, ideal.z) ? candidate : undefined;
    if (!spot) {
      let best = Infinity;
      for (
        let z = district ? Math.ceil(front + candidate.d) : c.wing ? -14 : c.route?.custom ? -11 : 2;
        z <= bounds.rear;
        z++
      )
        for (let x = Math.ceil(bounds.left + 1); x < bounds.right; x++) {
          const cost = (x - ideal.x) ** 2 + 1.45 * (z - ideal.z) ** 2;
          if (cost >= best || !free(x, z)) continue;
          best = cost;
          spot = { ...candidate };
        }
    }
    if (!spot) return false;
    chosen.set(i, { ...ideal, x: spot.x, z: spot.z });
    if (live[i]) taken.push(spot);
  }
  for (const [i, order] of chosen) c.companies[i].order = order;
  return true;
}

// Compute previews against the same units, fortifications and obstacles as
// the actual deployment, without touching the rolling save or current posts.
export function proposedLine(
  c: Campaign,
  deployment: NonNullable<Campaign['deployment']>,
  party?: readonly number[],
) {
  if (!c.route || c.route.custom || c.status !== 'camp') return;
  const companies = c.companies.map((co) => ({ ...co }));
  if (party && (!party.length || new Set(party).size !== party.length || party.some((i) => !companies[i])))
    return;
  const ids = party ? [...party].sort((i, j) => i - j) : undefined;
  if (deployLine({ ...c, companies, deployment }, ids, !!ids)) return companies.map((co) => co.order);
}
// A posting can be changed freely in camp. Plan against a draft so a
// crowded deployment never leaves the saved orders half changed.
export function selectDuty(c: Campaign, other: boolean) {
  if (c.status !== 'camp' || !c.route || !alternateDuty(c)) return false;
  if ((c.route.alternate === c.night) === other) return true;
  const route = { ...c.route };
  if (other) route.alternate = c.night;
  else delete route.alternate;
  delete route.posting;
  delete route.relief;
  const draft = { ...c, route };
  const ids = fieldParty(draft)?.ids;
  if (!deployLine(draft, ids, !!ids)) return false;
  c.route = route;
  return true;
}
export function setDeployment(c: Campaign, key: string, party?: readonly number[]) {
  if (key !== 'wide' && key !== 'reserve') return false;
  const proposed = proposedLine(c, key, party);
  if (!proposed) return false;
  c.deployment = key;
  for (const [i, co] of c.companies.entries()) co.order = proposed[i];
  return true;
}

// Apply one common translation to a group to preserve depth and spacing.
export function fitMoves(
  map: number,
  fighting: boolean,
  moves: { id: number; to: Formation }[],
  squads: { men: unknown[] }[],
) {
  if (map < mapOffset || moves.length === 0) return false;
  let shift = 0,
    space = Infinity;
  for (const step of moves) {
    const n = squads[step.id].men.length;
    const limited = limitOrder(map, fighting, step.to, n);
    shift = Math.max(shift, limited.z - step.to.z);
    space = Math.min(space, room(limited, n, map).rear - step.to.z);
    if (limited.files !== step.to.files) step.to = { ...limited, z: step.to.z };
  }
  if (shift > 0)
    for (const m of moves)
      m.to = limitOrder(
        map,
        fighting,
        { ...m.to, z: m.to.z + Math.min(space, shift) },
        squads[m.id].men.length,
      );
  return shift > 0;
}
