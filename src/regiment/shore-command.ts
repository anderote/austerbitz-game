import type { FieldAction } from './named-actions';
import type { Detachment } from './columns';
import type { FieldOrders, OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Feature } from './geography';
import { dist2 } from './world';

// These are land batteries. The ships are transports or background
// shipping. Guns at the headland can be taken and spiked like any other.
export class BeachDefence implements FieldAction {
  readonly batteries = 2;
  readonly reply = 55;
  replyAfter?: number;
  readonly houses: Feature[] = [];
  private battery?: Detachment;
  private reserve?: Detachment;
  private advanced = false;
  private chosen = false;
  private readonly malta: boolean;
  contact?: string;
  constructor(private o: FieldOrders) {
    this.malta = o.number === 151;
  }
  deploy(l: ForwardLines) {
    const { sites: p } = this.o;
    if (this.malta) {
      this.battery = l.post(l.guns[0], { x: 93, z: -74 });
      if (this.battery) this.battery.avenue = p.west;
      l.post(l.guns[1], { x: 27, z: -113 });
      l.post(l.foot[0], { x: 49, z: -58 });
      l.house(l.foot[0], { x: 63, z: -56 }, this.houses);
      l.post(l.foot[1], { x: 35, z: -116 });
      this.reserve = l.post(l.foot[2], { x: 2, z: -156 });
      this.contact = 'Guns above the south landing';
    } else {
      l.post(l.guns[0], { x: -22, z: -111 });
      l.post(l.guns[1], { x: 34, z: -120 });
      l.post(l.foot[0], { x: -9, z: -63 });
      l.post(l.foot[1], { x: 30, z: -110 });
      l.house(l.foot[1], p.gate, this.houses);
      l.post(l.foot[2], { x: -31, z: -118 });
      this.reserve = l.post(l.horse[0] ?? l.foot[3], { x: 67, z: -94 });
      this.contact = 'Sea wall and Rosetta Gate';
    }
  }
  taken(mark: OrderMark) {
    if (this.o.index !== 1 || this.chosen) return;
    this.chosen = true;
    const { b, sites: p } = this.o;
    if (!this.malta) {
      if (this.reserve && !this.reserve.retreat) this.reserve.post = mark.index ? p.gate : p.orchard;
      this.contact = mark.index ? 'Reserve moving to the gate' : 'Reserve crossing to the sea wall';
    } else {
      if (!mark.index) {
        if (this.battery) this.battery.retreat = true;
        this.replyAfter = b.time + 27;
        this.contact = 'Signal gun silent · The reserves will be late';
      } else {
        if (this.battery) this.battery.avenue = p.line;
        this.contact = 'Village road open · Watch the headland';
      }
    }
    b.message(this.contact, true);
  }
  update() {
    if (this.advanced || this.chosen || !this.reserve || this.reserve.retreat) return;
    const { b, sites: p } = this.o;
    if (this.malta) {
      if (b.time < 53) return;
      this.reserve.post = p.east;
      this.contact = 'The garrison is coming down the inland road';
    } else {
      if (!this.o.index) return;
      this.reserve.post = p.west;
      this.contact = 'A sortie is heading for the cistern';
    }
    b.message(this.contact, true);
    this.advanced = true;
  }
}

export class Peninsula implements FieldAction {
  readonly batteries = 3;
  readonly reply = 46;
  private exposed: Detachment[] = [];
  private reserve?: Detachment;
  private falling = false;
  private charged = false;
  contact = 'The two hillocks cover the village';
  constructor(private o: FieldOrders) {}
  deploy(l: ForwardLines) {
    for (const [i, p] of [this.o.sites.west, this.o.sites.east].entries()) {
      const foot = l.post(l.foot[i], { x: p.x, z: p.z - 8 });
      if (foot) this.exposed.push(foot);
      l.post(l.guns[i], { x: p.x + 4, z: p.z - 5 });
    }
    l.post(l.foot[2], { x: -23, z: -94 });
    l.post(l.foot[3], { x: 1, z: -146 });
    l.post(l.guns[2], { x: -3, z: -142 });
    this.reserve = l.post(l.horse[0] ?? l.foot[4], { x: 4, z: -178 });
  }
  taken() {
    if (this.falling) return;
    this.falling = true;
    const { sites: p, b } = this.o;
    const cut = b.squads.some((s) => s.men.length >= 5 && !s.routing && dist2(s.at, p.line) < 16 ** 2);
    for (const u of this.exposed)
      if (!u.retreat) {
        if (cut) u.retreat = true;
        else u.post = p.upper;
      }
    this.contact = cut ? 'Their outer line has broken' : 'The hill guards are falling back on the redoubt';
    b.message(this.contact, true);
  }
  update() {
    if (this.charged || !this.o.index || !this.reserve || this.reserve.retreat) return;
    this.charged = true;
    this.reserve.post = this.o.sites.line;
    this.contact = 'The pasha’s reserve is coming down the neck';
    this.o.b.message(this.contact, true);
  }
}
