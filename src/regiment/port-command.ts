import type { FieldAction } from './named-actions';
import type { FieldOrders } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Detachment } from './columns';
import type { Appearance } from './battle';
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
