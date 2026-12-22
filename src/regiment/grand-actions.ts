import type { FieldAction, FieldSignal } from './named-actions';
import type { FieldOrders, OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Detachment } from './columns';
import type { Squad } from './battle';
import { mounted } from './units';
import { dist2, type Point } from './world';

// Signals use existing troops. Another order, a rout or a broken road
// can change who reaches the objective, even after the signal has gone.
abstract class GrandAction {
  signal?: FieldSignal;
  contact?: string;
  protected used = false;
  constructor(protected o: FieldOrders) {}
  protected help(where: Point) {
    const { b } = this.o;
    return b.wings
      .filter((w) => w.independent && !w.truce && w.men.length >= 8)
      .sort((a, c) => dist2(a.at, where) - dist2(c.at, where))[0];
  }
  protected dispatch(index: number, target: Point) {
    if (!this.available(index)) return;
    const w = this.help(target);
    if (!w || !w.assign(target, this.o.b.roads)) return;
    this.sent(w.name, index);
    return target;
  }
  protected available(i: number) {
    return (
      !this.used &&
      !!this.signal?.options[i] &&
      this.o.b.state === 'fight' &&
      !this.o.complete &&
      !this.o.failed
    );
  }
  protected sent(name: string, i: number) {
    this.o.b.message(name + ' · ' + this.signal!.options[i][0], true);
    this.signal = undefined;
    this.used = true;
  }
}

export class Jena extends GrandAction implements FieldAction {
  // Rüchel arrives after Hohenlohe has fought alone. A prompt advance
  // can occupy the hollow before the first relief column is sent.
  readonly reply = 122;
  unguarded(post: Point) {
    return dist2(post, this.o.sites.upper) < 1 && this.o.b.time < 92;
  }
  private centre?: Detachment;
  private right?: Detachment;
  private lines: Detachment[] = [];
  private pressure = false;
  private open = false;
  assigned(u: Detachment) {
    return u.cavalry;
  }
  deploy(l: ForwardLines) {
    const { sites: p } = this.o;
    // Tauentzien defends the approaches. Hohenlohe forms beyond the
    // village instead of occupying its houses, leaving the lanes open.
    this.centre = l.post(l.foot[0], p.line);
    this.right = l.post(l.foot[1], p.gate);
    for (const [i, u] of l.foot.slice(2, 5).entries()) {
      this.lines.push(u);
      l.post(u, { x: [-88, -16, 87][i], z: -171 - i * 3 });
    }
    for (const [i, u] of l.horse.entries()) l.enter(u, i ? p.west : p.east, i ? -1 : 1, i ? 63 : 39);
    for (const [i, u] of l.guns.entries()) l.post(u, { x: i % 2 ? 43 : -38, z: -118 - (i >> 1) * 23 });
    this.contact = 'Tauentzien · Dornberg';
  }
  command(i: number) {
    return this.dispatch(i, i ? this.o.sites.gate : this.o.sites.orchard);
  }
  taken(m: OrderMark) {
    if (this.o.index !== 0) return;
    const { b, sites: p } = this.o;
    // The supporting infantry can file up behind a captured shoulder.
    // Keep the main axis clear for the player's guns.
    const position = { x: p.upper.x + (m.index ? 35 : -35), z: p.upper.z + 26 };
    this.help(m)?.assign(position, b.roads);
    // A first success fixes the surviving guard on the other road.
    // Closewitz taken early also sends the isolated right back to the mill.
    if (m.index && this.right && !this.right.retreat) this.right.post = p.crest;
    if (!this.pressure) {
      this.pressure = true;
      if (this.centre && !this.centre.retreat) this.centre.post = m.index ? p.west : p.east;
      this.contact = m.index
        ? 'Prussian left falling back to the mill'
        : 'Dornberg guard moving to Closewitz';
    }
  }
  update() {
    const { sites: p, b, index } = this.o;
    if (!this.used && !this.open && b.time >= 9 && this.help(p.line)) {
      this.signal ??= {
        title: 'Direct the supporting wing',
        options: [
          ['Isserstedt', 'Send the nearest free wing around the wood to the Prussian right.'],
          ['Rödigen', 'Reinforce the Closewitz approach before Holtzendorff can unite his scattered troops.'],
        ],
      };
    }
    if (this.open || !(index || (b.weather.mist < 0.45 && b.time > 46))) return;
    this.open = true;
    this.signal = undefined;
    const stations = [p.orchard, { x: p.upper.x, z: p.upper.z - 31 }, p.crest];
    for (const [i, u] of this.lines.entries()) if (!u.retreat) u.post = stations[i];
    this.contact = 'Prussian line across the plateau';
    b.message('Hohenlohe has formed beyond the village · The houses are open', true);
  }
}

export class Eylau extends GrandAction implements FieldAction {
  private force: Detachment[] = [];
  private storm = false;
  private east = false;
  private west = false;
  private relief = false;
  private riders: Squad[] = [];
  private rallied = false;
  private target?: Point;
  assigned(u: Detachment) {
    return u.cavalry;
  }
  deploy(l: ForwardLines) {
    const { sites: p } = this.o;
    for (const [i, u] of l.guns.entries()) l.post(u, { x: i % 2 ? 22 : -24, z: -110 - (i >> 1) * 14 });
    // The grenadiers wait under their guns. The Prussian detachment
    // enters by the Althof road and marches across the Russian rear.
    for (const [i, u] of l.foot.slice(0, 3).entries()) {
      l.post(u, { x: (i - 1) * 34, z: -129 });
      this.force.push(u);
    }
    for (const [i, u] of l.foot.slice(3, 5).entries()) {
      this.relief = true;
      u.rival = 'Prussian';
      l.enter(u, { x: p.gate.x - i * 31, z: p.gate.z + 22 }, -1, 137 + i * 6);
    }
    for (const [i, u] of l.horse.entries()) l.enter(u, i ? p.east : p.west, i ? 1 : -1, 64 + i * 14);
    this.contact = 'Russian guns above the basin';
  }
  private horse() {
    const { b } = this.o;
    return b.squads.filter(
      (s) =>
        b.onField(s.id) &&
        s.men.length &&
        !s.fleeing &&
        !s.routing &&
        !s.refit &&
        mounted(b.c.companies[s.id].arm),
    );
  }
  command(i: number) {
    if (!this.available(i)) return;
    const { b, sites: p } = this.o,
      target = i ? p.upper : p.drum;
    const list = this.horse();
    // An actual charge against a formed target, or a ride to its
    // anticipated position if the squall still conceals the column.
    const targets = b.mobs
      .filter((m) => m.health > 0 && m.troop && !m.troop.unit.retreat && dist2(m, target) < 36 ** 2)
      .sort((a, c) => dist2(a, target) - dist2(c, target));
    const chosen = targets.filter((m) => (i ? m.troop?.role === 'crew' : this.force.includes(m.troop!.unit)));
    const focus = chosen.length ? chosen : targets;
    for (const [k, s] of list.entries()) {
      const enemy = focus[Math.floor((k * focus.length) / list.length)];
      const x = target.x + 12 * (k - (list.length - 1) * 0.5);
      if ((enemy && b.mark(s.id, enemy)) || b.move(s.id, { ...target, x, files: 8, angle: 0 }))
        this.riders.push(s);
    }
    if (!this.riders.length) return;
    this.sent('Murat', i);
    this.target = target;
    return target;
  }
  update() {
    const { b, sites: p } = this.o;
    if (!this.storm && b.time >= 38 && b.weather.precipitation > 0.68) {
      this.storm = true;
      for (const u of this.force) if (!u.retreat) u.post = p.line;
      this.contact = 'Grenadiers in the snow';
      b.message('The centre is open · Grenadiers are coming through the snow', true);
    }
    if (this.storm && !this.used) {
      if (!this.horse().length || b.time > 140) this.signal = undefined;
      else
        this.signal ??= {
          title: 'Murat · Commit the cavalry',
          options: [
            [
              'Break the centre',
              'Send the available cavalry against the breakthrough in front of the churchyard.',
            ],
            [
              'Ride for the guns',
              'Risk the longer charge to the Russian battery. The churchyard must hold alone.',
            ],
          ],
        };
    }
    if (!this.east && b.time >= 74) {
      this.east = true;
      const unit = this.help(p.east);
      if (unit?.assign(p.east, b.roads)) b.message('Davout’s wing is moving on Serpallen', true);
    }
    if (this.relief && !this.west && b.time >= 137) {
      this.west = true;
      this.contact = 'Prussians on the Althof road';
      b.message('L’Estocq marches in from the left · Watch the road', true);
    }
    if (this.rallied || !this.target) return;
    const arrived = this.riders.some(
      (s) =>
        !s.routing &&
        !s.fleeing &&
        s.men.filter((m) => m.hp > 0 && dist2(m, this.target!) < 24 ** 2).length >= 5,
    );
    if (!arrived) return;
    this.rallied = true;
    let count = 0;
    for (const s of b.squads)
      if (
        s.men.length &&
        !s.fleeing &&
        !s.routing &&
        !this.riders.includes(s) &&
        dist2(s.at, p.line) < 36 ** 2
      ) {
        s.morale = Math.min(100, s.morale + 12);
        count++;
      }
    if (count) b.message('The cavalry broke through · ' + count + ' companies steadied', true);
  }
}
