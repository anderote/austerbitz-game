import type { FieldAction } from './named-actions';
import type { FieldOrders, OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Detachment } from './columns';
import { Gunboat, Squadron, type Sailing } from './gunboats';
import { dist2 } from './world';

// Follow a fairway outside the abrupt banks. Send the second boat
// through the same bend sixteen seconds behind the first.
function channel(delay: number) {
  const legs: Sailing[] = [
    [0, delay ? -289 : -253, 15],
    [18, -120, -12],
    [29, -98, -54],
    [42, -78, -89],
    [51, -78, -108],
    [61, -96, -139],
    [71, -105, -171],
    [89, -243, -193],
  ];
  for (const leg of legs) leg[0] += delay;
  return legs;
}
export class Nile implements FieldAction {
  readonly batteries = 2;
  readonly reply = 66;
  readonly fleet: Squadron;
  private guns: Detachment[] = [];
  private riders: Detachment[] = [];
  private wheel = false;
  private cleared = 0;
  private covered = false;
  private squadron: Gunboat[];
  contact = 'Shore batteries trained on the flotilla';
  constructor(private o: FieldOrders) {
    this.squadron = [
      new Gunboat('Launch I', false, channel(0), 12),
      new Gunboat('Launch II', false, channel(16), 28),
    ];
    this.fleet = new Squadron(o.b, [
      ...this.squadron,
      new Gunboat('Ottoman gunboat', true, [[0, -116, -103]], 7, 74),
    ]);
    this.fleet.boats[2].yaw = -1.43;
  }
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    for (const [i, site] of [p.orchard, p.upper].entries()) {
      const gun = l.post(l.guns[i], { x: site.x - 3, z: site.z - 4 });
      if (gun) {
        gun.shoreBattery = true;
        this.guns.push(gun);
      }
      l.post(l.foot[i], { x: site.x + 10, z: site.z - 9 });
    }
    l.post(l.foot[2], p.gate);
    for (const [i, u] of l.horse.entries()) {
      this.riders.push(u);
      l.post(u, { x: 24 + i * 22, z: -131 - i * 16 });
    }
  }
  get delay() {
    if (this.o.index !== 2 || this.squadron.every((h) => !h.hull || h.passed)) return;
    return 'Cover the launches · ' + Math.ceil((this.squadron[1].hull ? 105 : 89) - this.o.b.time) + ' s';
  }
  taken(mark: OrderMark) {
    if (!this.o.index) return;
    if (mark.index) {
      for (const u of this.riders) if (!u.retreat) u.retreat = true;
      this.contact = 'Horsemen cut off from the village';
    } else {
      if (this.guns[1]) this.guns[1].retreat = true;
      this.contact = 'The upper battery is silent';
    }
    this.o.b.message(this.contact, true);
  }
  update() {
    const { b, sites: p } = this.o;
    const passed = this.squadron.filter((h) => h.passed).length;
    if (passed > this.cleared) {
      this.cleared = passed;
      this.contact = passed + ' of 2 launches through · ' + passed * 4 + ' supplies on victory';
      b.message(this.contact, true);
    }
    if (!this.covered && this.o.index) {
      this.covered = true;
      if (this.guns[0]) this.guns[0].retreat = true;
    }
    if (
      !this.wheel &&
      (b.time > 26 || b.squads.some((s) => s.men.length && dist2(s.at, p.orchard) < 34 ** 2))
    ) {
      this.wheel = true;
      for (const [i, u] of this.riders.entries())
        if (!u.retreat) u.post = [{ x: 3, z: -26 }, p.line, p.gate][i % 3];
      this.contact = 'Mamluk horse circling inland';
      b.message(this.contact, true);
    }
    if (!this.o.complete && !this.o.failed && this.squadron.every((h) => !h.hull)) {
      this.o.failed = 'Both launches lost · Hold the field';
      b.message(this.o.failed, true);
    }
  }
}
