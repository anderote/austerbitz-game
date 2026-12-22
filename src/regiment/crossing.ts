import { roadGate } from './carriageways';
import { passage } from './passage';
import type { Battle } from './battle';
import { Party } from './procession';
import { brook, clamp, crossings, dist2, type Point } from './world';
import type { Load } from './orders-book';
import type { FieldOrders } from './field-orders';

export type Crew = Point & { bank: number; lane: number; health: number; guard: number; attack: number };
export class Crossing {
  readonly crews: Crew[] = [];
  readonly parties: Party[] = [];
  readonly outlets: Point[] = [];
  clock = 0;
  casualties = 0;
  rescued = 0;
  patients = 0;
  carts = 0;
  lit = false;
  private start = 0;
  private bell = 0;
  private crack = 0;
  private next = 0;
  private screens = [false, false];
  constructor(
    private readonly b: Battle,
    readonly tools = false,
  ) {
    // Engineers man the near and far approaches to both crossings. Drawing
    // and movement share these points with the tactical overlay.
    for (const lane of [0, 1]) {
      const x = crossings[b.map][lane * 2];
      const z = brook(x, b.map);
      for (const bank of [0, 1]) {
        const place = b.roads.space({ x: x + (lane ? -3.1 : 3.1), z: z + (bank ? -6 : 6) });
        this.crews.push({ x: place.x, z: place.z, bank, lane, health: 100, guard: -1, attack: 0 });
      }
      const exit = roadGate(b.roads, { x, z: 23 }, 'rear');
      this.outlets.push(exit);
      // Approach the appropriate bridge on its own road even when the
      // breaking ice severs a segment of the road graph. Do not aim for
      // a second stop inside the old bastion on the home bank.
      const approach = b.roads.space({ x, z: z - 19 });
      const deck = { x, z };
      const from = roadGate(b.roads, { x: x * 4, z: b.roads.bounds.front }, 'front');
      const add = (kind: Load, i: number, count: number, gap: number) => {
        const party = new Party(kind, from, [approach, deck, exit], i * gap, lane, count);
        party.speed = lane ? 3.85 : 4.45;
        this.parties.push(party);
      };
      if (lane === 0) {
        // Forty files of sixty. The wounded travel between the wagons.
        for (let i = 0; i < 40; i++) add('foot', i, 60, 2.55);
      } else {
        for (let i = 0; i < 48; i++) add(i % 2 === 0 ? 'train' : 'wounded', i, 0, 2.02);
      }
    }
  }
  get both() {
    return this.crews.every((p) => p.health > 0);
  }
  get finished() {
    return this.clock >= passage.seconds && this.parties.every((p) => p.settled);
  }
  get kept() {
    return this.rescued >= passage.foot && this.carts >= passage.wagons;
  }
  get open() {
    return this.crews.every((p) => p.guard >= 0 || p.health > 25);
  }
  get status() {
    if (!this.lit) return 'Man both bridges';
    const broken = this.crews.find((p) => !p.health);
    if (broken)
      return (
        'Help the ' +
        (broken.lane ? 'wagon' : 'foot') +
        ' bridge · ' +
        (broken.bank ? 'Far' : 'Near') +
        ' bank'
      );
    const foot = this.b.engineering.trestle(0),
      train = this.b.engineering.trestle(1);
    if (foot?.building || train?.building)
      return (
        'Foot ' +
        Math.floor((foot?.completion ?? 1) * 100) +
        '% · Train ' +
        Math.floor((train?.completion ?? 1) * 100) +
        '%'
      );
    let lead = Infinity;
    let left = 0;
    for (const p of this.parties) {
      if (p.settled) continue;
      left++;
      if (p.released) lead = Math.min(lead, this.crews[p.lane * 2 + 1].z - p.z);
    }
    const hold = Math.ceil(passage.seconds - this.clock);
    const traffic =
      Number.isFinite(lead) && lead > 5 && !this.rescued && !this.carts
        ? 'Column ' + Math.ceil(lead) + ' m away'
        : left + (left === 1 ? ' party left' : ' parties left');
    return hold ? 'Hold ' + hold + ' s · ' + traffic : traffic + ' · ' + this.patients + ' wounded safe';
  }
  update(o: FieldOrders, dt: number) {
    const b = this.b;
    for (const p of this.crews) {
      const guard = o.guard(p, 13.8);
      // A company at the bridgehead can replace lost engineers on either bank.
      p.guard = guard >= 0 ? guard : o.guard(o.sites[p.lane ? 'bridge' : 'ford'], 11.4);
      p.attack = o.threat(p, 5.4);
      // A covering line can keep isolated attackers off the work party.
      // Count real files on this bank, including neighboring French wings.
      let hands = 0;
      if (p.guard >= 0 && p.attack)
        for (const m of b.friends.near(p, 10)) {
          if (m.hp > 0 && !m.fled && dist2(m, p) <= 100 && ++hands === 32) break;
        }
      const pressure = Math.max(0, p.attack - Math.floor(hands / 2));
      if (pressure > 0)
        p.health = Math.max(
          0,
          p.health - dt * Math.min(p.guard >= 0 ? 4 : 15, pressure * (p.guard >= 0 ? 0.37 : 2.1)),
        );
      else if (p.guard >= 0) p.health = Math.min(100, p.health + dt * (this.tools ? 15 : 9));
    }
    if (!this.lit) {
      this.lit = this.crews.every((p) => p.guard >= 0);
      if (!this.lit) return;
      this.start = b.time;
      b.message('Both engineer parties are laying trestles', true);
    }
    if (this.both) this.clock = Math.min(passage.seconds, this.clock + dt);
    const t = b.time - this.start;
    if (t > this.next && this.bell < 6) {
      const side = this.bell % 2 ? 1 : -1;
      const at = b.roads.space({ x: side * (this.bell % 3 === 0 ? 53 : 64), z: -44 - (this.bell % 3) * 5 });
      o.rising(at, 25 + this.bell * 9, side * 33);
      this.next = t + 15;
      if (++this.bell === 1) b.message('The dead are coming out of the birches', true);
    }
    // Staggered ice losses cut the head of one route at a time. Cut both
    // navigation fields and let the other bank continue at full speed.
    if (t > 22 + this.crack * 15 && this.crack < 6) {
      const lake = b.ice?.sheets[this.crack % 2];
      if (lake)
        b.crackAt(
          { x: lake.x + Math.floor(this.crack / 2) * 3.4 - 3.4, z: lake.z + 1.6 * (this.crack % 2) - 0.7 },
          3.1,
        );
      if (++this.crack === 1) b.message('The ice road is splitting. Keep the crews alive.', true);
    }
    const traffic = [true, true];
    for (const p of this.crews) if (!p.health) traffic[p.lane] = false;
    for (const lane of [0, 1]) {
      if (traffic[lane]) b.engineering.work(lane, dt, this.tools);
      if (b.engineering.trestle(lane)?.building) traffic[lane] = false;
      // The inner regiments of the supporting corps pass over the new
      // decks on foot. Their outer neighbors must continue to guard the
      // flanks. The isolated challenge brings no such support.
      if (traffic[lane] && !this.screens[lane]) {
        this.screens[lane] = true;
        const side = lane ? 1 : -1;
        const wing = b.wings.find((w) => w.independent && !w.truce && b.plan.wings[w.id] * side > 0);
        if (wing && wing.assign({ x: side * 43, z: -49 }, b.roads))
          b.message(wing.name + ' is moving to cover the ' + (lane ? 'wagon' : 'foot') + ' crossing');
      }
    }
    // The roads are open well before the decks. Let the head of each
    // column advance to its own bank and form a queue when work stops.
    // The next team stays off the map until its wheel track is clear.
    let ahead: Party | undefined;
    for (const p of this.parties) {
      if (p.settled) continue;
      if (ahead?.lane !== p.lane) ahead = undefined;
      const interval = p.lane ? 6.4 : 10.4;
      const gap = ahead ? Math.sqrt(dist2(ahead, p)) : Infinity;
      p.waiting = !p.released && (t < p.delay || gap < interval);
      if (p.waiting) continue;
      let step = Math.min(dt, Math.max(0, gap - interval) / p.speed);
      const bank = this.crews[p.lane * 2 + 1];
      if (!traffic[p.lane] && p.z <= bank.z) {
        step = Math.min(step, Math.max(0, bank.z - 2 - p.z) / p.speed);
      }
      p.released = true;
      ahead = p;
      const prior = p.survivors;
      if (b.ice?.open(p.x, p.z)) p.hit(29);
      const pressure = o.threat(p, 3.6);
      p.distress = pressure > 0;
      if (pressure) {
        // A company on the far bank screens passing files, from our
        // regiment or an adjacent corps. Soldiers routed off the road
        // cannot lend protection from the other side of the river.
        let screened = o.guard(p, 12) >= 0;
        if (!screened) {
          let guards = 0;
          for (const a of b.friends.near(p, 12)) {
            if (a.wing && !a.wing.routingOut && a.hp > 0 && !a.fled && dist2(a, p) <= 144 && ++guards >= 5) {
              screened = true;
              break;
            }
          }
        }
        // A formed party of sixty marchers loses its outer files
        // first. Once halted or broken, it is as exposed as the train.
        const formed = p.cargo === 'foot' && p.moving && p.survivors >= 24;
        p.hit(dt * Math.min(formed ? 7 : 10.5, pressure * (formed ? 0.82 : 1.24)) * (screened ? 0.28 : 1));
      }
      if (p.cargo !== 'train') this.casualties += prior - p.survivors;
      if (p.strength <= 0) continue;
      p.advance(b.roads, step);
      if (p.done) {
        if (p.cargo === 'foot') this.rescued += p.survivors;
        if (p.cargo === 'train') this.carts++;
        if (p.cargo === 'wounded') this.patients += p.survivors;
      }
    }
  }
  get ratio() {
    const finished = this.parties.reduce((q, p) => q + Number(p.settled), 0);
    return clamp(
      Math.min(1, this.clock / passage.seconds) * 0.45 + (0.55 * finished) / this.parties.length,
      0,
      1,
    );
  }
  atRisk(at: Point) {
    return this.crews.some((q) => dist2(at, q) < 256 && (q.attack || q.health < 40));
  }
}
