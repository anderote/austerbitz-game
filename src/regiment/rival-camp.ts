import { carryStep, dropPatient, type Carry } from './hospital';
import { arena, dist2 } from './world';
import { scene } from './road';
import type { Battle, Corpse, Mob } from './battle';
import type { Navigation } from './navigation';
import { bodyCentre } from './surface';
import { arrivalDepth } from './deployment';

// Keep tents behind the enemy entry line and the baggage flag on the
// playable side. Each flank is checked against the actual terrain.
export function rivalSite(map: number, nav: Navigation) {
  const { right, front } = arena(map);
  const side = map % 2 ? 1 : -1;
  const z = front + arrivalDepth + 12;
  for (const sign of [side, -side])
    for (const span of [0.42, 0.62, 0.27, 0.76]) {
      const x = Math.round(right * span) * sign;
      const flag = { x, z };
      const gate = { x, z: z - 15 };
      if (
        !nav.solid(gate) &&
        !nav.solid(flag) &&
        nav.clear(gate, flag) &&
        [-10, -5, 0, 5, 10].every((dx) => !nav.solid({ x: x + dx, z: z - 20 }))
      )
        return { gate, flag };
    }
  const gate = nav.space({ x: side * right * 0.45, z: z - 15 });
  return { gate, flag: nav.space({ x: gate.x, z }, undefined, (p) => p.z >= front + arrivalDepth + 4) };
}

type Casualty = { soldier: Mob; body: Corpse; retry?: number };
export type Escort = Carry & Casualty;
export const seizureTime = 8;
export const seizureRadius = 11;

export class RivalCamp {
  readonly site;
  readonly rival;
  readonly teams: Escort[] = [];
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
  }
  get overrun() {
    return this.occupied >= seizureTime;
  }
  get report() {
    return { returned: this.returned, overrun: this.overrun };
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
      this.teams.length = this.beds.length = this.waiting.length = 0;
      b.message('Enemy baggage taken · Their evacuation route is cut', true);
    }
  }
  update(b: Battle, dt: number) {
    if (this.overrun || b.fieldSecured || b.orders?.pact) return;
    this.control(b, dt);
    if (this.overrun) return;
    const nav = b.roads,
      home = this.site.gate;
    for (let i = this.beds.length - 1; i >= 0; i--) {
      const patient = this.beds[i];
      if (patient.until > b.time) continue;
      this.beds.splice(i, 1);
      if (b.returnTrooper(patient.soldier, home)) this.returned++;
    }
    // One route search at a time. Every outbound team reserves one bed.
    if (
      this.waiting.length &&
      this.teams.length < this.plan.bearers &&
      this.teams.length + this.beds.length < this.plan.beds &&
      b.time >= this.next
    ) {
      const q = this.waiting.shift()!;
      if ((q.retry ?? 0) > b.time) {
        this.waiting.push(q);
      } else {
        this.next = b.time + 0.15;
        const dest = nav.space(bodyCentre(q.body, 1));
        const path = nav.via(home, dest);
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
        const path = nav.via(t, goal);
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
