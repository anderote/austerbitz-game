import { carryStep, dropPatient, ReliefCrews, type Carry } from './hospital';
import { local } from './engineering';
import { arena, dist2, type Point } from './world';
import { scene } from './road';
import type { Battle, Corpse, Mob } from './battle';
import type { Navigation } from './navigation';
import { bodyCentre } from './surface';
import { arrivalDepth } from './deployment';

// The tents and the flag stand on the playable side of the arrival strip.
// Leave room for a 12 m torch throw and a clear ambulance exit.
export function rivalSite(map: number, nav: Navigation) {
  const { right, front } = arena(map);
  const side = map % 2 ? 1 : -1;
  const z = front + arrivalDepth + 42;
  for (const sign of [side, -side])
    for (const span of [0.42, 0.62, 0.27, 0.76]) {
      const x = Math.round(right * span) * sign;
      const flag = { x, z };
      const gate = { x, z: z - 15 };
      if (
        !nav.solid(gate) &&
        !nav.solid(flag) &&
        nav.clear(gate, flag) &&
        [-13, -9, -5, 0, 5, 9, 13].every((dx) =>
          [0, -4, -9, -11].every((dz) => !nav.solid({ x: x + dx, z: gate.z + dz })),
        )
      )
        return { gate, flag };
    }
  const gate = nav.space({ x: side * right * 0.45, z: z - 15 });
  return { gate, flag: nav.space({ x: gate.x, z }, undefined, (p) => p.z >= front + arrivalDepth + 4) };
}

export type Depot = Point & {
  section: 'ward' | 'billets' | 'wagons';
  angle: number;
  w: number;
  depth: number;
  life: number;
  max: number;
  scale: number;
};
export const depotName = { ward: 'Field hospital', wagons: 'Baggage wagon', billets: 'Billets' };

function distanceTo(site: Depot, p: Point) {
  const q = local(site, p);
  return Math.hypot(Math.max(0, Math.abs(q.x) - site.w), Math.max(0, Math.abs(q.z) - site.depth));
}

type Casualty = { soldier: Mob; body: Corpse; retry?: number };
export type Escort = Carry & Casualty;
export const seizureTime = 8;
export const seizureRadius = 11;

export class RivalCamp {
  readonly site;
  readonly rival;
  readonly teams: Escort[] = [];
  readonly crews = new ReliefCrews();
  readonly buildings: Depot[] = [];
  private survey = 0;
  private safe?: Uint8Array;
  private revision = -1;
  private terrain?: Navigation;
  private resumeAt = 0;
  besieged = false;
  ruined = false;
  readonly beds: { soldier: Mob; until: number }[] = [];
  private readonly waiting: Casualty[] = [];
  readonly plan;
  returned = 0;
  occupied = 0;
  contested = false;
  private next = 0;
  private assess = 0;

  constructor(b: Battle) {
    this.site = rivalSite(b.map, b.roads);
    this.rival = scene(b.map).rival ?? 'Russian';
    // A small service for an advance guard, a larger one for a pitched battle.
    const scale = Math.min(5, Math.floor(b.plan.regiments.reduce((n, q) => n + q, 0) / 1800));
    this.plan = {
      beds: 8 + scale * 4,
      bearers: 6 + scale * 2,
      seconds: 22 - 2 * scale,
      pace: 5 + scale * 0.35,
    };
    const add = (
      section: Depot['section'],
      dx: number,
      dz: number,
      angle: number,
      w: number,
      depth: number,
      max: number,
      scale = 1,
    ) => {
      this.buildings.push({
        x: this.site.gate.x + dx,
        z: this.site.gate.z + dz,
        angle,
        w,
        depth,
        max,
        life: max,
        section,
        scale,
      });
    };
    add('ward', 0, -3.4, 0, 2.35, 2.4, 112, 1.35);
    if (this.plan.beds > 10) add('ward', 0, -9, 0, 2, 2, 94, 1.12);
    for (const side of [-1, 1]) {
      add('billets', side * 8, -9, side * 0.14, 3.2, 2.2, 95, 0.91);
      add('wagons', side * 9, -2.8, side * 0.23, 2.65, 1.57, 72);
    }
  }
  get seized() {
    return !this.ruined && this.occupied >= seizureTime;
  }
  get overrun() {
    return this.ruined || this.seized;
  }
  get report() {
    return { returned: this.returned, overrun: this.overrun, ...(this.ruined && { destroyed: true }) };
  }
  at(p: Point, margin = 0.65) {
    if (Math.abs(p.x - this.site.gate.x) > 16 || Math.abs(p.z - this.site.gate.z) > 16) return;
    return this.buildings.find((t) => t.life > 0 && distanceTo(t, p) <= margin);
  }
  damage(b: Battle, t: Depot, amount: number) {
    if (!t.life || amount <= 0) return;
    t.life = Math.max(0, t.life - amount);
    if (t.life) return;
    b.effects.push({ kind: 'burst', x: t.x, z: t.z, size: 2.7 });
    const left = this.buildings.filter((p) => p.life && p.section === t.section).length;
    if (this.overrun) return;
    if (t.section === 'billets') this.plan.bearers = Math.max(2, this.plan.bearers - 2);
    if (t.section === 'wagons') this.plan.pace *= 0.8;
    if (t.section === 'ward') this.plan.beds = Math.floor(this.plan.beds / 2);
    if (t.section !== 'billets' && !left) {
      this.ruined = true;
      this.close(b);
      b.message(
        'Enemy ' + (t.section === 'ward' ? 'hospital' : 'baggage train') + ' destroyed · Evacuation cut',
        true,
      );
    } else b.message('Enemy ' + depotName[t.section].toLowerCase() + ' destroyed');
  }
  bombard(b: Battle, p: Point, radius: number, power: number) {
    if (this.seized || dist2(p, this.site.gate) > (radius + 18) ** 2) return;
    for (const t of this.buildings) {
      if (!t.life) continue;
      const d = distanceTo(t, p);
      if (d < radius && (d === 0 || b.cover.clear(p, t))) this.damage(b, t, power * (1 - d / radius));
    }
  }
  raid(b: Battle, m: Mob, force: number) {
    if (m.troop || dist2(m, this.site.gate) > 30 ** 2) return;
    let nearest: Depot | undefined,
      near = 14;
    for (const t of this.buildings) {
      if (!t.life) continue;
      const d = distanceTo(t, m);
      if (d < near && b.roads.clear(m, t)) {
        nearest = t;
        near = d;
      }
    }
    if (nearest && near < 1.3 && m.attack <= 0) {
      m.face = Math.atan2(nearest.x - m.x, m.z - nearest.z);
      m.attack = 1.1;
      m.swipe = 0.48;
      this.damage(b, nearest, force);
    }
    return nearest ? { site: nearest, striking: near < 1.3 } : undefined;
  }
  private close(b: Battle) {
    // Leave real casualties in the field, never a permanently reserved bed.
    for (const t of this.teams) if (t.loaded) dropPatient(b, t, t.body, 'rival');
    for (const q of [...this.teams, ...this.waiting]) {
      delete q.body.patient;
      delete q.body.transient;
      q.body.permanent = true;
      if (b.surface.pending.delete(q.body)) b.surface.archive(q.body);
    }
    this.teams.length = this.beds.length = this.waiting.length = 0;
    this.besieged = this.contested = false;
  }

  // Only living infantry can become patients. Keep the queue bounded even
  // when a large formation falls in one frame. Never put a casualty in
  // the resurrection pool as well as the ambulance service.
  admit(m: Mob, body: Corpse) {
    const t = m.troop;
    if (
      this.overrun ||
      !t ||
      t.unit.retreat ||
      m.treated ||
      t.guidon ||
      (t.role !== 'line' && t.role !== 'guard') ||
      this.waiting.length >= 2 * this.plan.bearers ||
      (m.id * 37 + 11) % 100 >= 52
    )
      return false;
    body.transient = true;
    body.patient = 'rival';
    this.waiting.push({ soldier: m, body });
    return true;
  }
  withdraw(body: Corpse) {
    const q = this.waiting.findIndex((c) => c.body === body);
    if (q >= 0) this.waiting.splice(q, 1);
    const i = this.teams.findIndex((t) => !t.loaded && t.body === body);
    if (i >= 0) this.teams.splice(i, 1);
  }
  interrupted(b: Battle, t: Escort) {
    const i = this.teams.indexOf(t);
    if (i < 0) return;
    this.teams.splice(i, 1);
    this.crews.lost(b.time);
    this.next = Math.max(this.next, b.time + 1.5);
    if (t.loaded) dropPatient(b, t, t.body, 'rival');
    this.waiting.push({ soldier: t.soldier, body: t.body, retry: b.time + 4 });
  }
  private control(b: Battle, dt: number) {
    this.assess += dt;
    if (this.assess < 0.19) return;
    const flag = this.site.flag;
    let men = 0;
    for (const p of b.friends.near(flag, seizureRadius)) {
      if (
        !p.wing &&
        p.hp > 0 &&
        !b.squads[p.man.company]?.routing &&
        dist2(p, flag) <= seizureRadius ** 2 &&
        ++men >= 4
      )
        break;
    }
    this.contested = men >= 4 && b.pressureAt(flag, seizureRadius) > 0;
    if (men < 4) this.occupied = 0;
    else if (!this.contested) this.occupied = Math.min(seizureTime, this.occupied + this.assess + 1e-9);
    this.assess = 0;
    if (this.overrun) {
      this.close(b);
      b.message('Enemy baggage taken · Their evacuation route is cut', true);
    }
  }
  update(b: Battle, dt: number) {
    if (this.overrun || b.fieldSecured || b.orders?.pact) return;
    this.control(b, dt);
    if (this.overrun) return;
    const nav = b.roads,
      home = this.site.gate;
    if (this.survey <= b.time || this.terrain !== nav || this.revision !== nav.revision) {
      this.survey = b.time + 0.32;
      this.terrain = nav;
      this.revision = nav.revision;
      this.safe = b.rescueRoutes.mask(nav, true);
      if (this.safe && (nav.solid(home, this.safe) || b.rescueRoutes.swarmed(home)))
        this.resumeAt = b.time + 5;
      this.besieged = b.time < this.resumeAt;
      for (const t of this.teams)
        if (this.safe && (nav.solid(t, this.safe) || (t.path[0] && !nav.clear(t, t.path[0], this.safe))))
          t.nav = undefined;
    }
    if (!this.besieged)
      for (let i = this.beds.length - 1; i >= 0; i--) {
        const patient = this.beds[i];
        if (patient.until > b.time) continue;
        this.beds.splice(i, 1);
        if (b.returnTrooper(patient.soldier, home)) this.returned++;
      }
    // One route search at a time. Every outbound team reserves one bed.
    if (
      !this.besieged &&
      this.waiting.length &&
      this.teams.length < this.crews.available(b.time, this.plan.bearers) &&
      this.teams.length + this.beds.length < this.plan.beds &&
      b.time >= this.next
    ) {
      const q = this.waiting.shift()!;
      if ((q.retry ?? 0) > b.time) {
        this.waiting.push(q);
      } else {
        this.next = b.time + 0.36;
        const dest = nav.space(bodyCentre(q.body, 1));
        const path =
          this.safe && (nav.solid(dest, this.safe) || b.rescueRoutes.swarmed(dest))
            ? undefined
            : (nav.via(home, dest, b.rescueRoutes.mask(nav)) ??
              (this.safe && nav.via(home, dest, this.safe)));
        if (path)
          this.teams.push({
            ...q,
            ...home,
            home,
            face: Math.PI,
            step: q.soldier.id * 0.12,
            path: [...path, dest],
            lower: 0,
            walking: false,
            lifting: false,
            loaded: false,
            pause: 0,
            nav,
            revision: nav.revision,
          });
        else this.waiting.push({ ...q, retry: b.time + 4 });
      }
    }
    for (let i = this.teams.length - 1; i >= 0; i--) {
      const t = this.teams[i];
      t.walking = false;
      if (t.pause > b.time) continue;
      if (t.lifting) {
        t.lower = Math.max(0, t.lower - dt / 0.42);
        if (t.lower > 0) continue;
        t.lifting = false;
      }
      if (t.nav !== nav || nav.revision !== t.revision) {
        if (nav.solid(t) || b.ice?.open(t.x, t.z, 0.68)) Object.assign(t, nav.space({ x: t.x, z: t.z }));
        const goal = nav.space(t.loaded ? home : bodyCentre(t.body, 1));
        const path =
          this.safe && (nav.solid(goal, this.safe) || nav.solid(t, this.safe))
            ? undefined
            : nav.via(t, goal, this.safe);
        if (!path) {
          t.pause = b.time + 1.5;
          continue;
        }
        t.path = [...path, goal];
        t.nav = nav;
        t.revision = nav.revision;
      }
      if (carryStep(b, t, t.body, dt, this.plan.pace)) {
        this.teams.splice(i, 1);
        this.beds.push({ soldier: t.soldier, until: b.time + this.plan.seconds });
      }
    }
  }
}
