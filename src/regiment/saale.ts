import type { FieldAction } from './named-actions';
import type { FieldOrders, OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Detachment } from './columns';
import type { Feature } from './geography';
import { crossing, dist2, river, type Point } from './world';

// October and November 1806. These plans use the first wave, including
// its actual guns and horses. A lost or routed reserve cannot answer.
abstract class Screen {
  contact?: string;
  constructor(protected o: FieldOrders) {}
  protected turn(u: Detachment | undefined, target: Point) {
    if (!u || u.retreat || u.lost >= u.size) return false;
    u.post = target;
    u.approach = target.x;
    if (river(this.o.b.map)) u.center = crossing(target.x, this.o.b.map);
    return true;
  }
  protected near(at: Point, r: number) {
    return this.o.b.squads.some((s) => s.men.length && !s.routing && !s.fleeing && dist2(s.at, at) < r * r);
  }
}

export class Oschitz extends Screen implements FieldAction {
  readonly reply = 83;
  private patrol?: Detachment;
  private guard?: Detachment;
  private falling = false;
  private crossed = false;
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    this.patrol = l.post(l.foot[0], { x: -34, z: -82 }, p.orchard);
    this.guard = l.post(l.foot[1], p.line);
    for (const [i, u] of l.guns.entries()) l.post(u, { x: 37 + i * 13, z: -139 });
    for (const u of l.horse) l.enter(u, p.line, 1, 29);
    this.contact = 'Pickets in the wood';
  }
  private withdraw() {
    if (this.falling) return;
    this.falling = true;
    if (this.turn(this.patrol, this.o.sites.gate)) this.contact = 'Pickets withdrawing to the mill';
  }
  secured(stage: number) {
    if (!stage) this.withdraw();
    if (stage === 1) {
      const p = this.o.sites;
      this.crossed = true;
      if (this.turn(this.guard, p.upper)) this.contact = 'Rear guard on the Auma road';
      const wing = this.o.b.wings.find((w) => w.independent && w.at.x < 0);
      wing?.assign(p.line, this.o.b.roads);
    }
  }
  update() {
    if (this.falling || this.crossed) return;
    if (this.near(this.o.sites.orchard, 24) || this.o.b.time > 37) this.withdraw();
  }
}

export class Sandberg extends Screen implements FieldAction {
  readonly reply = 84;
  private cavalry: Detachment[] = [];
  private reserve?: Detachment;
  private committed = false;
  assigned(u: Detachment) {
    return u.cavalry;
  }
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    l.post(l.foot[0], p.orchard);
    l.post(l.foot[1], p.east);
    this.reserve = l.post(l.foot[2], { x: 23, z: -144 });
    this.cavalry = l.horse;
    for (const [i, u] of l.horse.entries()) l.post(u, { x: 45 - i * 39, z: -142 - i * 9 });
    for (const [i, u] of l.guns.entries()) l.post(u, { x: -3 + 21 * i, z: -127 });
    this.contact = 'Saxon guns above the river';
  }
  private strike(at: Point) {
    if (this.committed) return;
    this.committed = true;
    const left = at.x < 0;
    const cavalry = this.cavalry.filter((u) => this.turn(u, at));
    this.turn(this.reserve, left ? this.o.sites.east : this.o.sites.west);
    if (cavalry.length) {
      this.contact = left ? 'Horsemen climbing towards Beulwitz' : 'Horsemen on the Saale road';
      this.o.b.message(this.contact + ' · Form square', true);
    }
  }
  taken(mark: OrderMark) {
    this.strike(mark);
  }
  secured(stage: number) {
    if (stage === 1) {
      this.turn(this.reserve, this.o.sites.upper);
      this.contact = 'Retiring towards Rudolstadt';
    }
  }
  update() {
    if (this.committed) return;
    const p = this.o.sites;
    for (const at of [p.west, p.east])
      if (this.near(at, 27)) {
        this.strike(at);
        return;
      }
  }
}

export class Passendorf extends Screen implements FieldAction {
  readonly reply = 89;
  private guard?: Detachment;
  private reserve?: Detachment;
  private horse?: Detachment;
  private wheel = false;
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    this.guard = l.post(l.foot[0], p.line);
    this.reserve = l.post(l.foot[1], { x: 92, z: -127 });
    this.horse = l.post(l.horse[0], { x: 82, z: -170 });
    for (const [i, u] of l.guns.entries()) l.post(u, { x: 21 - 44 * i, z: -97 });
    this.contact = 'The reserve is marching north';
  }
  taken(m: OrderMark) {
    if (this.o.index !== 0) return;
    const p = this.o.sites;
    this.turn(this.guard, m.index ? p.upper : p.crest);
    this.turn(this.horse, m.index ? p.east : p.gate);
    this.wheel = true;
    if (this.turn(this.reserve, m.index ? p.gate : p.crest))
      this.contact = m.index ? 'Reserve wheeling against the bridge' : 'Reserve turning into the Markt';
  }
  secured(stage: number) {
    if (stage !== 1) return;
    this.turn(this.guard, this.o.sites.upper);
    this.turn(this.reserve, this.o.sites.east);
    this.contact = 'The column is splitting';
  }
  update() {
    if (!this.wheel && this.o.b.time >= 45) {
      this.wheel = true;
      if (this.turn(this.reserve, this.o.sites.upper)) this.contact = 'Reserve reaching the northern road';
    }
  }
}

export class OldTown extends Screen implements FieldAction {
  readonly reply = 74;
  readonly houses: Feature[] = [];
  private rear?: Detachment;
  private east?: Detachment;
  private turned = false;
  deploy(l: ForwardLines) {
    const picket = l.post(l.foot[0], { x: 0, z: -76 });
    l.house(picket, { x: 13, z: -87 }, this.houses, 9);
    this.east = l.post(l.foot[1], { x: 51, z: -113 });
    l.house(this.east, { x: 43, z: -105 }, this.houses, 11);
    this.rear = l.post(l.foot[2], { x: 21, z: -176 });
    for (const [i, u] of l.guns.entries()) l.post(u, { x: i ? 61 : 6, z: i ? -91 : -86 });
    this.contact = 'Mill Gate barred';
  }
  taken(mark: OrderMark) {
    if (this.o.index) return;
    if (!mark.index) this.o.b.engineering.breach();
    this.turn(this.east, mark.index ? this.o.sites.line : this.o.sites.crest);
    this.fallback();
  }
  private fallback() {
    if (this.turned) return;
    this.turned = true;
    const { sites: p, b } = this.o;
    this.contact = this.turn(this.rear, p.west)
      ? 'Rear guard withdrawing to the salt quay'
      : 'Road open to the salt quay';
    b.message(this.contact, true);
  }
  update() {
    if (this.turned) return;
    if (!this.o.b.engineering.gate?.remaining) this.fallback();
  }
}
