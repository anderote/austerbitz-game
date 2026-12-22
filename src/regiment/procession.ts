import { carriageRoute } from './carriageways';
import type { Navigation } from './navigation';
import type { Load } from './orders-book';
import { dist2, type Point } from './world';

// One route for the lead and a short trail for the files following it.
// The same checked route is used by hospital parties and the wagon park.
export class Footpath implements Point {
  x: number;
  z: number;
  angle = Math.PI;
  distance = 0;
  moving = false;
  blocked = false;
  done = false;
  readonly trail: Point[] = [];
  private path: Point[] = [];
  private index = 0;
  private nav?: Navigation;
  private cut = -1;
  private retry = 0;
  private subgoal = 0;
  constructor(
    from: Point,
    public stops: Point[],
    public speed: number,
    private readonly wheels = false,
  ) {
    this.x = from.x;
    this.z = from.z;
    this.trail.push({ x: this.x, z: this.z });
    this.turn(stops[0]);
  }
  // Turn an existing party around at its current location. Keep the same
  // people, trail, wheel rotation, casualties and orders of precedence.
  redirect(stops: Point[]) {
    this.done = false;
    this.stops = stops;
    this.subgoal = 0;
    this.moving = this.blocked = false;
    this.path = [];
    this.nav = undefined;
    this.turn(stops[0]);
  }
  ahead(nav: Navigation, seconds: number) {
    if (this.done || !this.stops[this.subgoal]) return { x: this.x, z: this.z };
    const shadow = new Footpath(this, this.stops.slice(this.subgoal), this.speed, this.wheels);
    shadow.nav = this.nav;
    shadow.cut = this.cut;
    shadow.path = this.path.slice(this.index);
    shadow.blocked = this.blocked;
    shadow.advance(nav, seconds);
    return { x: shadow.x, z: shadow.z };
  }
  private turn(p?: Point) {
    if (p && dist2(p, this) > 0.0001) this.angle = Math.atan2(p.x - this.x, this.z - p.z);
  }
  private route(nav: Navigation) {
    this.nav = nav;
    this.cut = nav.revision;
    this.index = 0;
    const start = nav.space({ x: this.x, z: this.z });
    if (dist2(this, start) > 0.001) {
      this.x = start.x;
      this.z = start.z;
    }
    const target = nav.space(this.stops[this.subgoal]);
    const steps = this.wheels ? carriageRoute(nav, this, target) : nav.via(this, target);
    if (!steps) {
      this.blocked = true;
      this.retry = 2;
      return;
    }
    this.path = [...steps, target];
    this.blocked = false;
  }
  advance(nav: Navigation, dt: number) {
    this.moving = false;
    if (this.done || dt <= 0) return;
    let left = dt * this.speed;
    while (left > 0 && !this.done) {
      if (this.nav !== nav || this.cut !== nav.revision || (this.blocked && (this.retry -= dt) <= 0))
        this.route(nav);
      if (this.blocked) return;
      const next = this.path[this.index];
      const d = Math.sqrt(dist2(this, next));
      const step = Math.min(left, d);
      if (d > 0.0001) {
        this.turn(next);
        this.x += ((next.x - this.x) * step) / d;
        this.z += ((next.z - this.z) * step) / d;
        this.distance += step;
        left -= step;
        this.moving = true;
        if (dist2(this, this.trail[0]) >= 0.42) {
          this.trail.unshift({ x: this.x, z: this.z });
          if (this.trail.length > 34) this.trail.pop();
        }
      }
      if (step >= d || d <= 0.0001) {
        this.x = next.x;
        this.z = next.z;
        if (++this.index >= this.path.length) {
          this.done = ++this.subgoal >= this.stops.length;
          this.nav = undefined;
        }
      }
    }
  }
  get remainingPath() {
    return this.blocked || this.done ? [] : this.path.slice(this.index);
  }
  // Walk the recent polyline backwards once per file, never a new path per soldier.
  behind(back: number, at: { x: number; z: number; angle: number }) {
    let x = this.x,
      z = this.z,
      angle = this.angle;
    for (const q of this.trail) {
      const d = Math.hypot(x - q.x, z - q.z);
      if (d < 0.001) continue;
      angle = Math.atan2(x - q.x, q.z - z);
      if (back <= d) break;
      x = q.x;
      z = q.z;
      back -= d;
    }
    at.x = x - Math.sin(angle) * back;
    at.z = z + Math.cos(angle) * back;
    at.angle = angle;
    return at;
  }
}
export class Party extends Footpath {
  waiting = true;
  visible = false;
  approaching = false;
  departure = 0;
  delivered = false;
  aboard?: import('./gunboats').Gunboat;
  get safe() {
    return this.aboard ? this.aboard.passed : this.delivered || this.done;
  }
  get present() {
    return (
      !this.done &&
      this.strength > 0 &&
      (this.visible || (!this.approaching && (!this.waiting || this.delay === 0)))
    );
  }
  released = false;
  distress = false;
  guard = -1;
  strength = 100;
  loss = 0;
  readonly number: number;
  constructor(
    readonly cargo: Load,
    readonly start: Point,
    stops: Point[],
    readonly delay: number,
    readonly lane = 0,
    headcount = 0,
  ) {
    super(
      start,
      stops,
      cargo === 'train' ? 3.65 : cargo === 'wounded' ? 3.2 : cargo === 'guides' ? 5 : 4.15,
      true,
    );
    this.number =
      headcount ||
      (cargo === 'foot'
        ? 72
        : cargo === 'civilians'
          ? 20
          : cargo === 'wounded'
            ? 4
            : cargo === 'train'
              ? 1
              : cargo === 'sappers'
                ? 10
                : 6);
  }
  get survivors() {
    return this.strength <= 0 ? 0 : Math.max(1, Math.round((this.number * this.strength) / 100));
  }
  get settled() {
    return this.safe || this.strength <= 0;
  }
  hit(damage: number) {
    this.strength = Math.max(0, this.strength - damage);
    this.loss = this.number - this.survivors;
  }
}
