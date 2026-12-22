import type { Battle, Corpse } from './battle';
import type { Blight, Source } from './blight';
import { approachRoad } from './opening-lines';
import { visitDead } from './pyre-fire';
import { arena, dist2, water, type Point } from './world';

// One disturbance per field. Counts and timers live on the battle clock,
// so pausing, co-op peers and the speed controls all see the same events.
type Battery = Point & { first: number; last: number; noise: number };
type Incursion = Point & {
  wing: number;
  due: number;
  next: number;
  count: number;
  total: number;
  origin: Point;
};
type Sleeper = { body: Corpse; due: number };

export class Unrest {
  private batteries: Battery[] = [];
  private sleepers: Sleeper[] = [];
  private nextReview = 0;
  private heard = false;
  private threatened = 0;
  private offered = false;
  private warned = false;
  wave?: Incursion;
  offerUntil = 0;
  ceaseUntil = 0;
  constructor(
    private b: Battle,
    private plague: Blight,
  ) {}
  get offeredNow() {
    return this.offerUntil > this.b.time && !this.b.orders?.decision;
  }
  get truce() {
    return this.ceaseUntil > this.b.time;
  }

  // A shuttered house gives itself away when troops approach or shots ring
  // out in the village. A distant player may never wake it on a short fight.
  disturbed(s: Source) {
    const b = this.b;
    if (!s.sleeping || b.time > s.sleeping) return true;
    for (const g of this.batteries) if (g.last >= b.time - 5 && dist2(g, s) < 44 ** 2) return true;
    for (const t of b.pyres.buildings.burning.keys()) if (dist2(s, t) < 15 ** 2) return true;
    for (const p of b.friends.near(s, 15)) if (p.hp > 0 && !p.fled && dist2(s, p) < 15 ** 2) return true;
    for (const m of b.hostiles.near(s, 12)) if (m.troop && m.health > 0 && dist2(s, m) < 12 ** 2) return true;
    return false;
  }
  // Choose only actual dead who have already left both medical services.
  // The resting-body index is consulted again before moving a single one.
  listen(body: Corpse) {
    const { b, plague: d } = this;
    if (
      !d.active ||
      b.fieldSecured ||
      body.patient ||
      body.burn ||
      body.horseOnly ||
      !body.echo ||
      this.sleepers.length >= 12 ||
      (d.report.sleepers ?? 0) >= 20 ||
      b.c.difficulty === 'story'
    )
      return;
    const n = Math.imul((body.id + 23 * b.wave) ^ b.c.seed, 2654435761) >>> 0;
    if ((n >>> 19) % 21 !== 0) return;
    this.sleepers.push({ body, due: b.time + 16 + (n % 28) });
  }
  private wake() {
    const { b, plague } = this;
    for (let i = this.sleepers.length - 1; i >= 0; i--) {
      const { body, due } = this.sleepers[i];
      if (due > b.time) continue;
      this.sleepers.splice(i, 1);
      if ((plague.report.sleepers ?? 0) >= 20 || body.burn || body.destroyed || body.stirring || body.patient)
        continue;
      let present = false;
      visitDead(b, body, 1.5, (p) => {
        if (p === body) present = true;
      });
      if (!present) continue;
      b.stirFromPile(body);
      if (!plague.report.sleepers)
        b.message('The fallen are stirring · Burn the dead before they rise', true);
      plague.report.sleepers = (plague.report.sleepers ?? 0) + 1;
    }
  }

  gunfire(at: Point) {
    const { b } = this;
    if (!this.plague.active || b.fieldSecured || b.c.difficulty === 'story') return;
    let g = this.batteries.find((q) => dist2(at, q) < 34 ** 2);
    if (!g) {
      if (this.batteries.length === 6) this.batteries.shift();
      g = { x: at.x, z: at.z, first: b.time, last: b.time, noise: 0 };
      this.batteries.push(g);
    }
    if (b.time - g.last > 11 || b.time - g.first > 23) {
      g.first = b.time;
      g.noise = 0;
    }
    g.last = b.time;
    g.noise++;
    if (this.heard || g.noise < 8 || b.time - g.first < 2.5) return;
    this.heard = true;
    const wing = g.x === 0 ? (b.c.seed % 2 ? 1 : -1) : Math.sign(g.x);
    const edge = approachRoad(b, g, wing)(0, 0);
    const atRoad = b.roads.space(edge);
    const total = 28 + Math.round(this.plague.scale * 37);
    this.wave = {
      x: atRoad.x,
      z: atRoad.z,
      origin: { x: g.x, z: g.z },
      wing,
      total,
      count: 0,
      due: b.time + 12,
      next: b.time + 12,
    };
    b.message('The guns have drawn the dead · Watch the ' + (wing === 1 ? 'east' : 'west') + ' road', true);
  }

  private arrive(w: Incursion) {
    const { b, plague } = this;
    if (b.time < w.next) return;
    if (!w.count)
      b.message('The dead are coming down the ' + (w.wing === 1 ? 'east' : 'west') + ' road', true);
    const bounds = arena(b.map);
    w.next = b.time + 0.46;
    for (let j = 0; j < 4 && w.count < w.total; j++) {
      const k = w.count++,
        dz = (((k * 7) % 13) - 6) * 1.04;
      const x = w.x - w.wing * ((k % 3) * 0.65);
      const z = Math.max(bounds.front + 2, Math.min(-13, w.z + dz));
      const at = water(x, z, b.map) || b.ice?.open(x, z) ? w : { x, z };
      const m = b.revenant(at, k % 5 === 0 ? 'runner' : 'lost', w.origin.x);
      m.drawn = { ...w.origin, until: b.time + 37 };
      plague.report.strays = (plague.report.strays ?? 0) + 1;
    }
    if (w.count === w.total) this.wave = undefined;
  }

  // Both sides must be in immediate danger. A scripted negotiation retains
  // priority and silence never counts as the player's acceptance.
  private parley() {
    const { b } = this;
    if (
      this.offered ||
      b.orders?.pact ||
      b.orders?.decision ||
      b.orders?.script.path.some((p) => p.action === 'accord') ||
      b.mobs.length < 24 ||
      b.time < 12
    )
      return;
    let shared = false;
    const pressed = b.squads.some((s) => s.men.length > 1 && !s.fleeing && b.rescueRoutes.swarmed(s.at));
    if (pressed) {
      let exposed = 0,
        dead = 0;
      for (const m of b.mobs) {
        if (m.health <= 0) continue;
        if (!m.troop) dead++;
        else if (!m.troop.unit.retreat && exposed < 4 && b.rescueRoutes.swarmed(m)) exposed++;
        if (dead >= 20 && exposed >= 4) {
          shared = true;
          break;
        }
      }
    }
    this.threatened = shared ? this.threatened + 1 : 0;
    if (this.threatened < 2) return;
    this.offered = true;
    this.offerUntil = b.time + 14;
    b.message('A white flag · Both armies are beset by the dead', true);
  }
  respond(accept: boolean) {
    const { b } = this;
    if (b.state !== 'fight' || b.fieldSecured || !this.offeredNow || b.orders?.pact) return false;
    this.offerUntil = 0;
    if (!accept) {
      b.message('No quarter · The action continues');
      return true;
    }
    this.ceaseUntil = b.time + 30;
    this.plague.report.ceasefire = true;
    b.ceaseFire();
    b.message('Truce · Fire only at the dead for 30 seconds', true);
    return true;
  }
  update() {
    const { b } = this;
    if (b.fieldSecured) {
      this.wave = undefined;
      this.offerUntil = 0;
      return;
    }
    const clearing =
      b.wave === b.plan.waveCounts.length &&
      !b.pending &&
      !b.mobs.some((m) => m.health > 0 && !m.fromPile && !m.troop?.unit.retreat);
    if (!clearing) this.wake();
    if (this.wave) this.arrive(this.wave);
    if (this.ceaseUntil && !this.truce) {
      this.ceaseUntil = 0;
      b.message('The truce is over · Watch the enemy line', true);
    } else if (this.truce && !this.warned && this.ceaseUntil - b.time <= 6) {
      this.warned = true;
      b.message('Six seconds to the end of the truce', true);
    }
    if (b.time >= this.nextReview) {
      this.nextReview = b.time + 0.85;
      if (!clearing) this.parley();
    }
  }
}
