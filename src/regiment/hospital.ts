import { coverage, precedence, wardOrder, type CareReport } from './care';
import { studied } from './studies';
import { clinicGate } from './camp';
import type { Battle, Man, Corpse } from './battle';
import type { Navigation } from './navigation';
import type { Campaign } from './regiment';
import { atCamp, carePlan, standing } from './baggage';
import { bodyCentre } from './surface';
import { turnToward } from './drill-motion';
import { dist2, type Point } from './world';

type Casualty = { man: Man; body: Corpse; retry?: number };
export type Litter = Point & {
  casualty: Casualty;
  loaded: boolean;
  lower: number;
  walking: boolean;
  lifting: boolean;
  face: number;
  step: number;
  home: Point;
  path: Point[];
  pause: number;
  nav?: Navigation;
  revision?: number;
};
type Patient = Casualty & { until: number };

// A stretcher is two porters, one patient and one path. The wounded stay
// on the roll of their own regiment during evacuation and surgery.
export class Hospital {
  readonly plan: ReturnType<typeof carePlan>;
  readonly waiting: Casualty[] = [];
  readonly teams: Litter[] = [];
  readonly beds: Patient[] = [];
  returned = 0;
  received = 0;
  private next = 0;
  post?: Point & { company: number };
  private trips = 0;
  private covered = 0;
  private readonly rescued = new Map<number, Man>();
  constructor(c: Campaign) {
    this.plan = carePlan(c);
  }
  eligible(b: Battle, i: number) {
    const squad = b.squads[i];
    return !!(squad?.men.length && !squad.routing && b.onField(i));
  }
  // Only the company number travels in a deployment save. Resolve its actual
  // position at the start so formation changes never leave the post behind.
  assign(b: Battle, i: number | undefined) {
    const care = b.c.baggage?.care;
    if (
      !care ||
      !standing(b.c, 'ward') ||
      !studied(b.c, 'nursing') ||
      (i !== undefined && !this.eligible(b, i))
    )
      return false;
    if (b.state === 'deploy' && atCamp(b.c)) {
      if (i === undefined) delete care.company;
      else care.company = i;
    } else if (b.state === 'fight') {
      this.post = i === undefined ? undefined : this.location(b, i);
    } else return false;
    return true;
  }
  marker(b: Battle) {
    if (!standing(b.c, 'ward')) return;
    const assigned = b.c.baggage?.care?.company;
    if (b.state === 'deploy' && assigned !== undefined && this.eligible(b, assigned))
      return { ...b.squads[assigned].at, company: assigned };
    return this.post;
  }
  private location(b: Battle, company: number) {
    const { x, z } = b.squads[company].at;
    return { ...b.roads.space({ x, z }), company };
  }
  deploy(b: Battle) {
    const care = b.c.baggage?.care;
    if (care?.company === undefined) return;
    if (studied(b.c, 'nursing') && standing(b.c, 'ward') && this.eligible(b, care.company))
      this.post = this.location(b, care.company);
    delete care.company;
  }
  report(c: Campaign, won: boolean): CareReport | undefined {
    if (!this.received) return;
    const carried = this.teams.filter((t) => t.loaded).length;
    const rescued = this.rescued.size;
    const names = Array.from(this.rescued.values())
      .map((p) => p.man)
      .sort((a, b) => precedence(a, b, 'staff') || b.xp - a.xp)
      .slice(0, 3)
      .map((m) => m.id);
    return {
      awaiting: this.waiting.length + this.teams.length - carried,
      carried,
      admitted: this.beds.length,
      covered: this.covered,
      rescued,
      names,
      renown: won && !c.route?.replay && rescued >= 3 ? (c.tech.lodging ?? 0) : 0,
    };
  }
  admit(man: Man, body: Corpse) {
    this.waiting.push({ man, body });
    this.received++;
  }
  private dispatch(b: Battle, nav: Navigation) {
    if (!this.waiting.length || this.teams.length >= this.plan.bearers || b.time < this.next) return;
    // Stagger the route searches even if most of a company falls at once.
    this.next = b.time + 0.12;
    // Two expedited trips, then the oldest reachable casualty anywhere.
    // Do this once per dispatch. Never preempt a team already en route.
    const expedite = this.trips % 3 !== 2;
    const order = wardOrder(b.c);
    let index = -1,
      covered = false;
    for (let j = 0; j < this.waiting.length; j++) {
      const q = this.waiting[j];
      if ((q.retry ?? 0) > b.time) continue;
      const near = !!this.post && dist2(this.post, q.body) <= coverage * coverage;
      if (
        index < 0 ||
        (near && !covered) ||
        (near === covered && precedence(q.man.man, this.waiting[index].man.man, order) < 0)
      ) {
        index = j;
        covered = near;
      }
      if (!expedite || (order === 'regular' && (!this.post || covered))) break;
    }
    if (index < 0) return;
    const casualty = this.waiting[index];
    const id = casualty.man.man.id;
    const { entrance, door: home } = clinicGate(b.ward, id);
    const pickup = nav.space(bodyCentre(casualty.body, 1));
    const direct = pickup.z >= entrance.z && nav.clear(home, pickup);
    const path = direct ? [] : nav.via(entrance, pickup);
    if (!path) {
      casualty.retry = b.time + 2;
      return;
    }
    this.waiting.splice(index, 1);
    this.trips++;
    if (covered) this.covered++;
    this.teams.push({
      casualty,
      x: home.x,
      z: home.z,
      face: 0,
      step: id * 0.12,
      home,
      path: direct ? [pickup] : [entrance, ...path, pickup],
      pause: 0,
      nav,
      revision: nav.revision,
      loaded: false,
      lower: 0,
      walking: false,
      lifting: false,
    });
  }
  update(b: Battle, nav: Navigation, dt: number, release: (p: Man) => boolean) {
    if (!standing(b.c, 'ward')) return;
    for (let i = this.beds.length - 1; i >= 0; i--) {
      const patient = this.beds[i];
      if (patient.until > b.time) continue;
      if (!release(patient.man)) {
        patient.until = b.time + 1;
        continue;
      }
      this.beds.splice(i, 1);
      this.returned++;
      this.rescued.set(patient.man.man.id, patient.man);
    }
    this.dispatch(b, nav);
    for (let i = this.teams.length - 1; i >= 0; i--) {
      const t = this.teams[i];
      t.walking = false;
      if (t.pause > b.time) continue;
      if (t.lifting) {
        t.lower = Math.max(0, t.lower - dt / 0.42);
        if (t.lower > 0) continue;
        t.lifting = false;
      }
      const { man, body } = t.casualty;
      if (nav !== t.nav || t.revision !== nav.revision) {
        if (nav.solid(t) || b.ice?.open(t.x, t.z, 0.68)) {
          const shore = nav.space({ x: t.x, z: t.z });
          t.x = shore.x;
          t.z = shore.z;
        }
        const goal = nav.space(t.loaded ? clinicGate(b.ward, man.man.id).entrance : bodyCentre(body, 1));
        const direct = t.loaded && t.z >= goal.z && nav.clear(t, t.home);
        const path = direct ? [] : nav.via(t, goal);
        if (!path) {
          t.pause = b.time + 1.5;
          continue;
        }
        t.path = direct ? [t.home] : t.loaded ? [...path, goal, t.home] : [...path, goal];
        t.nav = nav;
        t.revision = nav.revision;
      }
      while (t.path.length && dist2(t, t.path[0]) < 0.018) t.path.shift();
      if (!t.path.length) {
        t.lower = Math.min(1, t.lower + dt / 0.32);
        if (t.lower < 1) continue;
        if (!t.loaded) {
          b.surface.pending.delete(body);
          const index = b.corpses.indexOf(body);
          if (index >= 0) b.corpses.splice(index, 1);
          t.loaded = true;
          t.nav = undefined;
          t.lifting = true;
        } else if (this.beds.length < this.plan.beds) {
          this.teams.splice(i, 1);
          const cursed = man.man.curse;
          if (cursed) b.blight?.tend(man);
          this.beds.push({
            man,
            body,
            until: b.time + this.plan.seconds + (cursed ? 12 - 3 * (b.blight?.isolation ?? 0) : 0),
          });
        }
        continue;
      }
      const d = t.path[0],
        dx = d.x - t.x,
        dz = d.z - t.z;
      const heading = Math.atan2(dx, -dz);
      t.face = turnToward(t.face, heading, dt * (t.loaded ? 5 : 6.2));
      t.walking = true;
      const alignment = Math.max(0, Math.cos(heading - t.face));
      const speed = this.plan.pace * (t.loaded ? 0.8 : 1.08) * alignment * b.surface.stride(t, dx, dz);
      const step = Math.min(1, (speed * dt) / Math.sqrt(dx * dx + dz * dz));
      t.lower = Math.max(0, t.lower - dt * 3);
      t.x += dx * step;
      t.z += dz * step;
      t.step += Math.max(dt * 0.9, Math.hypot(dx, dz) * step) * 3.72;
    }
  }
}
