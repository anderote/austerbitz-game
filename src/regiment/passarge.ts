import { Screen } from './field-screen';
import { GrandAction } from './grand-actions';
import type { FieldAction } from './named-actions';
import type { OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Detachment } from './columns';
import { battery, mounted } from './units';
import { dist2, type Point } from './world';

// The last screen outside Warsaw. Even the squadron that misses the
// player's route remains in play, riding round to intercept the train.
export class Vistula extends Screen implements FieldAction {
  readonly reply = 87;
  private foot: (Detachment | undefined)[] = [];
  private horse?: Detachment;
  assigned(u: Detachment) {
    return u.cavalry;
  }
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    this.foot = [
      l.post(l.foot[0], { x: -40, z: -85 }, p.west),
      l.post(l.foot[1], { x: 42, z: -101 }, p.east),
    ];
    this.horse = l.post(l.horse[0], { x: -6, z: -146 });
    this.contact = 'Cossacks watching the crossroads';
  }
  taken(m: OrderMark) {
    if (this.o.index) return;
    const p = this.o.sites;
    this.turn(this.foot[m.index], p.gate);
    this.turn(this.foot[1 - m.index], p.line);
    if (this.turn(this.horse, m.index ? p.west : p.east)) this.contact = 'Cossacks riding round the hospital';
  }
  secured(stage: number) {
    if (stage === 1 && this.turn(this.horse, this.o.sites.road))
      this.contact = 'Horsemen on the ambulance road';
  }
  update() {}
}

export class Mosin extends Screen implements FieldAction {
  readonly reply = 88;
  readonly batteries = 2;
  private line: (Detachment | undefined)[] = [];
  private cavalry: Detachment[] = [];
  private exposed = false;
  assigned(u: Detachment) {
    return u.cavalry;
  }
  deploy(l: ForwardLines) {
    const p = this.o.sites;
    this.line = [l.post(l.foot[0], p.west), l.post(l.foot[1], p.east)];
    this.cavalry = l.horse;
    for (const [i, h] of l.horse.entries()) l.post(h, { x: 24 - 67 * i, z: -162 });
    for (const [i, u] of l.guns.entries()) l.post(u, { x: i ? 48 : -25, z: i ? -119 : -129 });
    this.contact = 'Skirmishers below Mosin';
  }
  private reveal(index: number) {
    if (this.exposed) return;
    this.exposed = true;
    const { b, sites: p } = this.o;
    const flank = index ? p.gate : p.orchard;
    this.turn(this.line[index], flank);
    this.turn(this.line[1 - index], p.crest);
    this.o.revealed = true;
    this.contact = index ? 'Baggovut at the river' : 'Barclay in the wood';
    b.message(this.contact + ' · Guns on the ridge', true);
  }
  taken(m: OrderMark) {
    this.reveal(m.index);
  }
  secured(stage: number) {
    if (stage !== 1) return;
    const p = this.o.sites;
    for (const h of this.cavalry) if (this.turn(h, p.line)) this.contact = 'Cavalry behind the guns';
  }
  update() {
    const p = this.o.sites;
    if (this.exposed) return;
    if (this.near(p.orchard, 28)) this.reveal(0);
    else if (this.near(p.gate, 28)) this.reveal(1);
  }
}

export class Mohrungen extends Screen implements FieldAction {
  readonly reply = 81;
  private raider?: Detachment;
  private escort?: Detachment;
  private raiding = false;
  assigned(u: Detachment) {
    return u.cavalry;
  }
  deploy(l: ForwardLines) {
    const { marks, sites: p } = this.o;
    this.escort = l.post(l.foot[0], { x: 83, z: -94 }, marks[0]);
    l.post(l.foot[1], { x: -27, z: -111 });
    l.post(l.horse[0], { x: 14, z: -116 }, { x: -4, z: -61 });
    // The raiders enter separately from Markov's main line. If the
    // player marches straight to the baggage they will meet him there.
    this.raider = l.enter(l.horse[1], p.rear, -1, 30);
    this.contact = 'Hussars ahead of Markov';
  }
  secured(stage: number) {
    if (!stage) this.turn(this.escort, this.o.sites.rear);
  }
  update() {
    if (!this.raiding && this.o.b.time >= 30 && this.raider && !this.raider.retreat) {
      this.raiding = true;
      this.contact = 'Cavalry riding on the baggage';
      this.o.b.message(this.contact + ' · Watch the west road', true);
    }
  }
}

export class Deppen extends Screen implements FieldAction {
  readonly reply = 83;
  private parties: Detachment[] = [];
  assigned(u: Detachment) {
    return u.cavalry || this.parties.includes(u);
  }
  deploy(l: ForwardLines) {
    const { sites: p } = this.o;
    this.parties = l.foot.slice(0, 3);
    l.post(this.parties[0], { x: -15, z: -183 }, p.line);
    l.enter(this.parties[1], p.ford, -1, 3);
    l.enter(this.parties[2], p.bridge, 1, 9);
    for (const [i, h] of l.horse.entries()) l.enter(h, i ? p.bridge : p.ford, i ? 1 : -1, i ? 12 : 1);
    this.contact = 'Columns on both lake roads';
  }
  secured(stage: number) {
    const { b, sites: p } = this.o;
    if (!stage) {
      this.turn(this.parties[0], p.gate);
      const wing = b.wings.find((w) => w.independent && !w.truce && w.men.length);
      if (wing) wing.assign(wing.at.x < 0 ? p.ford : p.bridge, b.roads);
      this.contact = 'Pursuit through the gap';
    }
    if (stage === 1) {
      for (const u of this.parties) this.turn(u, p.rear);
      this.contact = 'The pursuit is reaching the Passarge';
    }
  }
  update() {}
}

export class Heilsberg extends Screen implements FieldAction {
  readonly reply = 82;
  readonly batteries = 3;
  private reserve?: Detachment;
  private horse: Detachment[] = [];
  private parties: (Detachment | undefined)[] = [];
  assigned(u: Detachment) {
    return u.cavalry;
  }
  deploy(l: ForwardLines) {
    this.parties = [l.post(l.foot[0], { x: -21, z: -128 }), l.post(l.foot[1], { x: 61, z: -115 })];
    this.reserve = l.post(l.foot[2], { x: 20, z: -163 });
    this.horse = l.horse;
    for (const [i, u] of l.horse.entries()) l.post(u, { x: -55 + i * 49, z: -166 });
    for (const [i, u] of l.guns.entries())
      l.post(u, { x: [-21, 65, -122][i] ?? 12, z: i === 1 ? -103 : -119 });
    this.contact = 'Canister from the two works';
  }
  taken(m: OrderMark) {
    if (this.o.index) return;
    this.turn(this.parties[1 - m.index], this.o.sites.gate);
    this.turn(this.reserve, m);
    this.contact = 'Grenadiers moving to retake the work';
    if (this.horse.filter((h) => this.turn(h, m)).length) {
      this.contact = 'Cavalry from the camp';
      this.o.b.message('Horsemen in the opening · Form square inside the work', true);
    }
  }
  secured(stage: number) {
    if (stage === 1) this.turn(this.reserve, this.o.sites.gate);
  }
  update() {}
}

// French right at Sortlack, French left at Heinrichsdorf. The player's
// gun order remains cancellable. A turn, rout, loss or a new destination
// cancels the second bound. Neither signal creates additional soldiers.
export class Friedland extends GrandAction implements FieldAction {
  readonly reply = 94;
  replyAfter?: number;
  private gunsOffered = false;
  readonly batteries = 3;
  private line: (Detachment | undefined)[] = [];
  private cavalry: Detachment[] = [];
  private guard?: Detachment;
  private bound?: { id: number; at: Point; halt?: number };
  assigned(u: Detachment) {
    return u.cavalry || u === this.guard;
  }
  deploy(l: ForwardLines) {
    const { sites: p } = this.o;
    this.line = [
      l.post(l.foot[0], { x: 104, z: -135 }, p.orchard),
      l.post(l.foot[1], { x: 28, z: -140 }, p.line),
    ];
    this.guard = l.post(l.foot[2], { x: 10, z: -182 });
    this.cavalry = l.horse;
    for (const [i, u] of l.foot.slice(3, 6).entries()) {
      const x = -80 - i * 52;
      l.post(u, { x, z: -157 + i * 13 }, { x, z: -91 + i * 10 });
    }
    for (const [i, u] of l.horse.entries()) l.post(u, i ? { x: 164, z: -153 } : { x: -112, z: -129 });
    for (const [i, u] of l.guns.entries()) l.post(u, { x: [-86, 42, 91][i] ?? 70, z: i ? -133 : -121 });
    this.contact = 'Bagration on the Sortlack road';
  }
  private gun() {
    const b = this.o.b;
    return b.squads.find(
      (s) => s.men.length && !s.routing && !s.fleeing && !s.house && battery(b.c.companies[s.id].arm),
    );
  }
  command(i: number) {
    if (!this.available(i)) return;
    const gun = this.gun();
    if (!i || !gun) return this.dispatch(i, i ? this.o.sites.line : this.o.sites.orchard);
    const at = { x: 21, z: -68 };
    if (!this.o.b.move(gun.id, { ...at, angle: 0, files: gun.men.length })) return;
    this.bound = { id: gun.id, at: gun.order };
    // Dupont's foot cover the teams. The battery waits for an actual
    // screen at the second position, even if this wing is driven off.
    const screen = { x: 54, z: -111 };
    this.help(screen)?.assign(screen, this.o.b.roads);
    this.sent('Sénarmont', i);
    return at;
  }
  private advanceGuns() {
    if (!this.bound) return;
    const { b } = this.o,
      { id, at } = this.bound,
      s = b.squads[id];
    if (
      !s.men.length ||
      s.routing ||
      s.fleeing ||
      !battery(b.c.companies[id].arm) ||
      s.order !== at ||
      s.marked ||
      s.bombard ||
      s.spikeUntil ||
      s.groundTarget ||
      s.refit ||
      s.fireMode === 'hold' ||
      s.queue.length
    ) {
      this.bound = undefined;
      return;
    }
    if (dist2(s.at, at) > 4 ** 2 || s.men.some((m) => m.moving)) return;
    this.bound.halt ??= b.time;
    if (b.time - this.bound.halt >= 9) {
      const screen = { x: 42, z: -108 };
      const safe =
        b.wings.some((w) => w.men.length >= 14 && w.state !== 'Routing' && dist2(w.at, screen) < 20 ** 2) ||
        b.squads.some(
          (s) =>
            s.men.length >= 14 &&
            !s.routing &&
            !s.fleeing &&
            !battery(b.c.companies[s.id].arm) &&
            !mounted(b.c.companies[s.id].arm) &&
            dist2(s.at, screen) < 20 ** 2,
        );
      if (!safe || this.o.threat({ x: 42, z: -92 }, 14) >= 5) {
        if (b.time - this.bound.halt >= 38) {
          this.bound = undefined;
          b.message('Sénarmont · No infantry screen, battery holding at Posthenen');
        }
        return;
      }
      this.bound = undefined;
      if (b.move(id, { x: 42, z: -92, angle: 0, files: s.men.length }))
        b.message('Sénarmont · Bring up the teams', true);
    }
  }
  taken(m: OrderMark) {
    if (this.o.index !== 1) return;
    const p = this.o.sites;
    // The first rupture pushes Bagration's baggage into town. A prompt
    // breakthrough can delay reserves before they set out, never recall a
    // battalion already in the field.
    this.replyAfter ??= this.o.b.time + 36;
    this.turn(this.line[m.index], m.index ? p.upper : p.bridge);
    if (this.turn(this.cavalry[1], m)) this.contact = 'Reserve cavalry turning against Ney';
  }
  secured(stage: number) {
    const p = this.o.sites;
    if (!stage && this.turn(this.cavalry[0], p.west)) this.contact = 'Horsemen on the Königsberg road';
    if (stage === 1) {
      this.signal = undefined;
      // The foot of the crossing is now blocked by the retiring left.
      // The Guard can still fight on the west bank. Approaching reserves
      // must wait for the streets and bridges to clear.
      this.replyAfter = this.o.b.time + 56;
      this.turn(this.guard, p.upper);
      this.help(p.ford)?.assign({ x: -42, z: -167 }, this.o.b.roads);
      this.contact = 'Guard at the entrance to Friedland';
      this.o.b.message('The retreat is blocking the bridges · Reserves delayed 56 s', true);
    }
  }
  update() {
    const { index, b } = this.o;
    this.advanceGuns();
    if (this.used || index >= 2 || b.time < 18) return;
    if (!b.wings.some((w) => w.independent && !w.truce && w.men.length >= 8)) {
      this.signal = undefined;
      return;
    }
    const gun = !!this.gun();
    if (this.signal && this.gunsOffered === gun) return;
    this.gunsOffered = gun;
    this.signal = {
      title: 'Ney · Direct the attack',
      options: [
        ['Sortlack', 'Send the nearest free wing through Sortlack wood to the road beyond.'],
        gun
          ? [
              'Advance guns',
              'Advance a battery with supporting infantry. Halt below Posthenen. Advance again if the foot have secured the slope. A new order cancels this advance.',
            ]
          : ['Mill pond', 'Send the nearest free wing up the south bank, cutting the road to Friedland.'],
      ],
    };
  }
}
