import type { IceHole } from './ice';
import { isPosition } from './defences';
import { country, landmarks, type Feature } from './geography';
import { arena, bankWidth, channelFront, channelRear, bridgeWidth, brook, decks, clamp, dist2, Point, water } from './world';
import { corners, fortSize, postWall, local, touches, gateHalfWidth } from './engineering';
import type { Building } from './regiment';

// A large deployment can contain thousands of slots. Index them by
// two-metre squares, but test the original distance and keep exact points,
// including deck height and facing. No permanent grid per formation.
const slotKey = (x: number, z: number) => z * 1024 + x;
const clearance = Math.sqrt(0.52);
export class Reservations {
  private readonly cells = new Map<number, Point[]>();
  push(p: Point) {
    const key = slotKey(Math.floor(p.x / 2), Math.floor(p.z / 2));
    const cell = this.cells.get(key);
    if (cell) cell.push(p);
    else this.cells.set(key, [p]);
  }
  free(p: Point) {
    const lastX = Math.floor((p.x + clearance) / 2),
      lastZ = Math.floor((p.z + clearance) / 2);
    for (let z = Math.floor((p.z - clearance) / 2); z <= lastZ; z++) {
      for (let x = Math.floor((p.x - clearance) / 2); x <= lastX; x++) {
        const points = this.cells.get(slotKey(x, z));
        if (points) for (const q of points) if (dist2(p, q) <= 0.52) return false;
      }
    }
    return true;
  }
}
function vacant(p: Point, reserved?: Point[] | Reservations) {
  if (!reserved) return true;
  return reserved instanceof Reservations ? reserved.free(p) : reserved.every((q) => dist2(p, q) > 0.52);
}

// Half-unit navigation cells leave a little room beyond the deployment
// rectangle so that the ends of a long fortification can be rounded.
function gridFor(bounds: ReturnType<typeof arena>) {
  const ox = (bounds.right + 3) * 2,
    oz = (-bounds.front + 5) * 2;
  const cols = ox * 2 + 1,
    rows = oz + (bounds.rear + 6) * 2 + 1,
    size = cols * rows;
  const cell = (x: number, z: number) =>
    clamp(Math.round(x * 2) + ox, 1, cols - 2) + clamp(Math.round(z * 2) + oz, 1, rows - 2) * cols;
  const centre = (i: number) => ({ x: ((i % cols) - ox) * 0.5, z: (Math.floor(i / cols) - oz) * 0.5 });
  const steps = [1, -1, cols, -cols, cols + 1, cols - 1, 1 - cols, -cols - 1];

  return { cols, size, cell, centre, steps, rows, ox, oz };
}
export class Navigation {
  private sweep?: { delta: Int32Array; start: Int32Array; end: Int32Array };
  private readonly grid: ReturnType<typeof gridFor>;
  private blocked: Uint8Array;
  // One bit of information per eight-metre square. Long paths across
  // open fields can skip all fine samples in empty squares.
  private readonly occupied: Uint8Array;
  private readonly across: number;
  private passage: Uint8Array;
  private cost: Float32Array;
  private prev: Int32Array;
  private seen: Uint8Array;
  private heap: number[] = [];
  private rank: number[] = [];
  readonly bounds: ReturnType<typeof arena>;
  constructor(works: Building[], readonly map?: number, holes?: IceHole[], ruins?: ReadonlySet<Feature>,
    barriers: readonly Feature[] = []) {
    const bounds = (this.bounds = arena(map ?? 0));
    const { cols, size, cell } = (this.grid = gridFor(bounds));
    this.blocked = new Uint8Array(size);
    this.across = Math.ceil(cols / 16);
    this.occupied = new Uint8Array(this.across * Math.ceil(this.grid.rows / 16));
    this.passage = new Uint8Array(size);
    this.cost = new Float32Array(size);
    this.prev = new Int32Array(size);
    this.seen = new Uint8Array(size);
    for (const f of barriers.length ? [...landmarks(map ?? 0), ...barriers] : landmarks(map ?? 0)) {
      if (ruins?.has(f)) continue;
      for (let x = Math.ceil((f.x - f.w - 0.59) * 2) / 2; x <= f.x + f.w + 0.59; x += 0.5) {
        for (let z = Math.ceil((f.z - f.d - 0.59) * 2) / 2; z <= f.z + f.d + 0.59; z += 0.5)
          this.blocked[cell(x, z)] = 1;
      }
    }
    if (map !== undefined)
      for (let z = channelFront[map]; z <= channelRear[map]; z += 0.5)
        for (let x = bounds.left - 3; x <= bounds.right + 3; x += 0.5)
          if (water(x, z, map, 0.48)) this.blocked[cell(x, z)] = 1;
    // Interpolate once per half-metre row. All wet cells beyond this
    // point belong to the same cove, up to the edge of the battlefield.
    const coast = map !== undefined ? country(map)?.coast : undefined;
    if(coast)for(const p of coast.ponds){
      for(let z=p.front;z<=p.rear;z+=.5){
        const last=p.at(z,1)+.48;
        for(let x=Math.ceil(2*(p.at(z,0)-.48))*.5;x<=last;x+=.5)this.blocked[cell(x,z)]=1;
      }
    }
    if (coast) for (const s of coast.shores) {
      for (let z=bounds.front-2;z<=bounds.rear+2;z+=.5) {
        const first=Math.ceil(2*(s.width(z)-.48))/2;
        for(let u=first;u<=bounds.right+2;u+=.5) this.blocked[cell(s.side*u,z)]=1;
      }
    }
    for (const w of works) {
      if (w.life <= 0) continue;
      const points = corners(w);
      const minX = Math.min(...points.map((p) => p.x)),
        maxX = Math.max(...points.map((p) => p.x));
      const minZ = Math.min(...points.map((p) => p.z)),
        maxZ = Math.max(...points.map((p) => p.z));
      for (let z = Math.floor(minZ - 1); z <= maxZ + 1; z += 0.5)
        for (let x = Math.floor(minX - 1); x <= maxX + 1; x += 0.5) {
          if (!touches(w, { x, z }, 0.62)) continue;
          if (w.kind === 'gate' && Math.abs(local(w, { x, z }).x) < gateHalfWidth - 0.26) {
            this.passage[cell(x, z)] = 1;
            continue;
          }
          if (w.kind === 'redoubt') {
            const q = local(w, { x, z }),
              f = fortSize(w);
            if (
              Math.abs(q.x) < f.x - 0.91 &&
              q.z > -f.z + 1 &&
              (q.z < f.z - 0.98 || Math.abs(q.x) < f.gap - 0.4)
            )
              continue;
          } else if (isPosition(w.kind)) {
            if (!postWall(w, { x, z }, 0.32)) continue;
          } else if (!touches(w, { x, z }, 0.32)) continue;
          this.blocked[cell(x, z)] = 1;
        }
    }
    for (let i = 0; i < size; i++) {
      if (i < cols || i >= size - cols || i % cols === 0 || i % cols === cols - 1) this.blocked[i] = 1;
      if (this.blocked[i]) this.occupied[((i / cols) >> 4) * this.across + ((i % cols) >> 4)] = 1;
    }
    if (holes) for (const hole of holes) this.cut(hole);
  }
  revision = 0;
  // Only touch cells around the new opening. Invalidate shared exit
  // fields immediately but calculate a replacement only when needed.
  cut({ x, z, radius, joins }: IceHole) {
    if (joins) for (const link of joins) this.cut(link);
    const r = radius + 0.65;
    for (let u = Math.ceil((x - r) * 2) / 2; u <= x + r; u += 0.5)
      for (let v = Math.ceil((z - r) * 2) / 2; v <= z + r; v += 0.5)
        if ((u - x) ** 2 + (v - z) ** 2 <= r * r) {
          const i = this.grid.cell(u, v),
            cols = this.grid.cols;
          this.blocked[i] = 1;
          this.occupied[((i / cols) >> 4) * this.across + ((i % cols) >> 4)] = 1;
        }
    this.exits.clear();
    this.revision++;
  }
  // Avoid ending a formation inside an existing work. Keep distinct places
  // for the men whose usual slots are unavailable.
  solid(p: Point, blocked = this.blocked) {
    return !!blocked[this.grid.cell(p.x, p.z)];
  }
  // A temporary route overlay uses exactly the same collision and corner
  // checks as formations. It never alters the field for other units.
  avoiding(centres: readonly Point[], radius: number, reuse?: Uint8Array, extend = false) {
    const { cols, rows, size, ox, oz } = this.grid;
    const blocked = reuse?.length === size ? reuse : new Uint8Array(size);
    if (!extend || blocked !== reuse) blocked.set(this.blocked);
    const r = Math.ceil(radius * 2);
    const spans = Array.from({ length: r + 1 }, (_, j) => Math.sqrt(r * r - j * j));
    // Overlapping safety circles used to repaint the same patch of road
    // hundreds of times. For a crowd, mark the exact ends of each interval
    // and count the overlap once, within the touched part of each row.
    const sweep =
      centres.length < 128
        ? undefined
        : (this.sweep ??= {
            delta: new Int32Array(size),
            start: new Int32Array(rows),
            end: new Int32Array(rows),
          });
    if (sweep) {
      sweep.start.fill(size);
      sweep.end.fill(0);
    }
    for (const p of centres) {
      const x = p.x * 2,
        z = Math.round(p.z * 2) + oz;
      for (let j = -r; j <= r; j++) {
        const span = spans[Math.abs(j)];
        const row = clamp(z + j, 1, rows - 2),
          base = row * cols;
        const left = base + clamp(Math.round(x - span) + ox, 1, cols - 2);
        const right = base + clamp(Math.round(x + span) + ox, 1, cols - 2) + 1;
        if (sweep) {
          sweep.delta[left]++;
          sweep.delta[right]--;
          if (left < sweep.start[row]) sweep.start[row] = left;
          if (right > sweep.end[row]) sweep.end[row] = right;
        } else blocked.fill(1, left, right);
      }
    }
    if (sweep) {
      const { delta, start, end } = sweep;
      for (let z = 1; z < rows - 1; z++) {
        let level = 0;
        for (let i = start[z], stop = end[z]; i <= stop; i++) {
          level += delta[i];
          delta[i] = 0;
          if (level) blocked[i] = 1;
        }
      }
    }
    return blocked;
  }
  space(goal: Point, reserved?: Point[] | Reservations, accepts?: (p: Point) => boolean) {
    const { cell, cols, centre } = this.grid;
    const bounds = this.bounds;
    const id = cell(goal.x, goal.z);
    if (!this.blocked[id] && !this.passage[id] && vacant(goal, reserved) && (!accepts || accepts(goal)))
      return goal;
    for (let r = 1; r < 36; r++) {
      let best = Infinity,
        spot: Point | undefined;
      for (let t = -r; t <= r; t++)
        for (const d of [r * cols + t, -r * cols + t, r + t * cols, -r + t * cols]) {
          const i = id + d;
          if (this.blocked[i] !== 0 || this.passage[i]) continue;
          const pt = centre(i),
            dist = dist2(pt, goal);
          if (
            pt.x < bounds.left ||
            pt.x > bounds.right ||
            pt.z < bounds.front ||
            pt.z > Math.max(bounds.rear, goal.z)
          )
            continue;
          if (dist < best && dist < (r + 1) ** 2 && vacant(pt, reserved) && (!accepts || accepts(pt))) {
            best = dist;
            spot = pt;
          }
        }
      if (spot) return spot;
    }
    return goal;
  }
  clear(a: Point, b: Point, blocked = this.blocked) {
    const { cell, cols } = this.grid;
    if (a.x === b.x || a.z === b.z) {
      const start = cell(a.x, a.z),
        end = cell(b.x, b.z);
      if (!blocked[start]) {
        const step = a.x === b.x ? cols : 1;
        for (let i = Math.min(start, end), last = Math.max(start, end); i <= last; i += step)
          if (blocked[i]) return false;
        return true;
      }
    }
    const dx = b.x - a.x,
      dz = b.z - a.z,
      n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 5);
    if (n > 48 && blocked === this.blocked) {
      // Up to 32 fine samples span at most 6.4 m. Rounding and
      // clamping are monotone along each axis, so the whole run lies
      // inside the four coarse cells containing the box corners.
      const stride = this.across,
        tiles = this.occupied;
      let start = cell(a.x, a.z);
      for (let i = 1; i <= n; i += 32) {
        const stop = Math.min(i + 31, n);
        const end = cell(a.x + (dx * stop) / n, a.z + (dz * stop) / n);
        const l = (start % cols) >> 4,
          r = (end % cols) >> 4;
        const t = ((start / cols) >> 4) * stride,
          btm = ((end / cols) >> 4) * stride;
        start = end;
        if (!tiles[t + l] && !tiles[t + r] && !tiles[btm + l] && !tiles[btm + r]) continue;
        for (let j = i; j <= stop; j++)
          if (blocked[cell(a.x + (dx * j) / n, a.z + (dz * j) / n)]) return false;
      }
      return true;
    }
    for (let i = 1; i <= n; i++) if (blocked[cell(a.x + (dx * i) / n, a.z + (dz * i) / n)]) return false;
    return true;
  }
  // A rout can send entire columns towards the same edge on a single tick.
  // Build one outward path field per side. Rebuilding works replaces Navigation
  // and therefore invalidates both fields, including newly blocked passages.
  private exits = new Map<boolean, Int32Array>();
  private exitsFor(north: boolean) {
    const { cell, cols, size } = this.grid;
    const bounds = this.bounds;
    const next = new Int32Array(size),
      todo = new Int32Array(size);
    let at = 0,
      end = 0;
    for (let x = bounds.left; x <= bounds.right; x += 0.5) {
      const id = cell(x, north ? bounds.front - 1 : bounds.rear + 3);
      if (!this.blocked[id]) {
        next[id] = id;
        todo[end++] = id;
      }
    }
    // Straight exits first, so ranks retain their files across open ground.
    const fan = north ? [cols, 1, -1, -cols] : [-cols, -1, 1, cols];
    while (at < end) {
      const id = todo[at++];
      for (const dir of fan) {
        const candidate = id + dir;
        if (next[candidate] || this.blocked[candidate]) continue;
        next[candidate] = id;
        todo[end++] = candidate;
      }
    }
    this.exits.set(north, next);
    return next;
  }
  flee(from: Point, north: boolean) {
    const { cell, centre, steps } = this.grid;
    const bounds = this.bounds;
    const edge = { x: from.x, z: north ? bounds.front - 1 : bounds.rear + 3 };
    if (this.clear(from, edge)) return [edge];
    const next = this.exits.get(north) ?? this.exitsFor(north);
    let id = cell(from.x, from.z);
    // A trooper may have been in contact with the face of an obstruction.
    if (!next[id]) {
      const entrance = this.space(from);
      const open = cell(entrance.x, entrance.z);
      const start = next[open] ? open : steps.map((d) => id + d).find((j) => next[j]);
      if (!start) return;
      id = start;
    }
    const turns: Point[] = [];
    let prev = from,
      prior = centre(id);
    // Follow a straight stretch in the exit field once. Its cells are
    // already known to be open. Only test shortcuts across its corners.
    while (id !== next[id]) {
      const direction = next[id] - id;
      do {
        id = next[id];
      } while (next[id] - id === direction);
      const point = centre(id);
      if (!this.clear(prev, point)) {
        if (dist2(prev, prior) > 0.000001) turns.push(prior);
        prev = prior;
      }
      prior = point;
    }
    turns.push(prior);
    return turns;
  }
  // Cache the tight path once. Offset its bends toward open ground, leaving
  // the original waypoints untouched for the next file. Moving one bend at a
  // time keeps both legs passable, even at a narrow gate or an S turn.
  private fileRoute(from: Point, goal: Point, paths: Point[][], file: number, last: number, spacing: number) {
    const turns = this.formationRoute(from, goal, paths);
    if (!turns?.length) return turns;
    if (!paths.some((p) => p.length === turns.length && p[0] === turns[0])) paths.push(turns);
    const result: Point[] = [];
    for (let i = 0; i < turns.length; i++) {
      const a = turns[i - 1] ?? from,
        p = turns[i],
        b = turns[i + 1] ?? goal;
      const u = Math.hypot(p.x - a.x, p.z - a.z) || 1,
        v = Math.hypot(b.x - p.x, b.z - p.z) || 1;
      const ax = (p.x - a.x) / u,
        az = (p.z - a.z) / u,
        bx = (b.x - p.x) / v,
        bz = (b.z - p.z) / v;
      let sign = ax * bz - az * bx > 0 ? -1 : 1;
      // A diagonal wall produces short collinear bends on the half-metre
      // grid. Use the open side of the wall when the turn is ambiguous.
      if (this.solid({ x: p.x - sign * (az + bz) * 0.5, z: p.z + sign * (ax + bx) * 0.5 })) sign *= -1;
      const scale = sign / Math.max(0.85, 1 + ax * bx + az * bz);
      let next = p;
      for (let j = sign > 0 ? file : last - file; j > 0; j--) {
        const d = j * spacing * scale;
        const q = { x: p.x - (az + bz) * d, z: p.z + (ax + bx) * d };
        if (!this.solid(q) && this.clear(p, q) && this.clear(result.at(-1) ?? from, q) && this.clear(q, b)) {
          next = q;
          break;
        }
      }
      result.push(next);
    }
    return result;
  }
  // Allocate files by lateral position along the march, independent of
  // roster order. On open ground everyone retains their direct path.
  marchFiles(map: number, men: readonly Point[], from: Point, to: Point, riding: boolean) {
    const bridge = this.bridgeFiles(map, men, from, to, riding);
    const dx = to.x - from.x,
      dz = to.z - from.z;
    const order = men.slice().sort((a, b) => (a.z - b.z) * dx - (a.x - b.x) * dz);
    const count = Math.min(riding ? 5 : 7, men.length);
    const files = new Map(order.map((p, i) => [p, Math.floor((i * count) / men.length)]));
    // The two sides can pass opposite ends of a long work. Otherwise a
    // route found by the leftmost soldier can pull the entire right wing
    // across the front of a fort before it even starts to turn.
    const paths: Point[][][] = [[], []];
    return (man: Point, goal: Point) => {
      const file = files.get(man) ?? 0;
      return (
        bridge?.(man, goal) ??
        this.fileRoute(man, goal, paths[Number(file >= count / 2)], file, count - 1, riding ? 1.25 : 0.86)
      );
    };
  }
  // Form files before the bank. Pick a deck for the company, not whichever
  // span happens to suit the first soldier in the roster. Each rider needs
  // more turning room than a foot soldier. All lanes still use the live grid.
  bridgeFiles(map: number, men: readonly Point[], from: Point, to: Point, riding: boolean) {
    if (
      !decks[map]?.length ||
      men.length < 2 ||
      (from.z - brook(from.x, map)) * (to.z - brook(to.x, map)) >= 0
    )
      return;
    const direction = Math.sign(to.z - from.z);
    let centre = 0,
      best = Infinity;
    for (const x of decks[map]) {
      const z = brook(x, map);
      if (this.solid({x,z})) continue;
      const cost = Math.hypot(x - from.x, z - from.z) + Math.hypot(x - to.x, z - to.z);
      if (cost < best) {
        best = cost;
        centre = x;
      }
    }
    if (!Number.isFinite(best)) return;
    const width = bridgeWidth(centre) - 1.9;
    const count = 1 + Math.floor(width / (riding ? 1.22 : 0.83));
    const lanes: Point[][] = [];
    const span = bankWidth[map] + 1.45;
    const near = brook(centre, map) - direction * span,
      far = near + direction * 2 * span;
    for (let i = 0; i < count; i++) {
      const x = centre + width * (i / (count - 1) - 0.5);
      const entry = { x, z: near },
        exit = { x, z: far };
      if (this.clear(entry, exit) && !this.solid(entry) && !this.solid(exit)) lanes.push([entry, exit]);
    }
    if (!lanes.length) return;
    const sorted = men.slice().sort((a, b) => a.x - b.x || direction * (b.z - a.z));
    const places = new Map(sorted.map((p, i) => [p, Math.floor((i * lanes.length) / men.length)]));
    const approaches: Point[][][] = [[], []],
      departures: Point[][][] = [[], []];
    return (man: Point, goal: Point) => {
      if ((man.z - near) * direction > 0 || (goal.z - far) * direction < 0) return;
      const lane = places.get(man)!;
      const [entry, exit] = lanes[lane];
      const last = lanes.length - 1,
        file = direction < 0 ? lane : last - lane;
      const spacing = riding ? 1.22 : 0.83;
      // Keep the assigned lane when a fort masks the bank. Walking the far
      // leg backwards lets us share its turns between the destination slots.
      const side = Number(lane >= lanes.length / 2);
      const nearPath = this.fileRoute(man, entry, approaches[side], file, last, spacing);
      if (!nearPath) return;
      const farPath = this.fileRoute(goal, exit, departures[side], last - file, last, spacing);
      if (!farPath) return;
      return [...nearPath, entry, exit, ...farPath.reverse()];
    };
  }
  // Reuse the open stretch through a common bridge or gate for successive
  // members of a formation, but check the unique first and last legs.
  formationRoute(from: Point, goal: Point, paths: Point[][]) {
    if (this.clear(from, goal)) return [];
    for (const path of paths) {
      if (!path.length || !this.clear(path[path.length - 1], goal)) continue;
      for (let k = path.length - 1; k >= 0; k--) if (this.clear(from, path[k])) return path.slice(k);
    }
    return this.via(from, goal);
  }
  private push(id: number, key: number) {
    let j = this.heap.length;
    while (j > 0) {
      const up = (j - 1) >> 1;
      if (this.rank[up] <= key) break;
      this.heap[j] = this.heap[up];
      this.rank[j] = this.rank[up];
      j = up;
    }
    this.heap[j] = id;
    this.rank[j] = key;
  }
  private pop() {
    const head = this.heap[0],
      id = this.heap.pop()!,
      key = this.rank.pop()!;
    if (this.heap.length) {
      let i = 0;
      while (2 * i + 1 < this.heap.length) {
        let child = 2 * i + 1;
        if (this.rank[child + 1] < this.rank[child]) child++;
        if (this.rank[child] >= key) break;
        this.heap[i] = this.heap[child];
        this.rank[i] = this.rank[child];
        i = child;
      }
      this.heap[i] = id;
      this.rank[i] = key;
    }
    return head;
  }
  // A* is needed only for obstructed orders. Remove intermediate cells
  // wherever the next leg can be walked directly.
  via(from: Point, goal: Point, blocked = this.blocked): Point[] | undefined {
    const { cell, centre, cols, steps } = this.grid;
    if (this.clear(from, goal, blocked)) return [];
    const start = cell(from.x, from.z),
      end = cell(goal.x, goal.z);
    const gx = end % cols,
      gz = Math.floor(end / cols);
    this.heap.length = this.rank.length = 0;
    this.seen.fill(0);
    this.cost.fill(Infinity);
    this.cost[start] = 0;
    this.push(start, 0);
    while (this.heap.length) {
      const id = this.pop();
      if (this.seen[id]) continue;
      this.seen[id] = 1;
      if (id === end) {
        const path = [goal];
        for (let k = id; k !== start; k = this.prev[k]) path.push(centre(k));
        const result: Point[] = [];
        let at = from;
        for (let k = path.length - 1; k >= 0; ) {
          let j = k;
          while (j > 0 && this.clear(at, path[j - 1], blocked)) j--;
          if (j === 0) break;
          at = path[j];
          result.push(at);
          k = j - 1;
        }
        return result;
      }
      for (let i = 0; i < steps.length; i++) {
        const d = steps[i],
          next = id + d;
        if (blocked[next] || this.seen[next]) continue;
        if (i >= 4) {
          const v = Math.sign(d) * cols;
          if (blocked[id + v] || blocked[id + d - v]) continue;
        }
        const score = this.cost[id] + (i < 4 ? 1 : Math.SQRT2);
        if (score >= this.cost[next] - 0.0001) continue;
        this.cost[next] = score;
        this.prev[next] = id;
        const x = Math.abs((next % cols) - gx),
          z = Math.abs(Math.floor(next / cols) - gz);
        this.push(next, score + Math.max(x, z) + 0.4142 * Math.min(x, z));
      }
    }
  }
}
