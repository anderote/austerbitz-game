import { Deppen, Friedland, Heilsberg, Mohrungen, Mosin, Vistula } from './passarge';
import { Oschitz, Sandberg, Passendorf, OldTown } from './saale';
import { Eylau, Jena, Raevsky } from './grand-actions';
import { Embabeh, Matariya, ElArish, Tabor } from './desert-command';
import { Withdrawal, Embarkation } from './port-command';
import { Nile } from './nile';
import { IslandDefence } from './island-defence';
import { BeachDefence, Peninsula } from './shore-command';
import { IcePatrol, Roadstead } from './winter-river';
import { Waterloo } from './waterloo';
import { Pratzen } from './pratzen';
import type { Feature } from './geography';
import type { Detachment } from './columns';
import type { FieldOrders, OrderMark } from './field-orders';
import type { ForwardLines } from './forward-lines';
import { dist2 } from './world';

export type FieldSignal = {title:string; options: [label:string, tip:string][]};
export interface FieldAction {
  readonly signal?: FieldSignal;
  command?(choice:number): import('./world').Point | undefined;
  readonly fleet?:import('./gunboats').Squadron;
  readonly delay?:string;
  readonly batteries?: number;
  assigned?(unit: Detachment): boolean;
  reinforce?(lines: ForwardLines): void;
  deploy(lines: ForwardLines): void;
  // An army already in motion gets time to respond with its own reserves.
  reply?: number;
  unguarded?(post: import('./world').Point): boolean;
  replyAfter?: number; // battle time at which a disrupted signal can get through
  contact?: string;
  houses?: Feature[];
  secured?(stage:number): void;
  embark?(party: import('./procession').Party): void;
  taken?(mark: OrderMark): void;
  terms?(agreed:boolean): void;
  update(): void;
}

export function fieldAction(o: FieldOrders): FieldAction | undefined {
  switch (o.script.engagement) {
    case 'quarters': return new Vistula(o);
    case 'reconnoitre': return new Mosin(o);
    case 'ambush': return o.number===59 ? new Mohrungen(o) : undefined;
    case 'deppen': return new Deppen(o);
    case 'redoubts': return new Heilsberg(o);
    case 'relief': return o.number===63 ? new Friedland(o) : undefined;
    case 'guides': return new Oschitz(o);
    case 'shelf': return new Sandberg(o);
    case 'causeways': return new Passendorf(o);
    case 'gates': return new OldTown(o);
    case 'sectors': return o.number===52 ? new Jena(o) : o.number===105 ? new Raevsky(o) : undefined;
    case 'holdout': return o.number===60 ? new Eylau(o) : undefined;
    case 'embarkation': return new Embarkation(o);
    case 'sortie': return new Withdrawal(o);
    case 'investment': return new ElArish(o);
    case 'triangle': return new Tabor(o);
    case 'squares': return new Embabeh(o);
    case 'pincer': return new Matariya(o);
    case 'flotilla':
      return new Nile(o);
    case 'standards':
    case 'beacons':
    case 'council':
    case 'island':
    case 'capitulation':
      return new IslandDefence(o);
    case 'landing':
      return new BeachDefence(o);
    case 'neck':
      return new Peninsula(o);
    case 'soundings':
      return new IcePatrol(o);
    case 'parley':
      return new Roadstead(o);
    case 'ridge':
      return new Waterloo(o);
    case 'pratzen':
      return new Pratzen(o);
    case 'siege':
      return new Zaragoza(o);
    case 'enfilade':
      return new Adda(o);
  }
}

class Adda implements FieldAction {
  private battery: Detachment[] = [];
  private screen?: Detachment;
  private reserve?: Detachment;
  private released = false;
  private turned = false;
  contact?: string;
  constructor(private o: FieldOrders) {}
  deploy(lines: ForwardLines) {
    const { sites: p } = this.o;
    const battery = (this.battery = lines.guns);
    for (const [i, u] of battery.entries()) {
      lines.post(u, { x: i === 0 ? 0 : i % 2 ? -18 : 18, z: i === 0 ? -67 : -70 });
      u.avenue = p.span;
    }
    lines.post(lines.foot[0], { x: 3, z: -56 });
    this.screen = lines.post(lines.foot[1], { x: -23, z: -77 });
    this.reserve = lines.post(lines.foot[2], { x: 16, z: -119 });
    if (battery.length) this.contact = 'Battery covering the Adda';
  }
  taken(m: OrderMark) {
    if (this.o.index !== 0) return;
    if (!m.index) this.turn();
    this.commit();
  }
  private turn() {
    if (this.turned) return;
    this.turned = true;
    const { b, sites: p } = this.o;
    if (this.screen && !this.screen.retreat) this.screen.post = p.ford;
    for (const u of this.battery) {
      // Slew the guns towards the new threat. The crews keep their
      // existing reload and must finish turning before the next salvo.
      u.avenue = undefined;
      if (!u.retreat) u.post = { x: u.approach - 18, z: -71 };
    }
    if (this.battery.some((u) => !u.retreat && u.size > u.lost)) {
      this.contact = 'Guns turning upstream';
      b.message('The upstream ford is turned · Cross the bridge now', true);
    } else {
      this.contact = 'The screen is turning upstream';
      b.message('Austrian infantry leaving the bridge to meet the flank');
    }
  }
  private commit() {
    if (this.released) return;
    this.released = true;
    const { b, sites } = this.o;
    if (this.reserve && !this.reserve.retreat) {
      this.reserve.post = sites.far;
      b.message('A counterattack is coming down the causeway', true);
    }
  }
  update() {
    const { b, sites: p } = this.o;
    if (
      !this.turned &&
      b.squads.some(
        (s) =>
          !s.routing &&
          s.at.z <= p.ford.z + 5 &&
          dist2(s.at, p.ford) < 17 ** 2 &&
          s.men.some((m) => m.hp > 0 && m.z <= p.ford.z + 3),
      )
    )
      this.turn();
    if (!this.released && (b.time > 79 || this.o.index > 0 || this.battery.some((u) => u.lost)))
      this.commit();
    if (this.contact && this.battery.length && this.battery.every((u) => u.retreat || u.lost >= u.size))
      this.contact = undefined;
    if (this.o.index >= 2 && this.screen) this.screen.post = undefined;
  }
}

class Zaragoza implements FieldAction {
  readonly houses: Feature[] = [];
  private convent?: Detachment;
  private relief?: Detachment;
  private mine?: Feature;
  private advance = false;
  contact?: string;
  constructor(private o: FieldOrders) {}
  deploy(lines: ForwardLines) {
    const west = lines.post(lines.foot[0], { x: -20, z: -58 });
    this.convent = lines.post(lines.foot[1], { x: 62, z: -78 });
    const centre = lines.post(lines.foot[2], { x: -10, z: -100 });
    this.relief = lines.post(lines.foot[3], { x: 37, z: -147 });
    for (const u of [west, centre, this.convent]) if (u) u.salvos = 5;
    lines.house(west, { x: -46, z: -45 }, this.houses);
    lines.house(west, { x: 16, z: -45 }, this.houses);
    this.mine = lines.house(centre, { x: 3, z: -72 }, this.houses);
    lines.house(centre, { x: -29, z: -96 }, this.houses);
    lines.house(this.convent, { x: 48, z: -45 }, this.houses);
    lines.house(this.convent, { x: 78, z: -85 }, this.houses);
    this.contact = 'Infantry in the houses';
  }
  taken(m: OrderMark) {
    if (this.o.index !== 1) return;
    const { b, sites: p } = this.o;
    if (!m.index) {
      if (this.mine && !b.ruins.has(this.mine)) {
        b.collapseBuilding(this.mine);
        b.effects.push({ kind: 'rush', x: this.mine.x, z: this.mine.z });
        b.duty?.air.cloud(this.mine, true);
        b.message('The mine has opened the block · Through to the Coso', true);
      }
      this.contact = 'A breach in the houses';
    } else {
      // Cut off the convent. Its surviving garrison tries to fall back
      // through the cross street while the French press the east end.
      if (this.convent) this.convent.retreat = true;
      p.upper = p.crest;
      this.contact = 'San Agustín cut off';
    }
    if (this.relief) this.relief.post = p.upper;
  }
  update() {
    const { b, index, sites: p } = this.o;
    if (index === 1 && !this.advance && this.relief) {
      this.advance = true;
      this.relief.post = { x: 34, z: -123 };
    }
    if (index >= 2 && this.relief && this.relief.post !== p.upper) this.relief.post = p.upper;
    if (b.time > 170) this.contact = undefined;
  }
}
