import { coverage, precedence, wardOrder, type CareReport } from './care';
import { studied } from './studies';
import { clinicGate, medicalTent } from './camp';
import type { Battle, Man, Corpse } from './battle';
import type { Navigation } from './navigation';
import type { Campaign, Building, Soldier } from './regiment';
import { pointAt } from './engineering';
import { atCamp, carePlan, standing, tentCount, activeRank } from './baggage';
import { bodyCentre } from './surface';
import { turnToward } from './drill-motion';
import { dist2, type Point } from './world';

type Clinic = Point & { work?: Building; capacity: number; seconds: number; used: number; inbound: number };
type Gate = ReturnType<typeof clinicGate>;
type Casualty = { man: Man; body: Corpse; retry?: number };
export type Litter = Carry & { clinic?: Clinic; casualty: Casualty; covered?: boolean; escape?: Point };
export type Carry = Point & {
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
type Patient = Casualty & { until: number; clinic: Clinic };

// A successful round trip makes the same pair available immediately. Lost
// pairs take time to replace. A succession of losses cannot be refilled
// all at once, nor does a long battle permanently exhaust the service.
export class ReliefCrews {
  private due: number[] = [];
  lost(now: number) {
    this.due.push(Math.max(now + 18, (this.due.at(-1) ?? 0) + 10));
  }
  available(now: number, complement: number) {
    while (this.due.length && this.due[0] <= now) this.due.shift();
    return Math.max(0, complement - this.due.length);
  }
}

// A stretcher is two porters, one patient and one path. The wounded stay
// on the roll of their own regiment during evacuation and surgery.
export class Hospital {
  readonly plan: ReturnType<typeof carePlan>;
  readonly waiting: Casualty[] = [];
  readonly teams: Litter[] = [];
  readonly crews = new ReliefCrews();
  readonly beds: Patient[] = [];
  returned = 0;
  received = 0;
  private next = 0;
  private survey = 0;
  private terrain?: Navigation;
  private revision = -1;
  private safe?: Uint8Array;
  post?: Point & { company: number };
  private trips = 0;
  private covered = 0;
  private readonly rescued = new Map<number, Man>();
  constructor(c: Campaign) {
    this.plan = carePlan(c);
  }
  private rear: Clinic[] = [];
  private posts = new Map<Building, Clinic>();
  private online(b: Battle, site: Clinic) {
    return site.work ? site.work.life > 0 && b.c.works.includes(site.work) : standing(b.c, 'ward');
  }
  // Reserve a bed at dispatch, so simultaneous rescues can fan out before
  // the first stretcher has even reached the dressing station.
  facilities(b: Battle) {
    const n = tentCount(b.c),
      sites: Clinic[] = [];
    if (standing(b.c, 'ward'))
      for (let i = 0; i < n; i++) {
        const capacity = Math.floor(this.plan.beds / n) + Number(i < this.plan.beds % n);
        const site = (this.rear[i] ??= {
          ...medicalTent(b.map, i),
          capacity,
          seconds: this.plan.seconds,
          used: 0,
          inbound: 0,
        });
        site.capacity = capacity;
        site.seconds = this.plan.seconds;
        if (capacity) sites.push(site);
      }
    for (const w of b.c.works) {
      if (w.kind !== 'aid' || w.life <= 0) continue;
      let site = this.posts.get(w);
      if (!site) {
        site = {
          x: w.x,
          z: w.z,
          work: w,
          capacity: 4 + Math.round(activeRank(b.c, 'beds')),
          seconds: 8 + this.plan.seconds,
          used: 0,
          inbound: 0,
        };
        this.posts.set(w, site);
      }
      sites.push(site);
    }
    for (const site of sites) site.used = site.inbound = 0;
    for (const p of this.beds) p.clinic.used++;
    for (const t of this.teams) if (t.clinic) t.clinic.inbound++;
    return sites;
  }
  capacity(b: Battle) {
    return this.facilities(b).reduce((n, s) => n + s.capacity, 0);
  }
  gate(site: Clinic, id: number, nav: Navigation): Gate {
    if (!site.work) return clinicGate(site, id);
    const entrance = nav.space(pointAt(site.work, ((id % 3) - 1) * 0.56, 2.65));
    return { door: entrance, entrance };
  }
  private destination(b: Battle, nav: Navigation, origin: Point, id: number) {
    const score = (s: Clinic) => Math.sqrt(dist2(origin, s)) + (12 * (s.used + s.inbound)) / s.capacity;
    for (const clinic of this.facilities(b)
      .filter((s) => s.used + s.inbound < s.capacity)
      .sort((a, b) => score(a) - score(b))) {
      const { entrance, door } = this.gate(clinic, id, nav);
      if (this.safe && (nav.solid(door, this.safe) || nav.solid(entrance, this.safe) ||
          nav.solid(origin, this.safe) || !nav.clear(door, entrance, this.safe))) continue;
      if (this.safe && b.rescueRoutes.swarmed(entrance)) continue;
      const safer = b.rescueRoutes.mask(nav);
      const direct = origin.z >= entrance.z && nav.clear(door, origin, safer);
      const via = direct ? [] : nav.via(entrance, origin, safer) ?? (this.safe && nav.via(entrance, origin, this.safe));
      if (via) return { clinic, home: door, path: direct ? [origin] : [entrance, ...via, origin] };
    }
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
      awaiting: this.waiting.filter(q => !q.man.man.fallen).length +
        this.teams.filter(t => !t.loaded && !t.casualty.man.man.fallen).length,
      carried,
      admitted: this.beds.length,
      covered: this.covered - this.teams.filter(t => t.covered && t.casualty.man.man.fallen).length,
      rescued,
      names,
      renown: won && !c.route?.replay && rescued >= 3 ? (c.tech.lodging ?? 0) : 0,
    };
  }
  has(m: Soldier) {
    return this.waiting.some(q => q.man.man === m) || this.teams.some(t => t.casualty.man.man === m) ||
      this.beds.some(q => q.man.man === m);
  }
  withdraw(body: Corpse) {
    const q = this.waiting.findIndex((c) => c.body === body);
    if (q >= 0) this.waiting.splice(q, 1);
    const i = this.teams.findIndex((t) => !t.loaded && t.casualty.body === body);
    if (i >= 0) {
      if (this.teams[i].covered) this.covered--;
      this.teams.splice(i, 1);
    }
  }
  admit(man: Man, body: Corpse) {
    this.waiting.push({ man, body });
    this.received++;
  }
  interrupted(b: Battle, t: Litter) {
    const i = this.teams.indexOf(t);
    if (i < 0) return;
    this.teams.splice(i, 1);
    if (t.covered) this.covered--;
    this.crews.lost(b.time);
    this.next = Math.max(this.next, b.time + 1.5);
    if (t.loaded) dropPatient(b, t, t.casualty.body, 'friendly');
    t.casualty.retry = b.time + 4;
    this.waiting.push(t.casualty);
    b.message('Stretcher bearer lost · Rescue delayed', true);
  }
  private dispatch(b: Battle, nav: Navigation) {
    if (!this.waiting.length || this.teams.length >= this.crews.available(b.time, this.plan.bearers) || b.time < this.next) return;
    // Stagger the route searches even if most of a company falls at once.
    this.next = b.time + 0.12;
    // Use the nearest available clinic, including forward dressing stations.
    // Explicit post and triage orders can expedite two trips out of three.
    const sites = this.facilities(b).filter(s => s.used + s.inbound < s.capacity);
    if (!sites.length) return;
    const expedite = this.trips % 3 !== 2;
    const order = expedite ? wardOrder(b.c) : 'regular';
    let index = -1,
      best = Infinity,
      covered = false;
    for (let j = 0; j < this.waiting.length; j++) {
      const q = this.waiting[j];
      if ((q.retry ?? 0) > b.time) continue;
      if (this.safe && (b.rescueRoutes.swarmed(q.body) || nav.solid(q.body, this.safe) && !nav.solid(q.body))) continue;
      if (q.man.man.fallen && !b.roomFor(q.man.man)) {
        q.retry = b.time + 2;
        continue;
      }
      const near = !!this.post && dist2(this.post, q.body) <= coverage * coverage;
      const priority = index < 0 ? -1 : expedite && near !== covered ? (near ? -1 : 1) :
        precedence(q.man.man, this.waiting[index].man.man, order);
      if (priority > 0) continue;
      let distance = Infinity;
      for (const site of sites) distance = Math.min(distance, dist2(q.body, site));
      if (priority < 0 || distance < best) {
        index = j;
        covered = near;
        best = distance;
      }
    }
    if (index < 0) return;
    const casualty = this.waiting[index];
    const id = casualty.man.man.id;
    const target = this.destination(b, nav, nav.space(bodyCentre(casualty.body, 1)), id);
    if (!target) {
      casualty.retry = b.time + 1;
      return;
    }
    this.waiting.splice(index, 1);
    this.trips++;
    if (covered) this.covered++;
    const { home, clinic, path } = target;
    this.teams.push({
      clinic,
      casualty,
      covered,
      x: home.x,
      z: home.z,
      face: 0,
      step: id * 0.12,
      home,
      path,
      pause: 0,
      nav,
      revision: nav.revision,
      loaded: false,
      lower: 0,
      walking: false,
      lifting: false,
    });
  }
  update(b: Battle, nav: Navigation, dt: number, release: (p: Man, gate: Gate) => boolean) {
    for (let i = this.beds.length - 1; i >= 0; i--) {
      const patient = this.beds[i];
      if (!this.online(b, patient.clinic)) {
        // A lost post sends its patients back through the transport queue.
        // They keep their identities and cannot discharge from a ruin.
        this.beds.splice(i, 1);
        const { man, body, clinic } = patient;
        const { door } = this.gate(clinic, man.man.id, nav);
        body.x = door.x;
        body.z = door.z;
        this.waiting.unshift({ man, body });
        continue;
      }
      if (patient.until > b.time) continue;
      if (!release(patient.man, this.gate(patient.clinic, patient.man.man.id, nav))) {
        patient.until = b.time + 1;
        continue;
      }
      this.beds.splice(i, 1);
      this.returned++;
      this.rescued.set(patient.man.man.id, patient.man);
    }
    if (!this.waiting.length && !this.teams.length) return;
    // Refresh the shared danger map three times a second. A long column of
    // living reinforcements entering the field needn't trigger a rebuild.
    if (this.survey <= b.time || this.terrain !== nav || this.revision !== nav.revision ||
        (this.safe && !b.mobs.length)) {
      this.survey = b.time + 0.32;
      this.terrain = nav;
      this.revision = nav.revision;
      this.safe = b.rescueRoutes.mask(nav, true);
      for (const t of this.teams) {
        delete t.escape;
        if (this.safe && (nav.solid(t, this.safe) || (t.path[0] && !nav.clear(t, t.path[0], this.safe))))
          t.nav = undefined;
      }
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
      if (!t.loaded && man.man.fallen && !t.path.length && !b.roomFor(man.man)) {
        this.teams.splice(i, 1);
        if (t.covered) this.covered--;
        t.casualty.retry = b.time + 2;
        this.waiting.push(t.casualty);
        continue;
      }
      if (!t.clinic || !this.online(b, t.clinic)) {
        const target = this.destination(b, nav, t.loaded ? t : body, man.man.id);
        if (!target) {
          t.pause = b.time + 1;
          continue;
        }
        t.clinic = target.clinic;
        t.home = target.home;
        t.nav = undefined;
      }
      if (nav !== t.nav || t.revision !== nav.revision) {
        if (nav.solid(t) || b.ice?.open(t.x, t.z, 0.68)) {
          const shore = nav.space({ x: t.x, z: t.z });
          t.x = shore.x;
          t.z = shore.z;
        }
        if (this.safe && nav.solid(t, this.safe)) {
          // A moving horde can overtake a clear path. Walk back out of
          // danger on open ground. Search once per survey, not every tick.
          const escape = t.escape ??= nav.space(t, undefined, p => !nav.solid(p, this.safe) && nav.clear(t, p));
          if (escape === t || dist2(t, escape) < 0.018) {
            t.pause = b.time + 0.32;
            continue;
          }
          if (t.path[0] !== escape) t.path = [escape];
          carryStep(b, t, body, dt, this.plan.pace);
          continue;
        }
        delete t.escape;
        const goal = nav.space(
          t.loaded ? this.gate(t.clinic, man.man.id, nav).entrance : bodyCentre(body, 1),
        );
        if (this.safe && (nav.solid(goal, this.safe) ||
            (t.loaded && !nav.clear(goal, t.home, this.safe)))) {
          t.pause = b.time + 0.32;
          continue;
        }
        const direct = t.loaded && t.z >= goal.z && nav.clear(t, t.home, this.safe);
        const path = direct ? [] : nav.via(t, goal, b.rescueRoutes.mask(nav)) ?? (this.safe && nav.via(t, goal, this.safe));
        if (!path) {
          t.pause = b.time + 1.5;
          continue;
        }
        t.path = direct ? [t.home] : t.loaded ? [...path, goal, t.home] : [...path, goal];
        t.nav = nav;
        t.revision = nav.revision;
      }
      const delivered = carryStep(b, t, body, dt, this.plan.pace);
      if (t.loaded && man.man.fallen) b.recoverFallen(man, body);
      if (delivered) {
        this.teams.splice(i, 1);
        const cursed = man.man.curse;
        if (cursed) b.blight?.tend(man);
        this.beds.push({
          man,
          body,
          clinic: t.clinic,
          until: b.time + t.clinic.seconds + (cursed ? 12 - 3 * (b.blight?.isolation ?? 0) : 0),
        });
      }
    }
  }
}

export function dropPatient(b: Battle, t: Carry, body: Corpse, side: 'friendly' | 'rival') {
  const spot = b.roads.space({ x: t.x, z: t.z });
  body.x = spot.x;
  body.z = spot.z;
  body.lift = body.fallLift = b.surface.pile(spot.x, spot.z);
  body.slope = 0;
  body.patient = side;
  body.transient = true;
  b.surface.pending.add(body);
}

// Both services cross the same ground, lower their poles, lift the
// wounded and remove the body from the field only on physical pickup.
export function carryStep(b: Battle, t: Carry, body: Corpse, dt: number, pace: number) {
  while (t.path.length && dist2(t, t.path[0]) < 0.018) t.path.shift();
  if (!t.path.length) {
    t.lower = Math.min(1, t.lower + dt / 0.32);
    if (t.lower < 1) return false;
    if (!t.loaded) {
      delete body.patient;
      b.surface.pending.delete(body);
      const index = b.corpses.indexOf(body);
      if (index >= 0) b.corpses.splice(index, 1);
      t.loaded = true;
      t.nav = undefined;
      t.lifting = true;
    } else return true;

    return false;
  }
  const d = t.path[0],
    dx = d.x - t.x,
    dz = d.z - t.z;
  const heading = Math.atan2(dx, -dz);
  t.face = turnToward(t.face, heading, dt * (t.loaded ? 5 : 6.2));
  t.walking = true;
  const alignment = Math.max(0, Math.cos(heading - t.face));
  const speed = pace * (t.loaded ? 0.8 : 1.08) * alignment * b.surface.stride(t, dx, dz);
  const step = Math.min(1, (speed * dt) / Math.sqrt(dx * dx + dz * dz));
  t.lower = Math.max(0, t.lower - dt * 3);
  t.x += dx * step;
  t.z += dz * step;
  t.step += Math.max(dt * 0.9, Math.hypot(dx, dz) * step) * 3.72;
  return false;
}
