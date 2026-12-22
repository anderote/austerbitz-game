import type { Appearance } from './battle';
import type { Detachment } from './columns';
import type { FieldOrders } from './field-orders';
import { approachRoad } from './opening-lines';
import { russianOrders } from './russian-orders';
import { arena, clamp, dist2, type Point } from './world';
import { mounted } from './units';

// Detached orders for the forward companies only. The rest of the force
// remains under the army commander, including any uncommitted battalions.
export class RussianMovements {
  static create(orders: FieldOrders) {
    const index = russianOrders.indexOf(orders.script);
    return index < 0 ? undefined : new RussianMovements(orders, index);
  }
  private constructor(
    readonly o: FieldOrders,
    readonly field: number,
  ) {}
  private guard?: Detachment;
  private screen?: Detachment;
  private sentries?: Detachment;
  private held: Appearance[] = [];
  private riders: Detachment[] = [];
  private observed = 0;
  private checked = 0;
  private scouts = false;
  private fired = false;
  private withdrawn = false;
  private stage = 0;
  alarm = false;
  get ambush() {
    return this.held.length > 0 && this.field === 7;
  }
  get sleeping() {
    return this.held.length > 0 && this.field === 8;
  }
  get contact() {
    if (this.sleeping) return 'Sentries · Camp asleep';
    if (this.ambush && this.scouts) return 'Horse on both flanks';
    if (this.field === 3 && this.o.previous?.scouts && !this.fired) return 'Raid delayed · Watch the left';
  }
  get concealed() {
    return this.sleeping || this.ambush;
  }
  // Called before any command reserve is formed. Prevent two commanders
  // assigning the same squadron to different orders.
  assigned(unit?: Detachment) {
    return (
      this.o.b.wave === 1 &&
      (this.field === 8 || (!!unit?.cavalry && !unit.flankGuard && [1, 3, 7, 9].includes(this.field)))
    );
  }
  deploy(entries: Appearance[], reserve?: ReadonlySet<Appearance>) {
    const { o } = this,
      { b, sites: p } = o;
    if (b.wave !== 1) return;
    const groups = new Map<Detachment, Appearance[]>();
    const dead: Appearance[] = [];
    for (const a of entries) {
      if (reserve?.has(a)) continue;
      const t = a.troop;
      if (!t) {
        if (!a.emerge) dead.push(a);
        continue;
      }
      const u = t.unit;
      if (t.role === 'crew' || u.flankGuard || u.drill?.reserve) continue;
      if (!groups.has(u)) groups.set(u, []);
      groups.get(u)!.push(a);
    }
    const foot = [...groups.keys()].filter((q) => !q.cavalry);
    const horses = [...groups.keys()].filter((q) => q.cavalry);
    const { front, right } = arena(b.map);
    // A garrison is in place at dawn. Every later reinforcement enters from
    // an edge, even if the player has already reached its intended position.
    const post = (u: Detachment | undefined, site: Point, depth = 0, wide = false) => {
      if (!u) return;
      u.post = { x: site.x, z: site.z - depth };
      u.axis = undefined;
      u.approach = site.x;
      for (const a of groups.get(u)!) {
        const t = a.troop!;
        a.x = clamp(site.x + t.flank * (wide ? 1.5 : 1), -right + 1, right - 1);
        a.z = clamp(site.z - depth - t.row * 1.48, front + 1, -15);
        a.goal = site.x + t.flank;
        a.time = 0;
      }
    };
    const enter = (u: Detachment, site: Point, side: number, delay: number, wait = false) => {
      const gate = approachRoad(b, site, side);
      u.axis = undefined;
      u.post = site;
      u.approach = site.x;
      for (const a of groups.get(u)!) {
        const t = a.troop!;
        const pt = gate(t.flank, t.row);
        a.x = pt.x;
        a.z = pt.z;
        a.goal = site.x + t.flank;
        a.time = delay + 0.17 * t.row;
        if (wait) this.held.push(a);
      }
    };
    if (this.field === 0) {
      post(foot[0], p.west, 4);
      post(foot[1], p.east, 4);
      post(foot[2], p.line, 13);
    } else if (this.field === 1) {
      post((this.guard = foot[0]), p.crest, 5);
      post(foot[1], p.upper, 5);
      post((this.screen = horses[0]), { x: p.crest.x + 34, z: p.crest.z + 7 });
    } else if (this.field === 2) {
      post(foot[0], p.line, 5);
      post(foot[1], p.gate, 9);
    } else if (this.field === 3) {
      const delay = o.previous?.scouts ? 43 : 18;
      horses.forEach((u, i) => enter(u, p.west, -1, delay + i * 4));
    } else if (this.field === 4) {
      post(foot[0], p.line, 17);
    } else if (this.field === 6) {
      post(foot[0], p.line, 3);
      post(foot[1], p.upper, 3);
      post(foot[2], p.crest, 5);
    } else if (this.field === 7) {
      post((this.screen = horses[0]), p.line, 14, true);
      this.riders = horses.slice(1);
      this.riders.forEach((u, i) => enter(u, p.line, i % 2 ? -1 : 1, 95, true));
      for (const [i, u] of foot.entries()) post(u, i ? p.crest : p.upper, 19);
      for (const a of dead) a.time += 22;
    } else if (this.field === 8) {
      post((this.sentries = foot[0]), p.line, 11);
      for (const [u, rank] of groups) {
        if (u === this.sentries) continue;
        this.held.push(...rank);
      }
      this.held.push(...dead);
      for (const [i, a] of this.held.entries()) a.time = 125 + i * 0.009;
    } else if (this.field === 9) {
      horses.forEach((u, i) => enter(u, i ? p.road : p.line, i ? 1 : -1, 8 + i * 12));
    } else if (this.field === 10) {
      post(foot[0], p.upper, 9);
    } else if (this.field === 11) {
      // The first probes are aimed at the far bank of each bridge.
      for (const [i, u] of foot.entries()) enter(u, i % 2 ? p.bridge : p.ford, i % 2 ? 1 : -1, 9 + i * 5);
    }
  }
  isSentry(u: Detachment) {
    return u === this.sentries && this.sleeping;
  }
  private wake(reason: string) {
    const { b } = this.o;
    if (!this.sleeping) return;
    this.alarm = true;
    b.message(reason + ' · The camp is stirring', true);
    b.callUp(this.held, 2.5);
    this.held = [];
    if (this.sentries) this.sentries.post = undefined;
  }
  beacon() {
    const { b, sites: p } = this.o;
    this.wake('The beacon is burning');
    // Invite a patrol from a flank road. Its escort must still reach us.
    b.recallPatrol(p.upper);
    for (const u of b.command?.army.lines ?? []) {
      if (!u.unit.retreat && !u.unit.flankGuard) u.unit.post = p.upper;
    }
    if (this.sentries) this.sentries.post = p.upper;
  }
  update() {
    const { o } = this,
      { b, sites: p } = o;
    if (b.time < this.checked) return;
    this.checked = b.time + 0.33;
    if (this.field === 1 && this.guard) {
      const close = b.squads.some((s) => s.men.length && !s.routing && dist2(s.at, p.crest) < 42 ** 2);
      if (!this.withdrawn && (close || this.guard.lost >= this.guard.size * 0.22 || b.time > 32)) {
        this.withdrawn = true;
        this.guard.post = p.upper;
        if (this.screen) this.screen.post = p.crest;
        b.message('The rear guard is breaking away for Usvyatye');
      }
      if (o.index >= 1 && !this.stage) {
        this.stage = 1;
        if (this.screen)
          this.screen.post = b.squads.some((s) => s.at.x < 0 && s.at.z < -58) ? p.orchard : p.gate;
      }
      if (o.index >= 2 && this.stage < 2) {
        this.stage = 2;
        if (this.screen) this.screen.retreat = true;
        this.guard.retreat = true;
        b.message('Their road is cut. The rear guard is pulling out.');
      }
    }
    if (this.field === 3 && !this.fired && b.time >= (o.previous?.scouts ? 43 : 18)) {
      this.fired = true;
      b.message('Mounted column from the left · Kolocha bank', true);
    }
    if (this.ambush) {
      const column = b.squads.filter((s) => s.men.length && !s.routing && s.at.z < p.line.z - 8);
      if (!this.scouts && column.some((s) => mounted(b.c.companies[s.id].arm))) {
        this.scouts = true;
        this.observed = b.time + 10;
        o.revealed = true;
        b.message('Scouts report horsemen on both flanks. Form square!', true);
      }
      if (
        b.time > 88 ||
        o.index > 0 ||
        (column.some((s) => s.at.z < p.upper.z + 25) && b.time >= this.observed)
      ) {
        b.callUp(this.held, this.scouts ? 5 : 1);
        this.held = [];
        if (this.screen) this.screen.post = undefined;
        b.message('Cossacks are closing behind the column!', true);
      }
    }
    if (this.sleeping) {
      if (b.squads.some((s) => s.shots > 0)) this.wake('Gunfire');
      else if (b.time >= 119) this.wake('The watch has changed');
      else if (
        this.sentries?.lost ||
        b.mobs.some(
          (m) =>
            m.troop?.unit === this.sentries &&
            m.health > 0 &&
            b.friends
              .near(m, 16)
              .some((p) => p.hp > 0 && !p.fled && dist2(m, p) < 16 ** 2 && b.cover.clear(m, p, false)),
        )
      )
        this.wake('A sentry has sounded the alarm');
    }
  }
}
