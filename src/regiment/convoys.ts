import type { FieldOrders } from './field-orders';
import type { Instruction } from './orders-book';
import type { Navigation } from './navigation';
import { Party } from './procession';
import { roadGate } from './carriageways';
import { dist2, type Point } from './world';

// An order reveals who is to collect a party. People awaiting rescue can
// already be seen there. Road traffic first has to reach the rendezvous.
export class Convoys {
  readonly traffic: Party[] = [];
  private readonly columns = new Map<Instruction, Party[]>();
  private readonly incoming = new Map<Party, Point[]>();
  private readonly outgoing = new Set<Party>();
  private clock = 0;
  constructor(private readonly o: FieldOrders) {
    const { script, b, sites } = o;
    const depots: Point[] = [];
    const occupied: Point[] = [];
    const departures: number[] = [];
    for (const [i, s] of script.path.entries()) {
      if (s.action !== 'escort' || script.path[i - 1]?.action === 'intercept') continue;
      const manifest = s.loads!.slice();
      if (s.berths) {
        const [first] = manifest.splice(o.posting, 1);
        manifest.unshift(first);
      }
      const column = manifest.map((cargo, index) => {
        const lane = index % s.at.length;
        const rank = Math.floor(index / s.at.length);
        const station = s.at[lane],
          at = sites[station];
        const mobile =
          cargo === 'train' ||
          (['rear', 'road', 'far'].includes(station) &&
            (cargo === 'sappers' || cargo === 'foot' || cargo === 'guides'));
        // Keep the pick-up clear and spread files along the road shoulder.
        // Several cart teams can wait side-by-side instead of occupying one point.
        const sign = rank % 2 === 0 ? -1 : 1;
        const spot = b.roads.space(
          { x: at.x + (rank ? sign * 4.2 * Math.ceil(rank / 2) : 0), z: at.z + Math.floor(rank / 3) * 3.5 },
          undefined,
          (p) =>
            occupied.every((q) => dist2(p, q) > 3.1 ** 2) &&
            Math.abs(p.x) < b.roads.bounds.right - 1 &&
            p.z >= b.roads.bounds.front &&
            p.z <= b.roads.bounds.rear,
        );
        occupied.push(spot);
        const gate = mobile
          ? roadGate(b.roads, at, s.berths || station === 'rear' ? 'rear' : station === 'far' ? 'front' : undefined)
          : spot;
        const party = new Party(
          cargo,
          gate,
          mobile ? [spot] : this.stops(s, cargo),
          rank * (cargo === 'train' ? 2.2 : 2.6),
          lane,
        );
        this.traffic.push(party);
        if (mobile) {
          let queue = depots.findIndex((p) => dist2(p, gate) < 5 ** 2);
          if (queue < 0) {
            queue = depots.push(gate) - 1;
            departures.push(0);
          }
          party.departure = departures[queue];
          departures[queue] += cargo === 'foot' ? 4.1 : 2.8;
          party.approaching = true;
          party.visible = party.departure === 0;
          this.incoming.set(party, this.stops(s, cargo));
        } else party.visible = true;
        return party;
      });
      this.columns.set(s, column);
    }
  }
  private stops(s: Instruction, cargo?: Party['cargo']) {
    const sites = this.o.sites;
    const berth = cargo && s.berths?.[cargo];
    if (berth) return [sites[berth]];
    return s.via ? [sites[s.via], sites[s.to!]] : [sites[s.to!]];
  }
  activate(s: Instruction) {
    if (s.action === 'intercept') {
      const at = this.o.sites[s.at[0]];
      const carts = [0, 4.8, 9.6].map((delay) => {
        const p = new Party('train', at, this.stops(s), delay);
        p.speed = 1.85;
        return p;
      });
      this.traffic.push(...carts);
      return carts;
    }
    return this.columns.get(s) ?? [];
  }
  // The captured lead team turns at its current wheel marks. The remaining
  // wagons keep moving away and leave by the far gate.
  intercept(carts: Party[], s?: Instruction) {
    for (const [i, p] of carts.entries()) {
      if (s?.action === 'escort' && !i) {
        p.redirect(this.stops(s));
        p.released = false;
        p.waiting = true;
        p.visible = true;
        p.speed = 3.65;
        this.columns.set(s, [p]);
      } else if (!p.settled && p.released) this.outgoing.add(p);
    }
  }
  leave(p: Party, nav: Navigation) {
    p.delivered = true;
    const edge = roadGate(nav, p);
    if (dist2(edge, p) < 2 ** 2) return;
    p.redirect([edge]);
    p.visible = true;
    this.outgoing.add(p);
  }
  // Preserve precedence in a column after a slow bridge or a stop at a
  // rendezvous. Never wait for an oncoming cart or a team parked off-road.
  spaceFor(p: Party, dt: number) {
    if (p.cargo !== 'train') return dt;
    dt*=this.o.b.duty?.air.haul(p)??1;
    const dx = Math.sin(p.angle),
      dz = -Math.cos(p.angle);
    let gap = Infinity;
    for (const q of this.traffic) {
      if (q === p) break;
      if (
        q.cargo !== 'train' ||
        !q.present ||
        q.approaching !== p.approaching ||
        (!q.approaching && q.waiting && !q.delivered)
      )
        continue;
      const x = q.x - p.x,
        z = q.z - p.z;
      if (x * x + z * z > 100 || Math.abs(x * dz - z * dx) > 2.65 || Math.cos(p.angle - q.angle) < 0.38)
        continue;
      const d = x * dx + z * dz;
      if (d >= 0) gap = Math.min(gap, d);
    }
    return Math.min(dt, Math.max(0, (gap - 6.4) / p.speed));
  }
  step(dt: number, nav: Navigation) {
    this.clock += dt;
    for (const [p, stops] of this.incoming) {
      if (p.departure > this.clock) continue;
      const step = this.spaceFor(p, Math.min(dt, this.clock - p.departure));
      if (!p.visible && !step) continue;
      p.visible = true;
      p.advance(nav, step);
      if (!p.done) continue;
      p.approaching = false;
      this.incoming.delete(p);
      p.redirect(stops);
    }
    for (const p of this.outgoing) {
      p.advance(nav, this.spaceFor(p, dt));
      if (p.done || p.strength <= 0) this.outgoing.delete(p);
    }
  }
}
