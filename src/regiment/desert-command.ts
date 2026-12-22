import type { FieldAction } from './named-actions';
import type { FieldOrders, OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Detachment } from './columns';
import type { Feature } from './geography';
import { dist2 } from './world';

// The flank columns still make their original wheels. Only the riders
// sheltered behind the centre wait for the gap between the divisions.
export class Embabeh implements FieldAction {
  readonly batteries = 2;
  readonly reply = 57;
  private centre: Detachment[] = [];
  private cavalry: Detachment[] = [];
  private inland?: Detachment;
  private sprung = false;
  contact = 'Mamluk squadrons behind the date palms';
  constructor(private o: FieldOrders) {}
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    l.post(l.guns[0], { x: -97, z: -76 });
    this.inland = l.post(l.guns[1], { x: -47, z: -84 });
    l.post(l.foot[2], p.upper);
    l.post(l.foot[3], p.crest);
    this.cavalry = l.horse;
    for (const [i, u] of l.horse.entries()) {
      if (i < l.horse.length - 2 && u.axis) continue;
      l.post(u, { x: 67 + (i % 3) * 15, z: -110 - (i % 2) * 18 });
      this.centre.push(u);
    }
  }
  assigned(u: Detachment) {
    // The reserve is chosen before deploy() can split the screen. Keep
    // the horsemen available for the flanking wheels and the central charge.
    return u.cavalry && !u.flankGuard;
  }
  update() {
    const { b, sites } = this.o;
    if (this.sprung || this.o.failed || this.o.complete) return;
    if (b.time < 28 && !b.squads.some((s) => s.men.length && dist2(s.at, sites.line) < 21 ** 2)) return;
    this.sprung = true;
    this.centre.forEach((u, i) => {
      if (!u.retreat) u.post = i % 2 ? { x: 3, z: -34 } : sites.line;
    });
    if (this.centre.length) b.message((this.contact = 'Mamluk horse charging the gap'), true);
  }
  taken(m: OrderMark) {
    if (m.index) {
      for (const u of this.cavalry) u.retreat = true;
      this.contact = 'Giza road blocked · The horsemen are dispersing';
    } else {
      if (this.inland) this.inland.retreat = true;
      this.contact = 'Inner works taken · Turn on the river guns';
    }
    this.o.b.message(this.contact, true);
  }
}

export class Matariya implements FieldAction {
  readonly houses: Feature[] = [];
  readonly reply = 50;
  private reserve?: Detachment;
  private side: Detachment[] = [];
  private committed = false;
  private south = false;
  contact = 'Ottoman advance guard in the gardens';
  constructor(private o: FieldOrders) {}
  deploy(l: ForwardLines) {
    const { sites: p, b, posting } = this.o;
    const v = l.post(l.foot[0], p.gate);
    l.house(v, { x: -30, z: -85 }, this.houses);
    l.house(v, { x: -40, z: -77 }, this.houses);
    l.post(l.guns[0], { x: -30, z: -72 });
    this.reserve = l.post(l.foot[1], { x: -5, z: -130 });
    l.post(l.foot[2], p.upper);
    for (const [i, u] of l.horse.entries()) {
      l.post(u, { x: 100 + 17 * i, z: -85 - 17 * i });
      if (i % 2 === 0) this.side.push(u);
    }
    // The other wing approaches under cover of darkness. Its detachment
    // can break or lose men on the way just like any other allied unit.
    b.wings[0]?.assign(posting ? { x: -62, z: -46 } : { x: 44, z: -39 }, b.roads);
  }
  assigned(u: Detachment) {
    return this.side.includes(u) || u === this.reserve;
  }
  update() {
    const { b, posting, sites: p, index } = this.o;
    if (this.o.complete || this.o.failed) return;
    if (
      !this.committed &&
      (b.time > 38 || index || b.squads.some((s) => s.men.length && dist2(s.at, p.seat) < 35 ** 2))
    ) {
      this.committed = true;
      if (this.reserve) this.reserve.post = p.seat;
      b.wings[0]?.assign(posting ? p.west : p.east, b.roads);
      b.message(
        (this.contact = posting ? 'Reynier moving on the gardens' : 'Friant is turning the village'),
        true,
      );
    }
    if (!this.south && (index || b.time >= 55)) {
      this.south = true;
      for (const u of this.side) u.post = p.road;
      if (this.side.length) b.message((this.contact = 'Horsemen breaking through towards Cairo'), true);
    }
  }
}

export class ElArish implements FieldAction {
  readonly reply = 58;
  readonly houses: Feature[] = [];
  private cavalry: Detachment[] = [];
  private guard?: Detachment;
  private signalled = false;
  private disarmed = false;
  contact = 'Horses picketed on the inland road';
  constructor(private o: FieldOrders) {}
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    this.guard = l.post(l.foot[0], { x: -10, z: -121 });
    l.post(l.foot[1], { x: -48, z: -73 });
    l.house(l.foot[1], { x: -44, z: -64 }, this.houses, 10);
    l.post(l.guns[0], { x: 22, z: -105 });
    this.cavalry = l.horse;
    for (const [i, u] of l.horse.entries()) {
      l.post(u, { x: p.right.x + 15 + (i % 2) * 18, z: p.right.z - 29 * Math.floor(i / 2) });
    }
  }
  assigned(u: Detachment) {
    return this.cavalry.includes(u) || u === this.guard;
  }
  reinforce(l: ForwardLines) {
    for (const u of l.horse) l.enter(u, this.o.sites.crest, 1, 1);
    l.enter(l.foot[0], this.o.sites.gate, 0, 4);
  }
  taken(m: OrderMark) {
    if (m.index) return;
    this.disarmed = true;
    for (const u of this.cavalry) u.retreat = true;
    this.o.b.message((this.contact = 'Camp lost · The riders are scattering'), true);
  }
  update() {
    const { b, sites: p } = this.o;
    if (
      !this.disarmed &&
      !this.signalled &&
      (b.time >= 32 || b.squads.some((s) => s.men.length && dist2(s.at, p.right) < 23 ** 2))
    ) {
      this.signalled = true;
      for (const [i, u] of this.cavalry.entries()) u.post = i % 2 ? p.right : { x: 33, z: -12 };
      b.message((this.contact = 'Horsemen turning the siege lines'), true);
    }
    if (this.guard && !b.engineering.gate?.remaining) {
      this.guard.post = p.line;
      this.guard = undefined;
      this.contact = 'Garrison counterattack at the breach';
    }
  }
}

export class Tabor implements FieldAction {
  readonly reply = 54;
  contact = 'Kléber surrounded on the plain';
  private horse: Detachment[] = [];
  private moved = false;
  private clear = false;
  constructor(private o: FieldOrders) {}
  deploy(l: ForwardLines) {
    const { b, sites: p, posting } = this.o;
    this.horse = l.horse;
    const ring = [
      [-72, -142],
      [73, -143],
      [-38, -190],
      [41, -190],
      [-28, -79],
      [26, -75],
    ];
    for (const [i, u] of l.horse.entries()) {
      const [x, z] = ring[i % ring.length];
      l.post(u, { x, z }, b.wings[i % 2]?.at ?? p.crest);
    }
    l.post(l.foot[0], { x: -96, z: -96 });
    l.post(l.foot[1], p.gate);
    b.wings[2]?.assign(posting ? p.west : p.east, b.roads);
  }
  assigned(u: Detachment) {
    return this.horse.includes(u);
  }
  update() {
    const { b, sites: p, index } = this.o;
    if (!this.moved && (index > 0 || b.time > 42)) {
      this.moved = true;
      for (const [i, u] of this.horse.entries()) if (i % 2 === 0) u.post = p.seat;
      b.message((this.contact = 'Half the squadrons are turning on the relief'), true);
    }
    if (!this.clear && index >= 2) {
      this.clear = true;
      let fit = 0;
      for (const w of b.wings.slice(0, 2)) {
        if (!w.men.length || w.routingOut) continue;
        w.relieve();
        fit += w.men.length;
        w.assign(w.id ? p.gate : p.upper, b.roads);
      }
      for (const [i, u] of this.horse.entries()) {
        if (i % 2 === 0 && fit > 0) u.retreat = true;
        else u.post = p.gate;
      }
      b.message(
        (this.contact = fit
          ? 'Kléber · ' + fit + ' men join the pursuit'
          : 'Kléber driven off · The road is still contested'),
        true,
      );
    }
  }
}
