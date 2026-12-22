import type { Navigation } from './navigation';
import { country } from './geography';
import { arena, clamp, dist2, fork, road, type Point } from './world';

type Node = Point & { id: number; links: { to: number; metres: number }[] };
type Gate = Point & { side: 'left' | 'right' | 'front' | 'rear' };
const distance = (a: Point, b: Point) => Math.sqrt(dist2(a, b));

// The convoy network is sampled from the *painted* roads, including their
// bridge approaches. Reuse it until an ice cut, fallen building or new work
// changes the navigator. No pathfinding or scenery scan per rendered frame.
class Carriageways {
  readonly revision: number;
  readonly nodes: Node[] = [];
  readonly gates: Gate[] = [];
  constructor(
    private readonly nav: Navigation,
    map: number,
  ) {
    this.revision = nav.revision;
    const { left, right, front, rear } = arena(map);
    const cells = new Map<number, Node[]>();
    const link = (a: Node, b: Node) => {
      if (!nav.clear(a, b)) return;
      const d = distance(a, b);
      a.links.push({ to: b.id, metres: d });
      b.links.push({ to: a.id, metres: d });
    };
    const add = (x: number, z: number, prev?: Node) => {
      if (x < left - 0.01 || x > right + 0.01 || z < front - 0.01 || z > rear + 0.01) return;
      const node: Node = { x, z, id: this.nodes.length, links: [] };
      if (nav.solid(node)) return;
      const key = Math.floor(z / 4) * 1024 + Math.floor(x / 4);
      // Join roads at intersections, not across a block of houses.
      for (let u = -1; u <= 1; u++)
        for (let v = -1; v <= 1; v++) {
          const neighbours = cells.get(key + u + v * 1024);
          if (neighbours) for (const other of neighbours) if (dist2(node, other) <= 13) link(node, other);
        }
      if (prev && dist2(prev, node) > 13) link(node, prev);
      this.nodes.push(node);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push(node);
      const side =
        x <= left + 0.01
          ? 'left'
          : x >= right - 0.01
            ? 'right'
            : z <= front + 0.01
              ? 'front'
              : z >= rear - 0.01
                ? 'rear'
                : undefined;
      if (side) this.gates.push({ side, x, z });
      return node;
    };
    const span = (x: number, z: number, bx: number, bz: number, prev?: Node) => {
      const n = Math.max(1, Math.ceil(Math.hypot(bz - z, bx - x) / 3.1));
      for (let k = 1; k <= n; k++) prev = add(x + ((bx - x) * k) / n, z + ((bz - z) * k) / n, prev);
      return prev;
    };
    for (const side of [0, -1, 1]) {
      const at = (z: number) => (side ? fork(z, map, side) : road(z, map));
      let z = side ? 9 : rear,
        x = at(z),
        prev = add(x, z);
      while (z > front) {
        const bz = Math.max(front, z - 3),
          bx = at(bz);
        prev = span(x, z, bx, bz, prev);
        z = bz;
        x = bx;
      }
    }
    for (const lane of country(map)?.district?.lanes ?? []) {
      let [x, z] = lane[0];
      let prev = add(x, z);
      for (let k = 1; k < lane.length; k++) {
        const [bx, bz] = lane[k],
          dx = bx - x,
          dz = bz - z;
        // Keep exact endpoints even if the sketch extends past the playable field.
        const a = Math.max(
          dx ? clamp(((dx > 0 ? left : right) - x) / dx, 0, 1) : 0,
          dz ? clamp(((dz > 0 ? front : rear) - z) / dz, 0, 1) : 0,
        );
        const b = Math.min(
          dx ? clamp(((dx > 0 ? right : left) - x) / dx, 0, 1) : 1,
          dz ? clamp(((dz > 0 ? rear : front) - z) / dz, 0, 1) : 1,
        );
        if (a > 0 && a < 1) prev = add(x + dx * a, z + dz * a);
        if (b > a) prev = span(x + dx * a, z + dz * a, x + dx * b, z + dz * b, prev);
        x = bx;
        z = bz;
      }
    }
  }
  across(z: number) {
    let near = this.gate({ x: this.nav.bounds.left, z }, 'left');
    let far = this.gate({ x: this.nav.bounds.right, z }, 'right');
    let best = Infinity;
    // Choose the pair together. The nearest eastern and western gate may
    // open on entirely different roads separated by a frozen lake.
    for (const a of this.gates)
      if (a.side === 'left')
        for (const b of this.gates)
          if (b.side === 'right') {
            const route = this.route(a, b);
            if (!route?.length) continue;
            let length = 0,
              last: Point = a;
            for (const p of [...route, b]) {
              const d = distance(last, p);
              length += d * (d > 5 ? 6 : 1);
              last = p;
            }
            const cost = length + 0.22 * (Math.abs(z - a.z) + Math.abs(z - b.z));
            if (cost < best) {
              best = cost;
              near = { x: a.x, z: a.z };
              far = { x: b.x, z: b.z };
            }
          }
    return { west: near, east: far };
  }
  gate(at: Point, side?: Gate['side']) {
    const { bounds } = this.nav;
    let best = Infinity,
      exit: Gate | undefined;
    for (const g of this.gates) {
      if (side && side !== g.side) continue;
      const d = dist2(at, g);
      if (d < best) {
        exit = g;
        best = d;
      }
    }
    if (!exit) {
      const x = side === 'left' ? bounds.left : side === 'right' ? bounds.right : 0;
      const z = x ? bounds.front * 0.41 : side === 'front' ? bounds.front : bounds.rear;
      return this.nav.space({ x, z });
    }
    return { x: exit.x, z: exit.z };
  }
  route(from: Point, goal: Point) {
    const nav = this.nav;
    if (dist2(from, goal) < 9 ** 2) return nav.via(from, goal);
    const n = this.nodes.length;
    const cost = new Float64Array(n).fill(Infinity);
    const prev = new Int32Array(n).fill(-1);
    const seen = new Uint8Array(n);
    const fringe: number[] = [];
    let best = Infinity,
      last = -1;
    // Charge extra for every metre off the road. A short driveway at each
    // end is fine, a diagonal dash across fields or a river is not.
    const penalty = 3.35;
    let closest = Infinity;
    for (const p of this.nodes) {
      const d = distance(from, p);
      if (d < closest && nav.clear(from, p)) closest = d;
    }
    if (!Number.isFinite(closest)) return nav.via(from, goal);
    for (const p of this.nodes) {
      const d = distance(from, p);
      if (d > closest + 12 || !nav.clear(from, p)) continue;
      cost[p.id] = d * penalty;
      fringe.push(p.id);
    }
    while (fringe.length) {
      let index = 0;
      for (let i = 1; i < fringe.length; i++) if (cost[fringe[i]] < cost[fringe[index]]) index = i;
      const id = fringe[index],
        p = this.nodes[id];
      fringe[index] = fringe[fringe.length - 1];
      fringe.pop();
      if (cost[id] >= best) break;
      seen[id] = 1;
      const finish = cost[id] + distance(p, goal) * penalty;
      if (finish < best && nav.clear(p, goal)) {
        best = finish;
        last = id;
      }
      for (const { to, metres } of p.links) {
        if (seen[to]) continue;
        const next = cost[id] + metres;
        if (next >= cost[to]) continue;
        if (cost[to] === Infinity) fringe.push(to);
        cost[to] = next;
        prev[to] = id;
      }
    }
    // A severed bridge or an entrenched town can disconnect the road graph.
    // Always keep the ordinary collision-checked route as a fallback.
    if (last < 0) return nav.via(from, goal);
    if (best > distance(from, goal) * penalty) {
      // A broken approach can leave both halves of a road usable. Roll
      // around a local crater instead of doubling back to the next valley.
      const bypass = nav.via(from, goal);
      if (bypass) {
        let length = 0, previous = from;
        for (const p of bypass) {
          length += distance(previous,p);
          previous = p;
        }
        if ((length + distance(previous, goal)) * penalty < best) return bypass;
      }
    }
    const result: Point[] = [];
    for (let k = last; k >= 0; k = prev[k]) {
      const { x, z } = this.nodes[k];
      result.push({ x, z });
    }
    return result.reverse();
  }
}
const networks = new WeakMap<Navigation, Carriageways>();
function roads(nav: Navigation) {
  let network = networks.get(nav);
  if (!network || network.revision !== nav.revision)
    networks.set(nav, (network = new Carriageways(nav, nav.map ?? 0)));
  return network;
}
export const throughRoad = (nav: Navigation, z: number) => roads(nav).across(z);
export const roadGate = (nav: Navigation, at: Point, side?: Gate['side']) => roads(nav).gate(at, side);
export const carriageRoute = (nav: Navigation, from: Point, to: Point) => roads(nav).route(from, to);
