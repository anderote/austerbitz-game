import type { FieldAction } from './named-actions';
import type { FieldOrders } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Detachment } from './columns';
import type { Appearance } from './battle';
import { country } from './geography';
import { relieve } from './night-watch';
import { Gunboat, Squadron } from './gunboats';
import { bankWidth, crossings } from './world';

export class Withdrawal implements FieldAction {
  readonly reply = 76;
  readonly fleet: Squadron;
  private sleepers: Appearance[] = [];
  private sentries: Detachment[] = [];
  private alarm = false;
  contact = 'Darkness · Guns silent in the city';
  constructor(private o: FieldOrders) {
    const vessel = new Gunboat('British launch', true, [[0, -92, -111]], Infinity, 75);
    vessel.yaw = -0.43;
    this.fleet = new Squadron(o.b, [vessel]);
  }
  deploy(l: ForwardLines) {
    const { b, sites: p } = this.o;
    // The hospital and heavy train have already withdrawn. Field pieces
    // left to mask the withdrawal can be used or spiked by a fresh crew.
    for (const x of [-7, 12]) {
      const at = b.roads.space({ x, z: -143 });
      b.guns.pieces.push({ x: at.x, z: at.z, face: 0, arm: 'six', spiked: false, working: 0 });
    }
    b.guns.revision++;
    for (const [i, u] of l.foot.entries()) {
      this.sentries.push(u);
      for (const a of l.ranks.get(u)!)
        a.troop!.watch = { berth: -1, anchor: a.x, reach: 0, pace: 0, facing: 0, rise: 96 };
      l.post(u, { x: [-38, 18, 57, -75][i % 4], z: -225 - (i % 3) * 9 });
    }
    // Reserves use the roads. The gate watch is physically present in
    // the city even if the withdrawal goes unnoticed.
    for (const u of [...l.guns, ...l.horse]) {
      l.enter(u, p.line, 0, 98);
      this.sleepers.push(...l.ranks.get(u)!);
    }
  }
  assigned(u: Detachment) {
    return this.sentries.includes(u);
  }
  get delay() {
    const { b, marks, posting, index } = this.o;
    if (index !== 1) return;
    const span = b.engineering.spans.get(crossings[b.map][posting]);
    if (!span || span.building) return;
    const unit = b.squads[marks[0]?.guard];
    if (!unit) return 'Bring the guard across';
    // Wait for the body of the column to clear the planks. Isolated
    // stragglers may still come round by the other bridge or the ford.
    const bank = span.z + bankWidth[b.map] + 1;
    const across = unit.men.filter((p) => p.z >= bank).length;
    if (across < unit.men.length * 0.9) return 'Clear the bridge · ' + across + '/' + unit.men.length;
  }
  secured(stage: number) {
    if (stage !== 1) return;
    const { b, posting } = this.o;
    if (b.engineering.dropSpan(crossings[b.map][posting])) {
      b.message(this.o.post + ' cut · Stragglers can still use the ford', true);
    }
  }
  update() {
    if (this.alarm) return;
    const { b, sites: p } = this.o;
    const fired = b.squads.some((s) => s.shots > 0);
    const discovered =
      b.squads.some((s) => s.men.length && s.at.z < -168) || this.sentries.some((u) => u.lost > 0);
    if (!fired && !discovered && b.time < 96) return;
    this.alarm = true;
    relieve(b);
    this.fleet.boats[0].reload = b.time + 2;
    for (const [i, u] of this.sentries.entries()) u.post = i % 2 ? p.line : p.seat;
    b.callUp(this.sleepers, 2.8);
    b.message(
      (this.contact = fired
        ? 'Gunfire · The garrison is coming out'
        : 'The garrison has spotted the withdrawal'),
      true,
    );
  }
}

export class Embarkation implements FieldAction {
  readonly fleet: Squadron;
  contact = 'Talks at the city wall';
  private battery: Detachment[] = [];
  constructor(private o: FieldOrders) {
    const { b, sites: p } = o;
    const berths = o.script.path.find((t) => t.berths)!.berths!;
    const boats = Object.entries(berths).map(([cargo, key]) => {
      const at = p[key];
      const boat = new Gunboat(
        cargo === 'flag' ? 'Colours boat' : cargo === 'wounded' ? 'Hospital boat' : 'Baggage boat',
        false,
        [[0, country(b.map)!.coast!.side(at.x)!.at(at.z, 12), at.z]],
        Infinity,
        0,
        true,
      );
      boat.yaw = Math.PI;
      boat.berth = cargo as import('./orders-book').Load;
      return boat;
    });
    this.fleet = new Squadron(b, boats);
  }
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    this.battery = l.guns;
    for (const [i, u] of l.guns.entries()) {
      l.post(u, { x: i % 2 ? -57 : -79, z: i % 2 ? -136 : -155 });
      u.shoreBattery = true;
    }
    for (const [i, u] of l.foot.entries())
      l.post(u, { x: [-51, 10, 44, -15][i % 4], z: -165 - 10 * Math.floor(i / 4) });
    for (const u of l.horse) l.enter(u, p.east, 0, 45);
  }
  terms(agreed: boolean) {
    this.contact = agreed
      ? 'Passage guaranteed · The port is open'
      : 'Cover the launches · Battery on the left';
  }
  embark(p: import('./procession').Party) {
    const { b } = this.o;
    const h = this.fleet.boats.find((v) => v.berth === p.cargo)!;
    p.aboard = h;
    if (!h.hull) {
      p.hit(100);
      return;
    }
    h.boarding = { at: b.time, from: { x: p.x, z: p.z } };
    h.course.push([b.time + 4, h.x, h.z], [b.time + 26, b.roads.bounds.left - 8, h.z]);
    b.message(h.name + ' casting off', true);
  }
  update() {
    if (this.o.pact !== false) return;
    const target =
      this.fleet.boats.find((v) => v.hull && v.boarding && !v.passed) ??
      this.fleet.boats.find((v) => v.hull && !v.passed);
    if (target) for (const u of this.battery) u.avenue = target;
  }
}
