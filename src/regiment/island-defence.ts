import type { FieldAction } from './named-actions';
import type { Detachment } from './columns';
import type { FieldOrders, OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Feature } from './geography';
import { dist2, type Point } from './world';

// Five short actions between the landings and the fleet sailing for Egypt.
// Retask the original militia in place as news reaches the next post.
export class IslandDefence implements FieldAction {
  readonly batteries = 2;
  readonly houses: Feature[] = [];
  readonly reply: number;
  replyAfter?: number;
  contact?: string;
  private detachments = new Set<Detachment>();
  private militia: Detachment[] = [];
  private reserve?: Detachment;
  private guns: Detachment[] = [];
  private moved = false;
  private disposed = false;
  private kind: FieldOrders['script']['engagement'];
  constructor(private o: FieldOrders) {
    this.kind = o.script.engagement;
    this.reply = this.kind === 'island' ? 65 : this.kind === 'council' ? 48 : 52;
  }
  assigned(u: Detachment) {
    return this.detachments.has(u);
  }
  deploy(l: ForwardLines) {
    const { sites: p } = this.o;
    const foot = (n: number, x: number, z: number, goal?: Point) => {
      const u = l.post(l.foot[n], { x, z }, goal);
      if (u) this.detachments.add(u);
      return u;
    };
    const defend = (n: number, x: number, z: number) => {
      const u = foot(n, x, z);
      if (u) this.militia.push(u);
      return u;
    };
    const gun = (n: number, x: number, z: number, aim: Point) => {
      const u = l.post(l.guns[n], { x, z });
      if (u) {
        u.avenue = aim;
        this.guns.push(u);
      }
    };
    switch (this.kind) {
      case 'standards':
        gun(0, -47, -54, p.gate);
        gun(1, -30, -114, p.orchard);
        defend(0, -52, -57);
        defend(1, -35, -119);
        this.reserve = foot(2, 10, -88);
        l.house(l.foot[2], { x: 4, z: -59 }, this.houses);
        this.contact = 'Both batteries are manned';
        break;
      case 'beacons':
        gun(0, -103, -85, p.west);
        gun(1, -77, -114, p.orchard);
        foot(0, -101, -89);
        defend(1, 6, -107);
        defend(2, 33, -88);
        this.reserve = foot(3, -18, -143);
        this.contact = 'The militia hold the line across the ridge';
        break;
      case 'council':
        for (const [i, u] of l.foot.entries()) {
          const post = i % 2 ? p.orchard : p.east;
          const forward = i < 2;
          foot(i, forward ? post.x : ((i % 3) - 1) * 41, forward ? -87 : -119 - Math.floor(i / 3) * 12);
          if (forward) l.house(u, { x: post.x + 8, z: -84 }, this.houses, 12);
        }
        for (const [i, u] of l.horse.entries()) {
          this.detachments.add(u);
          l.post(u, { x: 39 - i * 15, z: -153 });
        }
        gun(0, -37, -83, p.orchard);
        gun(1, 16, -83, p.east);
        this.contact = 'The council is waiting under a white flag';
        break;
      case 'island':
        gun(0, -9, -77, p.line);
        gun(1, 1, -91, p.road);
        defend(0, -4, -77);
        defend(1, 27, -97);
        l.house(l.foot[1], { x: 42, z: -111 }, this.houses);
        this.reserve = foot(2, -3, -124);
        this.contact = 'The fort commands a single approach';
        break;
      case 'capitulation':
        gun(0, 1, -92, p.road);
        defend(0, -43, -99);
        defend(1, 39, -101);
        l.house(l.foot[0], p.orchard, this.houses, 10);
        l.house(l.foot[1], p.gate, this.houses, 10);
        this.reserve = foot(2, -1, -126);
        this.contact = 'Pickets across the aqueduct road';
    }
  }
  private message(s: string) {
    this.contact = s;
    this.o.b.message(s, true);
  }
  private march(u: Detachment | undefined, at: Point) {
    if (u && !u.retreat) {
      u.post = at;
      u.approach = at.x;
      u.axis = undefined;
    }
  }
  taken(mark: OrderMark) {
    const { sites: p, b } = this.o;
    if (this.kind === 'standards') {
      const guard = this.militia[mark.index];
      if (guard) guard.retreat = true;
      const gun = this.guns[mark.index];
      if (gun) gun.retreat = true;
      if (!this.moved) {
        this.march(this.reserve, p.crest);
        this.message('The reserve is moving to save the standards');
        this.moved = true;
      }
    }
    if (this.kind === 'beacons' && !this.disposed) {
      this.disposed = true;
      const cut = b.squads.some(
        (s) => s.men.length >= 5 && !s.routing && !s.fleeing && dist2(s.at, p.east) < 15 ** 2,
      );
      const gun = this.guns[mark.index];
      if (gun) gun.retreat = true;
      if (cut) {
        for (const u of this.militia) u.retreat = true;
        this.replyAfter = b.time + 36;
        this.message('Naxxar road cut · The militia are scattering');
      } else {
        this.march(this.reserve, p.crest);
        this.message('The Naxxar road is open · Fresh militia on the ridge');
      }
    }
    if (this.kind === 'island' && !this.disposed) {
      this.disposed = true;
      this.march(this.reserve, mark.index ? p.east : p.west);
      this.march(this.militia[0], p.line);
      this.message('A sortie from the fort · Watch the causeway');
    }
  }
  terms(agreed: boolean) {
    if (agreed) {
      this.contact = 'The garrison is standing down';
      return;
    }
    if (this.kind !== 'council') return;
    this.contact = 'The garrison holds the gates';
    this.replyAfter = this.o.b.time + 35;
    for (const u of this.detachments) if (!u.cavalry) this.march(u, this.o.sites.seat);
  }
  update() {
    if (!this.o.index || this.moved) return;
    if (this.kind === 'capitulation') {
      this.moved = true;
      this.march(this.reserve, this.o.sites.road);
      this.message('The garrison is coming down the water road');
    }
  }
}
