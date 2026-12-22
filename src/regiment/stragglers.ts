import type { Battle, Squad } from './battle';
import { Footpath } from './procession';
import { dist2, type Point } from './world';

// One guide and two stragglers travel in single file. Use the same
// navigation cuts and route history as the main columns. The nearest
// soldiers guide them through the formation rather than snapping each
// civilian to a different soldier whenever the formation changes.
export class Stragglers {
  readonly shelter: Point;
  readonly people: Footpath[];
  private rally = [0, 0, 0];
  private next = 0;
  private escort = -1;
  get lead() {
    return this.people[0];
  }
  constructor(site: Point) {
    this.shelter = { x: site.x, z: site.z };
    this.people = [0, -1, 1].map(
      (dx, i) => new Footpath({ x: site.x + dx, z: site.z - 1.37 }, [], i ? 7.88 : 6.32),
    );
  }
  stop() {
    for (const p of this.people) p.moving = false;
    this.escort = -1;
    this.next = 0;
  }
  follow(b: Battle, s: Squad, goal: Point, dt: number) {
    const path = this.lead;
    if (b.time >= this.next || s.id !== this.escort) {
      this.escort = s.id;
      this.next = b.time + 0.48;
      let best = Infinity,
        guide: Point | undefined;
      let home = 0;
      for (const m of s.men) {
        if (m.hp <= 0 || m.fled) continue;
        if (dist2(m, goal) < 6 ** 2) home++;
        const value = dist2(m, path) + dist2(m, s.at) * 0.49;
        if (value < best) {
          best = value;
          guide = m;
        }
      }
      if (!guide) {
        this.stop();
        return;
      }
      const target = home >= 3 ? goal : guide;
      const last = path.stops[0];
      if (!last || dist2(last, target) > 0.93 ** 2 || path.blocked) {
        const to = b.roads.space({ x: target.x, z: target.z });
        path.redirect([to]);
      }
    }
    path.advance(b.roads, dt);
    for (let i = 1; i < this.people.length; i++) {
      const p = this.people[i];
      if (path.distance < 0.1) continue;
      // Around a corner the straight segment can cut a building. Instead
      // of leaving the last civilian there, catch up via a checked path.
      const next = { x: 0, z: 0, angle: 0 };
      path.behind(Math.min(path.distance, i * 1.09), next);
      if (b.roads.clear(p, next)) {
        const d = Math.sqrt(dist2(p, next));
        const step = Math.min(d, dt * p.speed);
        if (step > 0) {
          p.x += ((next.x - p.x) * step) / d;
          p.z += ((next.z - p.z) * step) / d;
          p.angle = next.angle;
          p.distance += step;
        }
        p.moving = step > 0;
        this.rally[i] = 0;
      } else {
        if (b.time >= this.rally[i] || !this.rally[i]) {
          p.redirect([b.roads.space(next)]);
          this.rally[i] = b.time + 0.44;
        }
        p.advance(b.roads, dt);
      }
    }
  }
  together(target: Point) {
    return this.people.every((p) => dist2(p, target) < 6.7 ** 2);
  }
}
