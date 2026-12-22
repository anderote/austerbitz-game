import { forcedMarch } from './field-prizes';
import { Manoeuvres } from './field-manoeuvres';
import type { Appearance, Battle, Mob } from './battle';
import { formations, Reconnaissance } from './reconnaissance';
import { EnemyArmy } from './enemy-drill';
import { enemySkill, type Detachment } from './columns';
import type { Wing } from './wings';
import type { Rival } from './career';
import { scene, stageDay } from './road';
import { arena, clamp, crossing, dist2, river, type Point } from './world';
import { battery } from './units';

// Fictional field officers. An officer always uses the same playbook, even on
// a different field. Missions and the player's deployment change its outcome.
export const methods = {
  rush: {
    name: 'Forced march',
    description: 'Commits horse early. Reserves follow the first break in the line.',
    share: 0.17,
    delay: 7,
    withdraw: 0.61,
  },
  probe: {
    name: 'Reconnaissance',
    description: 'Probes the line, then shifts reserves toward a weak sector.',
    share: 0.27,
    delay: 14,
    withdraw: 0.48,
  },
  wheel: {
    name: 'Turning movement',
    description: 'Presses a flank before sending in the mounted reserve.',
    share: 0.24,
    delay: 11,
    withdraw: 0.52,
  },
  feint: {
    name: 'Feint',
    description: 'Shows strength on one wing and holds a second column for the other.',
    share: 0.31,
    delay: 15,
    withdraw: 0.46,
  },
  siege: {
    name: 'Deliberate advance',
    description: 'Uses guns to soften the line and screens battered formations as they withdraw.',
    share: 0.23,
    delay: 17,
    withdraw: 0.43,
  },
  echo: {
    name: 'The last parade',
    description: 'The fallen remember the touch of a drum. The second mass follows a gap.',
    share: 0.22,
    delay: 12,
    withdraw: 0.6,
  },
} as const;
export type Method = keyof typeof methods;
type Officer = readonly [string, Method];
const officers: Record<Rival, Officer[]> = {
  Dutch: [
    ['van Beek', 'probe'],
    ['de Vos', 'feint'],
    ['Koster', 'wheel'],
  ],
  Maltese: [
    ['Vella', 'siege'],
    ['Galea', 'probe'],
    ['Farrugia', 'rush'],
  ],
  Neapolitan: [
    ['di Serra', 'wheel'],
    ['Caputo', 'siege'],
    ['Vitale', 'feint'],
  ],
  Russian: [
    ['Kovrin', 'siege'],
    ['Zorin', 'rush'],
    ['Malakhov', 'wheel'],
    ['Yeliseyev', 'probe'],
    ['Turov', 'feint'],
  ],
  Austrian: [
    ['von Ried', 'probe'],
    ['Seebach', 'siege'],
    ['Rauchen', 'feint'],
    ['Wernitz', 'wheel'],
  ],
  Prussian: [
    ['von Ahlfeld', 'probe'],
    ['von Dorn', 'rush'],
    ['Kirchfeld', 'wheel'],
  ],
  Piedmontese: [
    ['di Vezzo', 'feint'],
    ['Falsetti', 'probe'],
    ['Carrara', 'rush'],
  ],
  British: [
    ['Rooke', 'siege'],
    ['Whitwell', 'wheel'],
    ['Halse', 'probe'],
  ],
  Spanish: [
    ['Carmona', 'wheel'],
    ['del Prado', 'feint'],
    ['Torres', 'rush'],
  ],
  Ottoman: [
    ['Derviş', 'rush'],
    ['Mehmet', 'wheel'],
    ['Kemal', 'feint'],
  ],
  Portuguese: [
    ['Vilar', 'probe'],
    ['Faria', 'siege'],
    ['Teixeira', 'rush'],
  ],
  Coalition: [
    ['von Ried', 'probe'],
    ['Rooke', 'siege'],
    ['von Dorn', 'rush'],
    ['Malakhov', 'wheel'],
  ],
};
export function opponent(b: Battle): Officer {
  if (!b.plan.regiments.some(Boolean)) return ['The Hollow Marshal', 'echo'];
  const choices = officers[scene(b.map)?.rival ?? 'Russian'];
  const field = b.orders?.movements?.field;
  if (field !== undefined) return officers.Russian[[0, 4, 1, 2, 3, 1, 0, 2, 3, 4, 1, 0][field]];
  const at = b.orders?.number ?? stageDay(b.c);
  return choices[(at + Math.floor(at / 7)) % choices.length];
}
export type Lane = { x: number; weight: number; losses: number };
export const direction = (x: number) => (Math.abs(x) < 13 ? 'centre' : x < 0 ? 'left' : 'right');
export type Request = Point & { wing: Wing; until: number; held: number; sent?: number };
export type CommandReport = {
  prisoners?: number;
  screens?: number;
  gunsLost?: number;
  gunsSaved?: number;
  captured?: number;
  retaken?: number;
  volleys?: number;
  commander: string;
  method: Method;
  commits: number;
  shifted: number;
  extracted: number;
  allied: number;
  paid: number;
  declined: number;
};
export function validCommand(r?: CommandReport) {
  const int = (n: number) => Number.isInteger(n) && n >= 0 && n < 1e7;
  return (
    r === undefined ||
    (!!r &&
      typeof r.commander === 'string' &&
      r.commander.length < 80 &&
      typeof r.method === 'string' &&
      Object.hasOwn(methods, r.method) &&
      [r.prisoners, r.screens, r.gunsLost, r.gunsSaved, r.captured, r.retaken, r.volleys].every(
        (v) => v === undefined || int(v),
      ) &&
      [r.commits, r.shifted, r.extracted, r.allied, r.paid, r.declined].every(int))
  );
}
// The commander's own officers remember previous sightings. No future
// orders or live head count at a distant position can influence a decision.
export function readLine(b: Battle, contacts = formations(b)) {
  const edge = Math.min(b.plan.frontage * 0.89, arena(b.map).right - 30, 71);
  const lanes: Lane[] = Array.from({ length: 7 }, (_, i) => ({
    x: Math.round(((i - 3) * edge) / 3),
    weight: 0,
    losses: 0,
  }));
  const register = (p: Point, n: number, r: number, weak = 0) => {
    if (p.z > 20) return;
    for (const q of lanes) {
      const f = Math.max(0, 1 - Math.abs(p.x - q.x) / r);
      q.weight += f * n * (p.z > 8 ? 0.62 : 1);
      q.losses += weak * f;
    }
  };
  for (const p of contacts) {
    const strength = p.routing ? 0 : p.weight * (p.estimate ? 0.67 : 1);
    register(p, strength, p.guns ? 40 : 25, p.routing ? 65 : 0);
  }
  for (const d of b.c.works) if (d.life > 0) register(d, Math.min(64, d.life * 0.14), 14);
  return lanes;
}

export class FieldCommand {
  readonly scouts = new Reconnaissance();
  readonly manoeuvres: Manoeuvres;
  readonly army = new EnemyArmy(this);
  readonly commander: string;
  readonly method: Method;
  readonly report: CommandReport;
  private reserve: Appearance[] = [];
  private line: Lane[] = [];
  private detachments = new Set<Detachment>();
  private flank = 1;
  private decideAt = 0;
  private nextLook = 0;
  private nextReview = 0;
  private nextCall = 13;
  private asked = new Set<Wing>();
  private assignedTo = 0;
  private hiddenUntil = 0;
  lastAttack?: number;
  request?: Request;
  constructor(private readonly b: Battle) {
    [this.commander, this.method] = opponent(b);
    this.manoeuvres = new Manoeuvres(this.method);
    this.report = {
      commander: this.commander,
      method: this.method,
      commits: 0,
      shifted: 0,
      extracted: 0,
      allied: 0,
      paid: 0,
      declined: 0,
    };
  }
  get plan() {
    return methods[this.method];
  }
  get heldBack() {
    return this.reserve.length ? new Set(this.reserve) : undefined;
  }
  get waiting() {
    return this.reserve.length;
  }
  get seen() {
    return this.b.orders?.revealed || this.b.time >= this.hiddenUntil;
  }
  get sign() {
    if (this.b.orders?.ceremonial) return 'Open city';
    if (this.b.state === 'deploy') return this.plan.name;
    if (this.b.orders?.underFlag) return 'The city is under a flag of truce';
    if (this.b.orders?.pact) return 'Truce in effect';
    const contact = this.b.orders?.movements?.contact ?? this.b.orders?.actionPlan?.contact;
    if (contact) return contact;
    if (this.seen && this.manoeuvres.activity) return this.manoeuvres.activity;
    if (this.waiting) {
      if (this.b.orders?.revealed) return this.waiting + ' in reserve · ' + direction(this.aim());
      return 'Reserve gathering';
    }
    return this.lastAttack === undefined || !this.seen
      ? 'First line committed'
      : 'Reserves · ' + direction(this.lastAttack);
  }
  // Hold complete battalions, including their flags, and keep their original
  // slots in the wave count. Nothing is created when the reserve is released.
  muster(entries: Appearance[]) {
    const { b, plan } = this;
    this.reserve = [];
    this.army.muster(entries, b.rivalCamp?.site.flag);
    this.lastAttack = undefined;
    this.flank = b.currentFront === 1 ? ((b.map + b.wave) % 2 === 0 ? 1 : -1) : b.currentFront - 1;
    if (!b.time) this.scouts.survey(b);
    this.line = readLine(b, this.scouts.contacts);
    this.nextLook = b.time + 2;
    const pursuit=b.wave===1&&forcedMarch(b.c)?5:0;
    this.decideAt = b.time + plan.delay - pursuit + Math.min(4, Math.max(0, -arena(b.map).front - 105) * 0.02);
    const formations = new Map<Detachment, Appearance[]>(),
      dead: Appearance[] = [];
    for (const a of entries) {
      if (a.emerge || a.guard || a.kind === 'marshal' || b.orders?.movements?.assigned(a.troop?.unit))
        continue;
      const t = a.troop;
      if (!t) {
        if (a.kind !== 'captain' && Math.abs(a.goal) <= b.plan.frontage) dead.push(a);
        continue;
      }
      const u = t.unit;
      if (t.role === 'crew' || u.flankGuard || u.drill?.reserve ||
          ((b.wave === 1 || b.orders?.actionPlan?.reinforce) && b.orders?.actionPlan?.assigned?.(u))) continue;
      if (!formations.has(u)) formations.set(u, []);
      formations.get(u)!.push(a);
      if (!b.rivalCamp && this.method === 'siege' && b.wave >= 2 && b.c.difficulty !== 'story') u.salvos = 3;
      if (!u.cavalry) this.detachments.add(u);
    }
    const candidates = [...formations.keys()].reverse().sort((a, b) => Number(b.cavalry) - Number(a.cavalry));
    const share = plan.share * (b.c.difficulty === 'story' ? 0.62 : 1);
    const target = Math.round(candidates.length * share);
    // Always let the first line through. Small engagements have no rear echelon.
    const groups = Math.min(Math.max(0, candidates.length - (b.wave === 1 ? 5 : 3)), target);
    for (const u of candidates.slice(0, groups)) this.reserve.push(...formations.get(u)!);
    if (dead.length >= 300) this.reserve.push(...dead.slice(-Math.floor(dead.length * share)));
    if (!this.reserve.length) return;
    this.assignedTo = this.aim();
    const first = new Set(this.reserve);
    if (this.method === 'feint' || this.method === 'wheel') {
      for (const [u, files] of formations)
        if (!first.has(files[0]) && Math.sign(u.approach) === this.flank) {
          for (const a of files)
            a.goal = clamp(a.goal + this.flank * 7, -b.plan.frontage - 8, b.plan.frontage + 8);
        }
    }
    // Reserve entries stay sorted in the main event queue. Only turn their
    // off-map start and destination when the commander commits them.
    for (const [i, a] of this.reserve.entries())
      a.time = this.decideAt - b.time + 1.2 + Math.floor(i / 510) * 1.7 + (i % 510) * 0.003;
  }
  private aim() {
    let score = Infinity,
      chosen = this.line[3].x;
    for (const q of this.line) {
      const side = Math.sign(q.x),
        width = Math.abs(q.x);
      const bias =
        this.method === 'wheel'
          ? -width * 1.6
          : this.method === 'siege'
            ? width * 1.1
            : this.method === 'feint'
              ? side * this.flank * 82
              : width * 0.38;
      const strength = q.weight - q.losses + bias + (side !== this.flank ? 4 : 0);
      if (strength < score) {
        score = strength;
        chosen = q.x;
      }
    }
    return chosen;
  }
  private commit() {
    const { b } = this;
    const goal = this.aim(),
      edge = arena(b.map).right - 16;
    const lanes = [0, -1, 1, -2, 2],
      routes = new Map<Detachment, number>();
    for (const [i, a] of this.reserve.entries()) {
      const t = a.troop;
      if (t) {
        const u = t.unit;
        if (!routes.has(u)) {
          const lane = lanes[routes.size % lanes.length];
          const start = clamp(Math.round(goal + lane * 23), -edge, edge);
          routes.set(u, start);
          u.axis = undefined;
          u.approach = start;
          u.center = river(b.map) ? crossing(start, b.map) : start;
        }
        a.x = routes.get(u)! + t.flank;
        a.goal = clamp(goal * 0.73 + routes.get(u)! * 0.27 + t.flank * 0.8, -edge, edge);
      } else {
        // Keep a broad front. A stack of coincident spawns would fight its
        // own collision response for the whole approach.
        const off = ((i % 45) - 22) * 1.14;
        a.x = clamp(goal + off, -edge - 12, edge + 12);
        a.z = arena(b.map).front - 6 - (Math.floor(i / 45) % 12) * 1.32;
        a.goal = clamp(goal + off * 0.67, -edge, edge);
      }
    }
    this.lastAttack = goal;
    this.report.commits++;
    if (Math.abs(goal - this.assignedTo) > 5) this.report.shifted++;
    this.hiddenUntil = b.time + (b.orders?.revealed ? 0 : 3.5);
    this.reserve = [];
  }

  leaveGun(m: Mob) {
    if (!m.gun && m.troop?.role !== 'crew') return;
    this.b.guns.drop(m);
    if (m.troop?.role === 'crew') m.troop.role = 'line';
    this.report.gunsLost = (this.report.gunsLost ?? 0) + 1;
  }

  private review() {
    if (!this.detachments.size || this.b.orders?.pact) return;
    // These units disengage on their commander's order, before a rout. A
    // formation already through the French line finishes the advance.
    for (const u of this.detachments) {
      if (u.retreat || u.lost >= u.size) {
        this.detachments.delete(u);
        continue;
      }
      if (
        u.lost <
        Math.ceil(u.size * (this.plan.withdraw + (u.guard ? 0.09 : 0) + enemySkill(u.level) * 19 * 0.006))
      )
        continue;
      const lead = this.b.mobs.find((m) => m.health > 0 && m.troop?.unit === u);
      if (!lead || lead.z > 4 || lead.z < -62) continue;
      if (u.drill) this.manoeuvres.cover(this.b, u.drill, this.army.lines);
      u.retreat = true;
      this.detachments.delete(u);
      this.report.extracted++;
      if (this.report.extracted <= 2) this.b.message(this.commander + ' withdraws Regiment ' + u.number);
    }
  }
  private call() {
    const { b } = this;
    if (this.asked.size >= 2 || b.orders?.decision || !b.wings.length) return;
    let best: Wing | undefined,
      pressure = 0;
    for (const w of b.wings) {
      if (this.asked.has(w) || !w.independent || w.truce || w.men.length < 42) continue;
      const nearby = b.pressureAt(w.at, 43);
      const threat = nearby + 0.2 * w.losses;
      if (nearby < 10 || threat <= pressure) continue;
      pressure = threat;
      best = w;
    }
    if (!best) return;
    this.asked.add(best);
    const spot = b.roads.space({ x: best.at.x - Math.sign(best.at.x) * 15, z: best.at.z + 5 });
    this.request = { x: spot.x, z: spot.z, wing: best, held: 0, until: b.time + 42 };
    b.message(best.name + ' requests support on the ' + direction(best.at.x) + '!', true);
  }
  // Promises alone earn no credit. Either bring men to the rendezvous or
  // pay for immediate relief from the supplies that survived the march.
  answer(kind: 'arrived' | 'stores' | 'pass') {
    const r = this.request,
      b = this.b;
    if (!r || b.state !== 'fight' || (kind !== 'pass' && r.until <= b.time)) return false;
    if (kind === 'stores') {
      if (!b.c.baggage || b.c.baggage.supplies < 5 || !r.wing.independent) return false;
      b.c.baggage.supplies -= 5;
      this.report.paid++;
    }
    if (kind === 'arrived' && r.held < 4) return false;
    if (kind === 'pass') {
      this.report.declined++;
    } else {
      r.wing.relieve();
      this.report.allied++;
      b.message(
        r.wing.name + ' rallied · ' + (kind === 'stores' ? '5 supplies spent' : 'Relief arrived'),
        true,
      );
      b.effects.push({ kind: 'rally', x: r.x, z: r.z, ci: r.sent ?? 0 });
    }
    this.request = undefined;
    this.nextCall = b.time + 43;
    return true;
  }
  private assist(dt: number) {
    const r = this.request,
      b = this.b;
    if (!r) {
      if (b.time > this.nextCall) {
        this.nextCall = b.time + 3;
        this.call();
      }
      return;
    }
    if (!r.wing.independent || b.time >= r.until) {
      this.answer('pass');
      return;
    }
    let arrived = false;
    for (const s of b.squads) {
      if (s.routing || dist2(s.at, r) > 27 ** 2) continue;
      let n = 0;
      const need = battery(b.c.companies[s.id].arm) ? 1 : Math.min(s.men.length, 6);
      for (const p of s.men)
        if (p.hp > 0 && !p.moving && dist2(p, r) < 14 ** 2 && ++n >= need) {
          arrived = true;
          r.sent = s.id;
          break;
        }
      if (arrived) break;
    }
    r.held = arrived ? r.held + dt : 0;
    if (r.held >= 4) this.answer('arrived');
  }
  update() {
    const { b } = this;
    if (b.orders?.underFlag) return;
    if (this.reserve.length && b.time >= this.nextLook) {
      this.nextLook = b.time + (b.duty?.air.fog ? 4 : 2);
      this.line = readLine(b, this.scouts.contacts);
    }
    if (this.reserve.length && b.time >= this.decideAt) this.commit();
    if (this.lastAttack !== undefined && this.hiddenUntil > 0 && this.seen) {
      this.hiddenUntil = 0;
      if (!b.orders?.pact) b.message(this.commander + ' commits reserves · ' + direction(this.lastAttack));
    }
    if (b.time < this.nextReview) return;
    const dt = Math.min(0.5, b.time - this.nextReview + 0.4);
    this.nextReview = b.time + 0.4;
    this.manoeuvres.prune(b);
    this.review();
    this.assist(dt);
  }
}
