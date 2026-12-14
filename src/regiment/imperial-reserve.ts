import type { Battle } from './battle';
import type { FieldOrders } from './field-orders';
import { dist2, order, type Point } from './world';
import { inTrial, stageDay } from './road';
import { waterlooDay } from './itinerary';

export type Commitment = {
  sector: number;
  sent: number;
  arrived: number;
  rallied?: number;
  leader?: number;
};
export const positions = ['Hougoumont', 'La Haye Sainte', 'Papelotte'] as const;
const arrivalRadius = 17;
const supportRadius = 29;

// A decision by the commander at Waterloo. Issue regular movement orders.
// The named veterans must reach the post on foot. A detour to the hospital,
// a rout or fresh orders from the player can delay their arrival.
export class ImperialReserve {
  private readonly original = new Set<number>();
  private nextCheck = 0;
  private readonly committed = new Set<number>();
  private stopped = false;
  readonly posts: Point[];
  report?: Commitment;
  constructor(
    private readonly b: Battle,
    orders: FieldOrders,
  ) {
    for (const k of b.c.guard!.groups) for (const id of k.ids) this.original.add(id);
    this.posts = orders.script.posts!.map(([key]) => orders.sites[key]);
  }
  static create(b: Battle, o: FieldOrders) {
    if (b.c.guard?.returnDay && waterlooDay(b.c) === stageDay(b.c) && !inTrial(b.c, 'blackout'))
      return new ImperialReserve(b, o);
  }
  private ready() {
    return this.b.c
      .guard!.groups.map((k) => this.b.squads[k.to!])
      .filter(
        (s) => s && !s.routing && !s.refit && s.men.some((p) => p.hp > 0 && this.original.has(p.man.id)),
      );
  }
  get state() {
    if (!this.report) return this.ready().length ? 'ready' : 'absent';
    if (this.report.rallied !== undefined) return 'held';
    return this.stopped ? 'lost' : 'moving';
  }
  get at() {
    return this.report ? this.posts[this.report.sector] : undefined;
  }
  get goal() {
    return Math.ceil((this.report?.sent ?? 0) / 2);
  }
  send(index: number) {
    const b = this.b,
      at = this.posts[index];
    if (this.report || !Number.isInteger(index) || !at || b.state !== 'fight') return;
    const companies = this.ready();
    if (!companies.length) return;
    const moves = companies.map((s, i) => {
      const pt = { x: at.x + (i - (companies.length - 1) / 2) * 13, z: at.z + 1.5 };
      return { id: s.id, to: order(pt, { ...pt, files: 12, angle: 0 }, undefined, s.men.length, b.map) };
    });
    // Commit together. An unreachable position must not spend the order.
    if (b.moveGroup(moves, false, false, true) !== moves.length) return;
    for (const s of companies) {
      s.kit.reserve = false;
      for (const p of s.men) if (p.hp > 0 && this.original.has(p.man.id)) this.committed.add(p.man.id);
    }
    this.report = { sector: index, sent: this.committed.size, arrived: 0 };
    b.message('Napoleon · Send the Guard to ' + positions[index], true);
    return companies.map((s) => s.id);
  }
  update() {
    const b = this.b,
      r = this.report,
      at = this.at;
    if (!r || !at || r.rallied !== undefined || this.stopped || b.time < this.nextCheck) return;
    this.nextCheck = b.time + 0.25;
    let count = 0,
      alive = 0,
      first = 0;
    for (const k of b.c.guard!.groups) {
      const s = b.squads[k.to!];
      for (const p of s.men) {
        if (p.hp <= 0 || !this.committed.has(p.man.id)) continue;
        alive++;
        if (!s.routing && dist2(p, at) <= arrivalRadius ** 2) {
          count++;
          first ||= p.man.id;
        }
      }
    }
    r.arrived = count;
    if (count < this.goal) {
      if (alive < this.goal) {
        this.stopped = true;
        b.message('The Guard cannot muster at ' + positions[r.sector], true);
      }
      return;
    }
    r.leader = first;
    r.rallied = b.rallySector(at, supportRadius);
    b.message('Vive l’Empereur! · ' + r.rallied + ' formations rallied at ' + positions[r.sector], true);
  }
}

export function validCommitment(record: Commitment | undefined, waterloo: boolean) {
  if (record === undefined) return true;
  if (
    !record ||
    !waterloo ||
    !Number.isInteger(record.sector) ||
    record.sector < 0 ||
    record.sector > 2 ||
    !Number.isInteger(record.sent) ||
    record.sent < 1 ||
    record.sent > 96 ||
    !Number.isInteger(record.arrived) ||
    record.arrived < 0 ||
    record.arrived > record.sent
  )
    return false;
  return record.arrived * 2 < record.sent
    ? record.rallied === undefined && record.leader === undefined
    : Number.isSafeInteger(record.leader) &&
        record.leader! > 0 &&
        Number.isInteger(record.rallied) &&
        record.rallied! >= 0 &&
        record.rallied! <= 40;
}
