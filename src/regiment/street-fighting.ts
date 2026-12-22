import type { Battle, Man, Squad } from './battle';
import { obstruction, type Feature, landmarks } from './geography';
import type { Place } from './gallery';
import { battery, mounted } from './units';
import type { Formation, Point } from './world';
import { dist2, clamp, ground } from './world';
import { Reservations } from './navigation';
import { offLimits } from './deployment';
import type { Sculpt } from './mesh';

export function wall(f: Feature) {
  return (
    f.finish === 'palisade' ||
    f.finish === 'rampart' ||
    (f.kind === 'wall' && !f.finish && f.height > 1.42 && f.height < 8)
  );
}
export function strongpoint(b: Battle, p: Point) {
  const f = obstruction(p.x, p.z, b.map, 0.14, b.ruins);
  if (!f || offLimits(b.map, true, f)) return;
  if (wall(f)) return f;
  if (
    (f.kind === 'house' || f.kind === 'mill') &&
    f.height >= 2.35 &&
    !['grave', 'obelisk', 'balloon', 'farm'].includes(f.design ?? '')
  )
    return f;
}
export const foot = (b: Battle, s: Squad) => {
  const arm = b.c.companies[s.id].arm;
  return !mounted(arm) && !battery(arm);
};

export function defenders(b: Battle, f: Feature) {
  if (!b.orders?.actionPlan?.houses?.includes(f)) return 0;
  let count = 0;
  for (const m of b.mobs)
    if (m.health > 0 && m.troop?.loophole?.house === f && !m.troop.unit.retreat) count++;
  return count;
}

export function windows(f: Feature) {
  const line: Place[] = [];
  const high = f.height >= 7.5 ? 2.8 : Math.min(0.84, Math.max(0.32, f.height * 0.58 - 2.54));
  // The building remains solid. Files march around real corners and
  // occupy the accessible faces. A soldier can only fire out of his window.
  for (let depth = 0; line.length < 165; depth++) {
    const u = f.w + 0.91 + 1.29 * depth,
      v = f.d + 0.91 + 1.29 * depth;
    const x = Math.max(2, Math.floor(u / 0.69)),
      z = Math.max(2, Math.floor(v / 0.69));
    for (let i = 0; i < Math.max(x, z); i++) {
      for (const h of [-1, 1]) {
        if (i < x)
          line.push({
            x: f.x + ((i + 0.5) / x - 0.5) * 2 * (u - 0.35),
            z: f.z + v * h,
            deck: !depth ? high : 0,
            look: h < 0 ? 0 : Math.PI,
          });
        if (i < z)
          line.push({
            z: f.z + ((i + 0.5) / z - 0.5) * 2 * (v - 0.35),
            x: f.x + u * h,
            deck: !depth ? high : 0,
            look: h * Math.PI * 0.5,
          });
      }
    }
  }
  return line;
}
function screen(b: Battle, s: Squad, f: Feature) {
  const used = new Reservations();
  for (const other of b.squads) if (other !== s) for (const m of other.men) used.push(m.goal);
  const files = new Map<Man, { goal: Place; route: Point[] }>();
  const places = windows(f);
  let n = 0;
  for (const m of s.men.filter((m) => m.hp > 0).sort((a, c) => +c.ranged - +a.ranged)) {
    if (!m.ranged || m.gun) continue;
    while (n < places.length) {
      const goal = places[n++];
      if (!goal.deck) break;
      if (!used.free(goal) || b.roads.solid(goal)) continue;
      const route = b.roads.via(m, goal);
      if (!route) continue;
      files.set(m, { goal, route });
      used.push(goal);
      break;
    }
    if (n >= places.length || !places[n - 1]?.deck) break;
  }
  if (!files.size) return 'No accessible windows';
  for (const m of s.men) {
    if (files.has(m)) continue;
    const goal = b.roads.space(places[Math.min(n++, places.length - 1)], used);
    const route = b.roads.via(m, goal);
    if (!route) return 'The yard is cut off';
    files.set(m, { goal, route });
    used.push(goal);
  }
  if (!b.move(s.id, { x: f.x, z: f.z, files: 16, angle: 0 })) return 'No path to the house';
  s.wheel = undefined;
  for (const [m, { goal, route }] of files) {
    m.goal = goal;
    m.path = route;
  }
  s.house = f;
  s.formation = 'line';
  b.engineering.version++;
  return '';
}

type Ladder = { foot: Point; head: Point; back: Point; exit: Point; ready: number };
type Ascent = { lane: Ladder; progress: number; from: Point; destination: Point; path: Point[] };
export class Escalade {
  private next = 0;
  private first?: number;
  private readonly climbing = new Map<Man, Ascent>();
  private readonly across = new Set<Man>();
  readonly lanes: Ladder[] = [];
  readonly finish: Formation;
  raised = false;
  constructor(
    private readonly b: Battle,
    private readonly s: Squad,
    readonly f: Feature,
  ) {
    const vertical = f.d > f.w;
    const side = Math.sign(vertical ? s.at.x - f.x : s.at.z - f.z) || 1;
    const w = vertical ? f.d : f.w,
      d = vertical ? f.w : f.d;
    const slot = (file: number, r: number): Point =>
      vertical ? { x: f.x + side * r, z: f.z + file } : { x: f.x + file, z: f.z + side * r };
    const count = clamp(Math.floor(w * 1.2), 2, 5);
    for (let j = 0; j < count; j++) {
      const file = ((j + 0.5) / count - 0.5) * w * 1.64;
      const foot = slot(file, d + 2.48),
        exit = slot(file, -d - 1.8);
      if (!b.roads.solid(foot) && !b.roads.solid(exit))
        this.lanes.push({ foot, exit, ready: 0, head: slot(file, d), back: slot(file, -d) });
    }
    this.finish = {
      ...slot(0, -d - 8),
      files: 15,
      angle: vertical ? (-side * Math.PI) / 2 : side > 0 ? 0 : Math.PI,
    };
  }
  stage() {
    if (!this.lanes.length || offLimits(this.b.map, true, this.finish)) return false;
    const p = this.lanes[Math.floor(this.lanes.length / 2)].foot;
    const at = { x: p.x - Math.sin(this.finish.angle) * 5, z: p.z + Math.cos(this.finish.angle) * 5 };
    return this.b.move(this.s.id, { ...at, files: 13, angle: this.finish.angle });
  }
  get number() {
    return this.across.size;
  }
  run() {
    const { b, s } = this;
    if (b.ruins.has(this.f) || s.routing || !s.men.length) return this.release();
    for (const p of this.climbing.keys()) if (p.hp <= 0 || p.fled) this.climbing.delete(p);
    if (!this.climbing.size && s.men.every((p) => this.across.has(p))) return this.release();
    if (this.next > b.time) return;
    this.next = b.time + 0.25;
    if (this.first === undefined) {
      if (!s.men.some((m) => this.lanes.some((l) => dist2(m, l.foot) < 7 ** 2))) return;
      this.first = b.time;
    }
    if (!this.raised) {
      if (b.time - this.first < 4) return;
      this.raised = true;
      b.engineering.version++;
      b.message('Ladders up · Cover the men on the wall', true);
    }
    for (const l of this.lanes) {
      if (l.ready > b.time) continue;
      let first: Man | undefined,
        range = Infinity;
      for (const m of s.men) {
        if (this.climbing.has(m) || this.across.has(m) || m.gunPost || m.torchPost) continue;
        const d = dist2(m, l.foot);
        if (d < range && b.roads.clear(m, l.foot)) {
          first = m;
          range = d;
        }
      }
      if (!first) continue;
      const i = this.across.size + this.climbing.size;
      const file = (i % 15) - 7,
        row = Math.floor(i / 15);
      const { x, z, angle } = this.finish;
      const destination = b.roads.space({
        x: x + file * Math.cos(angle) + row * Math.sin(angle),
        z: z + file * Math.sin(angle) - row * Math.cos(angle),
      });
      const path = b.roads.via(l.exit, destination);
      if (!path) continue;
      this.climbing.set(first, {
        lane: l,
        progress: -Math.sqrt(range) / 4,
        from: { x: first.x, z: first.z },
        destination,
        path,
      });
      l.ready = b.time + 0.85;
    }
    // A severed approach, casualty party or missing file cannot lock
    // a formation in this order indefinitely.
    if (b.time - this.first > Math.max(72, 15 + 148 / this.lanes.length)) this.release();
  }
  advance(m: Man, dt: number) {
    const a = this.climbing.get(m);
    if (!a) return false;
    const { lane: l } = a;
    const t = (a.progress += dt);
    const h = this.f.height;
    const climb = Math.max(1.3, h / 2.5),
      traverse = Math.sqrt(dist2(l.head, l.back)) / 2.6;
    const end = climb + traverse + climb * 0.74;
    if (t >= end) {
      m.x = l.exit.x;
      m.z = l.exit.z;
      m.lift = 0;
      m.goal = a.destination;
      m.path = a.path;
      this.climbing.delete(m);
      this.across.add(m);
      return false;
    }
    const between = (from: Point, to: Point, r: number, y: number) => {
      m.x = from.x + (to.x - from.x) * r;
      m.z = from.z + (to.z - from.z) * r;
      m.face = Math.atan2(to.x - from.x, from.z - to.z);
      m.lift = y;
    };
    if (t < 0) between(a.from, l.foot, 1 + (t * 4) / Math.max(0.001, Math.sqrt(dist2(a.from, l.foot))), 0);
    else if (t < climb) between(l.foot, l.head, t / climb, (h * t) / climb);
    else if (t < climb + traverse) between(l.head, l.back, (t - climb) / traverse, h);
    else between(l.back, l.exit, (t - climb - traverse) / (climb * 0.74), (h * (end - t)) / (climb * 0.74));
    m.moving = true;
    m.walk += dt * 6.3;
    return true;
  }
  release(reform = true) {
    for (const [m, a] of this.climbing) {
      const bank = dist2(m, a.lane.exit) < dist2(m, a.lane.foot) ? a.lane.exit : a.lane.foot;
      if (this.b.roads.solid(m)) {
        m.x = bank.x;
        m.z = bank.z;
      }
      m.lift = 0;
    }
    this.climbing.clear();
    this.s.escalade = undefined;
    this.b.engineering.version++;
    if (reform && !this.s.routing && this.s.men.length) this.b.move(this.s.id, this.finish);
  }
}
export function occupyStreet(b: Battle, s: Squad, f: Feature) {
  if (
    b.state !== 'fight' ||
    !s?.men.length ||
    s.routing ||
    !foot(b, s) ||
    !landmarks(b.map).includes(f) ||
    strongpoint(b, f) !== f
  )
    return 'Select infantry on the field';
  if (b.pyres.buildings.burning.has(f)) return 'The roof is burning';
  if (defenders(b, f)) return 'Enemy at the windows · Clear the house first';
  const other = b.squads.find((q) => q !== s && (q.house === f || q.escalade?.f === f));
  if (other) return 'Another company is here';
  if (wall(f)) {
    const climb = new Escalade(b, s, f);
    if (!climb.stage()) return 'No room for ladders';
    s.escalade = climb;
    return '';
  }
  return screen(b, s, f);
}

export function streetArt(a: Sculpt, b: Battle) {
  for (const s of b.squads) {
    const e = s.escalade;
    if (e?.raised)
      for (const { foot, head } of e.lanes) {
        const y = ground(foot.x, foot.z, b.map);
        const vertical = Math.abs(head.z - foot.z) > 0.01;
        const side = vertical ? 0.43 : 0,
          depth = vertical ? 0 : 0.43;
        for (const sign of [-1, 1])
          a.beam(
            foot.x + side * sign,
            y,
            foot.z + depth * sign,
            head.x + side * sign,
            y + e.f.height + 0.42,
            head.z + depth * sign,
            0.126,
            0xb38349,
          );
        for (let j = 0.34; j < e.f.height + 0.41; j += 0.38) {
          const frac = j / (e.f.height + 0.42);
          const x = foot.x + (head.x - foot.x) * frac,
            z = foot.z + (head.z - foot.z) * frac;
          a.beam(x - side, y + j, z - depth, x + side, y + j, z + depth, 0.094, 0x794c30);
        }
      }
    if (s.house) for (const m of s.men) embrasure(m.goal);
  }
  // The garrison built the firing platforms before the assault. They stay
  // in place when it falls back, until the house itself comes down.
  for (const [f, slots] of b.engineering.shutters) {
    if (b.ruins.has(f) || b.squads.some((s) => s.house === f)) continue;
    for (const slot of slots) embrasure(slot);
  }
  function embrasure({ x, z, deck, look }: Place) {
    if (!deck) return;
    const y = ground(x, z, b.map) + deck;
    a.local(x, y, z, -(look ?? 0), () => {
      const wood = 0x64452f,
        cream = 0xceb085;
      a.box(0, -0.12, 0.24, 1.5, 0.25, 1.64, wood);
      if (deck > 1) {
        a.beam(0, -0.12, -0.26, 0, -1.14, 0.95, 0.18, 0x4d3223);
        a.box(0, 0.24, -0.53, 1.52, 0.52, 0.17, 0x855530);
        a.box(-0.64, 0.33, -0.53, 0.13, 0.98, 0.22, wood);
        a.box(0, 0.53, -0.53, 1.59, 0.12, 0.21, 0x452b1d);
        a.box(0.12, 0.68, -0.52, 1.36, 0.22, 0.48, 0xb3996d, 0, 0, 0.04);
        return;
      }
      a.box(0, (0.79 - deck) * 0.5, -0.53, 1.56, 0.82 + deck, 0.15, wood);
      a.box(0, 0.84, -0.56, 1.52, 0.16, 0.33, cream);
      for (const side of [-1, 1]) {
        a.box(side * 0.63, 1.49, -0.49, 0.19, 1.66, 0.23, wood);
        a.box(side * 0.63, 1.49, 0.24, 0.12, 1.7, 1.3, 0x523525);
      }
      a.box(0, 2.23, 0.19, 1.58, 0.18, 1.77, 0x432f26, 0.0, 0.095);
      a.box(0, 2.09, -0.59, 1.58, 0.21, 0.17, wood);
    });
  }
}
