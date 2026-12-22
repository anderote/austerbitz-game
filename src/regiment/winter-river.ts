import type { Detachment } from './columns';
import type { FieldOrders } from './field-orders';
import type { FieldAction } from './named-actions';
import type { ForwardLines } from './forward-lines';
import { dist2 } from './world';

// In the game an isolated land force is still fighting. The Dutch
// ships stay neutral throughout, with no boarding attack or prize money.
export class Roadstead implements FieldAction {
  readonly reply = 68;
  private relief?: Detachment;
  private pressed = false;
  contact?: string;
  constructor(private o: FieldOrders) {}
  // Every reinforcement approaches from the mainland, even if fighting
  // continues well after the register is secure.
  assigned() {
    return true;
  }
  reinforce(lines: ForwardLines) {
    const { sites: p } = this.o;
    for (const [i, u] of [...lines.horse, ...lines.foot, ...lines.guns].entries())
      lines.enter(u, i % 2 ? p.rear : p.line, -1, 4 * i);
  }
  deploy(lines: ForwardLines) {
    const { sites: p } = this.o;
    lines.post(lines.foot[0], { x: -134, z: -74 }, { x: -77, z: -67 });
    this.relief = lines.enter(lines.foot[1], p.upper, -1, 3);
    for (const [i, u] of lines.foot.slice(2).entries()) lines.enter(u, { x: -88, z: -81 }, -1, 12 + i * 4);
    for (const [i, u] of lines.horse.entries()) lines.enter(u, { x: -66, z: -32 }, -1, 7 + i * 2);
    this.contact = 'Pickets on the landward dyke';
  }
  update() {
    const { b, index, sites: p } = this.o;
    if (!this.pressed && this.relief && (index >= 2 || b.time > 58)) {
      this.pressed = true;
      if (!this.relief.retreat) {
        this.relief.post = p.rear;
        this.contact = 'The road to the yard';
        b.message('A second party is coming from Old Helder', true);
      }
    }
    if (this.relief?.retreat) this.contact = 'Dyke guard falling back';
  }
}
export class IcePatrol implements FieldAction {
  readonly batteries = 2;
  readonly reply = 75;
  private wing?: Detachment;
  private switched = false;
  contact?: string;
  constructor(private o: FieldOrders) {}
  deploy(lines: ForwardLines) {
    const { sites: p } = this.o;
    for (const [i, u] of lines.guns.entries()) {
      lines.post(u, { x: i ? 42 : -25, z: -157 });
      // The guns on the dyke can sweep the northern sheet.
      u.avenue = p.seat;
    }
    lines.post(lines.foot[0], { x: 6, z: -161 }, p.upper);
    this.wing = lines.post(lines.foot[1], { x: p.seat.x < 0 ? -93 : 110, z: -153 });
    lines.post(lines.foot[2], { x: 43, z: -167 }, { x: 32, z: -149 });
    this.contact = 'Firing across the ice';
  }
  update() {
    const { b, index, sites: p } = this.o;
    if (
      !this.switched &&
      this.wing &&
      !this.wing.retreat &&
      (index > 0 || b.command?.scouts.contacts.some((q) => dist2(q, p.seat) < 26 ** 2 && !q.routing))
    ) {
      this.switched = true;
      this.wing.post = p.seat;
      this.contact = 'Infantry turning the shelf';
      b.message('A column is making for your return route', true);
    }
  }
}
