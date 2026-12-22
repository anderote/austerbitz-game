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
  constructor(private readonly b: Battle, readonly tools = false) {
    // Engineers man the near and far approaches to both crossings. Drawing
    // and movement share these points with the tactical overlay.
    for (const lane of [0, 1]) {
      const x = crossings[b.map][lane * 2];
      const z = brook(x, b.map);
      for (const bank of [0, 1]) {
        const place = b.roads.space({ x: x + (lane ? -3.1 : 3.1), z: z + (bank ? -6 : 6) });
        this.crews.push({ x: place.x, z: place.z, bank, lane, health: 100, guard: -1, attack: 0 });
      }
      const exit = roadGate(b.roads, {x,z:23}, 'rear');
      this.outlets.push(exit);
      const head = b.roads.space({ x, z: -12 });
      const deck = { x, z };
      const from = roadGate(b.roads,{x:x*4,z:b.roads.bounds.front}, 'front');
      const add = (kind: Load, i: number, count: number, gap: number) => {
        const party = new Party(kind, from, [deck, head, exit], i * gap, lane, count);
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
    const foot = this.b.engineering.trestle(0), train = this.b.engineering.trestle(1);
    if (foot?.building || train?.building)
      return 'Foot ' + Math.floor((foot?.completion ?? 1)*100) + '% · Train ' + Math.floor((train?.completion ?? 1)*100) + '%';
    return Math.floor(this.clock) + '/' + passage.seconds + ' s · ' + this.patients + ' wounded safe';
  }
  update(o: FieldOrders, dt: number) {
    const b = this.b;
    for (const p of this.crews) {
      const guard = o.guard(p, 13.8);
      // A company at the bridgehead can replace lost engineers on either bank.
      p.guard = guard >= 0 ? guard : o.guard(o.sites[p.lane ? 'bridge' : 'ford'], 11.4);
      p.attack = o.threat(p, 5.4);
      if (p.attack > 0)
        p.health = Math.max(
          0,
          p.health - dt * Math.min(p.guard >= 0 ? 4 : 15, p.attack * (p.guard >= 0 ? 0.37 : 2.1)),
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
    for (const lane of [0,1]) {
      if(traffic[lane]) b.engineering.work(lane, dt, this.tools);
      if(b.engineering.trestle(lane)?.building) traffic[lane] = false;
    }
    for (const p of this.parties) {
      if (p.settled) continue;
      p.waiting = t < p.delay;
      if (p.waiting) continue;
      p.released = true;
      const prior = p.survivors;
      if (b.ice?.open(p.x, p.z)) p.hit(29);
      const pressure = o.threat(p, 3.6);
      p.distress = pressure > 0;
      if (pressure) p.hit(dt * Math.min(10.5, pressure * 1.24) * (o.guard(p, 12) >= 0 ? 0.28 : 1));
      if (p.cargo !== 'train') this.casualties += prior - p.survivors;
      if (p.strength <= 0) continue;
      p.advance(b.roads, traffic[p.lane] || p.z > -14 ? dt : 0);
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
