import type { Detachment } from './columns';
import type { FieldOrders, OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import { dist2 } from './world';

export interface FieldAction {
  deploy(lines: ForwardLines): void;
  contact?: string;
  taken?(mark: OrderMark): void;
  update(): void;
}

export function fieldAction(o: FieldOrders): FieldAction | undefined {
  switch (o.script.engagement) {
    case 'enfilade':
      return new Adda(o);
  }
}

class Adda implements FieldAction {
  private battery: Detachment[] = [];
  private screen?: Detachment;
  private reserve?: Detachment;
  private released = false;
  private turned = false;
  contact?: string;
  constructor(private o: FieldOrders) {}
  deploy(lines: ForwardLines) {
    const { sites: p } = this.o;
    const battery = (this.battery = lines.guns);
    for (const [i, u] of battery.entries()) {
      lines.post(u, { x: i === 0 ? 0 : i % 2 ? -18 : 18, z: i === 0 ? -67 : -70 });
      u.avenue = p.span;
    }
    lines.post(lines.foot[0], { x: 3, z: -56 });
    this.screen = lines.post(lines.foot[1], { x: -23, z: -77 });
    this.reserve = lines.post(lines.foot[2], { x: 16, z: -119 });
    if (battery.length) this.contact = 'Battery covering the Adda';
  }
  taken(m: OrderMark) {
    if (this.o.index !== 0) return;
    if (!m.index) this.turn();
    this.commit();
  }
  private turn() {
    if (this.turned) return;
    this.turned = true;
    const { b, sites: p } = this.o;
    if (this.screen && !this.screen.retreat) this.screen.post = p.ford;
    for (const u of this.battery) {
      // Slew the guns towards the new threat. The crews keep their
      // existing reload and must finish turning before the next salvo.
      u.avenue = undefined;
      if (!u.retreat) u.post = { x: u.approach - 18, z: -71 };
    }
    if (this.battery.some((u) => !u.retreat && u.size > u.lost)) {
      this.contact = 'Guns turning upstream';
      b.message('The upstream ford is turned · Cross the bridge now', true);
    } else {
      this.contact = 'The screen is turning upstream';
      b.message('Austrian infantry leaving the bridge to meet the flank');
    }
  }
  private commit() {
    if (this.released) return;
    this.released = true;
    const { b, sites } = this.o;
    if (this.reserve && !this.reserve.retreat) {
      this.reserve.post = sites.far;
      b.message('A counterattack is coming down the causeway', true);
    }
  }
  update() {
    const { b, sites: p } = this.o;
    if (
      !this.turned &&
      b.squads.some(
        (s) =>
          !s.routing &&
          s.at.z <= p.ford.z + 5 &&
          dist2(s.at, p.ford) < 17 ** 2 &&
          s.men.some((m) => m.hp > 0 && m.z <= p.ford.z + 3),
      )
    )
      this.turn();
    if (!this.released && (b.time > 79 || this.o.index > 0 || this.battery.some((u) => u.lost)))
      this.commit();
    if (this.contact && this.battery.length && this.battery.every((u) => u.retreat || u.lost >= u.size))
      this.contact = undefined;
    if (this.o.index >= 2 && this.screen) this.screen.post = undefined;
  }
}
