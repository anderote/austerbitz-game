import { coordinate, type Position } from './pitched';
import { marchInContact, enemySignal, enemyBand } from './exchange';
import type { Appearance, Battle, Mob } from './battle';
import { enemySkill, type Detachment, type Trooper } from './columns';
import type { FieldCommand } from './field-command';
import type { OrderMark } from './field-orders';
import type { Party } from './procession';
import { battery, enemyHorsePace } from './units';
import { arena, bankWidth, bridgeWidth, brook, clamp, dist2, river, type Point } from './world';

// All movement remains in Battle. The guide is a moving place on the ground,
// never a substitute for a soldier. A file separated by a wall, ice, losses
// or a stampede has to walk back into formation.
export type Assignment = 'post' | 'escort' | 'line' | 'wing' | 'turn' | 'breakthrough';
export type Manoeuvre = 'advance' | 'wheel' | 'form' | 'volley' | 'close' | 'occupy' | 'guard' | 'cross';
export const motions: Record<Manoeuvre, string> = {
  advance: 'Advancing',
  wheel: 'Turning',
  form: 'Forming line',
  volley: 'Volley fire',
  close: 'Closing',
  occupy: 'Taking ground',
  guard: 'Holding',
  cross: 'Crossing',
};

export type Contact = Point & {
  id: number;
  weight: number;
  routing: boolean;
  guns: boolean;
  assigned: number;
};
type Prize = Point & { name: string; mark?: OrderMark; party?: Party };
const spacing = (unit: Detachment) => (unit.cavalry ? 2.36 : 1.43);
const rows = (unit: Detachment) =>
  unit.cavalry ? 4 : Math.ceil(unit.size / Math.min(21, Math.ceil(unit.size / 6)));
const depth = (t: Trooper) => t.row * spacing(t.unit);
const left = (x: number) => (x < 0 ? -1 : 1);
const separation = (p: Point, q: Point) => Math.sqrt(dist2(p, q));

// A regiment has one guide, its original file numbers and one frontage.
// Nobody slides sideways to fill the place of a casualty.
export class EnemyLine {
  readonly at: Point = { x: 0, z: 0 };
  readonly guide: Point = { x: 0, z: 0 };
  readonly goal: Point = { x: 0, z: 0 };
  readonly toward: Point = { x: 0, z: 0 };
  readonly front: Point = { x: 0, z: 1 };
  readonly halfDepth: number;
  readonly halfWidth: number;
  order: Assignment = 'line';
  motion: Manoeuvre = 'advance';
  objective = '';
  until = 0;
  nextVolley = 0;
  target?: number;
  mark?: OrderMark;
  party?: Party;
  holdSince = 0;
  arrivedAt = 0;
  engaged = 0;
  joined = 0;
  facing = 0;
  speed = 0;
  alive = 0;
  dressed = 0;
  contacts = 0;
  passage?: { x: number; z: number; direction: number; width: number; edge: number };
  across = 0;
  occupied = 0;
  lastVolley = -1;
  signals = 0;
  stalled = 0;
  sidestep = 0;
  clearance = 1;
  discharged = 0;
  lastStep = -1;
  battery = false;
  reserve = false;
  committed = false;
  deployed = 0;
  relieve?: EnemyLine;
  position?: Position;
  private previous: Point = { x: 0, z: 0 };
  constructor(readonly unit: Detachment) {
    this.halfDepth = (rows(unit) - 1) * spacing(unit) * 0.5;
    this.halfWidth = unit.cavalry ? 11 : Math.min(12.7, (Math.ceil(unit.size / 6) - 1) * 0.635);
  }
  get halted() {
    return this.motion === 'form' || this.motion === 'volley' || this.motion === 'guard';
  }
  get caption() {
    const text = motions[this.motion];
    if (this.motion === 'cross') return text;
    const duty = this.position?.task ?? this.objective;
    return duty ? text + ' · ' + duty : text;
  }
  fired(command: FieldCommand) {
    this.discharged++;
    if (this.lastVolley !== this.nextVolley) {
      this.lastVolley = this.nextVolley;
      this.signals = 0;
    }
    if (++this.signals === 5) command.report.volleys = (command.report.volleys ?? 0) + 1;
  }
  sample(files: Mob[], b: Battle) {
    let x = 0,
      z = 0,
      n = 0,
      contacts = 0,
      dressed = 0,
      across = 0,
      occupied = 0;
    for (const m of files) {
      if (m.health <= 0) continue;
      const t = m.troop!;
      x += m.x;
      z += m.z;
      n++;
      if (m.contact) contacts++;
      const span = this.passage;
      if (span && (m.z - span.z) * span.direction > span.edge) across++;
      if (this.mark && dist2(this.mark, m) < 25) occupied++;
      if (t.station && dist2(t.station, m) < 3.6) dressed++;
    }
    this.alive = n;
    if (!n) return;
    const first = !this.joined;
    this.at.x = x / n;
    this.at.z = z / n;
    if (first) {
      this.joined = b.time || 0.001;
      this.guide.x = this.at.x;
      this.guide.z = this.at.z;
      this.goal.x = this.at.x;
      this.goal.z = this.at.z + 10;
    }
    this.dressed = dressed / n;
    this.contacts = contacts;
    this.across = across;
    this.occupied = occupied;
    if (!first && !this.halted && !contacts && dist2(this.previous, this.at) < 0.037) this.stalled += 0.25;
    else this.stalled = 0;
    this.previous.x = this.at.x;
    this.previous.z = this.at.z;
  }
  // Guide turns at a bounded rate. The outer files catch up on the move.
  tick(dt: number) {
    if (!this.joined || this.unit.retreat) return;
    const { guide, front, toward } = this;
    const course = Math.atan2(toward.x - guide.x, toward.z - guide.z);
    const turn = Math.atan2(Math.sin(course - this.facing), Math.cos(course - this.facing));
    const cap = dt * (this.unit.cavalry ? 0.98 : 0.54);
    this.facing += clamp(turn, -cap, cap);
    front.x = Math.sin(this.facing);
    front.z = Math.cos(this.facing);
    if (!this.speed) return;
    const x = this.goal.x - guide.x,
      z = this.goal.z - guide.z;
    const d = Math.sqrt(x * x + z * z);
    if (d < 0.04) return;
    const step = Math.min(1, (dt * this.speed) / d);
    guide.x += x * step * this.clearance + this.sidestep * front.z * dt;
    guide.z += z * step * this.clearance - this.sidestep * front.x * dt;
  }
}

export function placeInLine(z: Mob, line: EnemyLine) {
  const t = z.troop!;
  const p = (t.station ??= { x: z.x, z: z.z });
  const span = line.passage;
  if (span) {
    const along = (z.z - span.z) * span.direction;
    if (along <= span.edge) {
      // Feed each file into its own lane. Walk along the bank until the
      // deck is directly ahead, even when returning to a northern post.
      const count = Math.max(2, Math.floor((span.width - 0.8) / (line.unit.cavalry ? 1.55 : 1.03)));
      const lane = ((t.file % count) + 0.5) / count - 0.5;
      p.x = span.x + lane * (span.width - 1);
      p.z =
        span.z +
        span.direction *
          (Math.abs(z.x - span.x) > span.width * 0.5 - 0.48 && along < 0 ? -span.edge - 2 : span.edge + 2);
      return p;
    }
  }
  const d = line.halfDepth - depth(t);
  p.x = line.guide.x + line.front.z * t.flank + line.front.x * d;
  p.z = line.guide.z - line.front.x * t.flank + line.front.z * d;
  return p;
}

function opponents(b: Battle) {
  const result: Contact[] = [];
  for (const s of b.squads) {
    if (!s.men.length) continue;
    const guns = battery(b.c.companies[s.id].arm);
    result.push({
      x: s.at.x,
      z: s.at.z,
      id: s.id,
      weight: s.men.length * (guns ? 12 : 1),
      routing: !!s.routing,
      guns,
      assigned: 0,
    });
  }
  for (const w of b.wings)
    if (w.men.length)
      result.push({
        x: w.at.x,
        z: w.at.z,
        id: -1 - w.id,
        weight: w.men.length,
        routing: w.state === 'Routing',
        guns: false,
        assigned: 0,
      });
  return result;
}

// Use the actual live order marks, even in custom campaigns. An escort
// becomes a moving objective when it leaves its departure point.
function objectives(b: Battle) {
  const o = b.orders!,
    step = o.step;
  const list: Prize[] = [];
  if (!step || o.failed || o.decision || o.pact) return list;
  const used = new Set<number>();
  if (step.action === 'escort' && !o.waiting) {
    for (const p of o.parties) {
      if (p.settled || p.waiting || used.has(p.lane)) continue;
      used.add(p.lane);
      list.push({ x: p.x, z: p.z, party: p, name: 'Escort ' + String.fromCharCode(65 + p.lane) });
    }
  }
  for (const mark of o.marks) {
    if (mark.goal || mark.progress >= 1 || used.has(mark.index) || (mark.waypost && list.length)) continue;
    list.push({ x: mark.x, z: mark.z, mark, name: mark.name.split(' · ')[0] });
  }
  return list;
}

export class EnemyArmy {
  private ranks = new Map<EnemyLine, Mob[]>();
  private check = 0;
  private rethink = 0;
  private revision = -1;
  private waiting = false;
  constructor(private readonly command: FieldCommand) {}
  muster(entries: Appearance[], camp?: Point) {
    const foot: EnemyLine[] = [];
    for (const a of entries) {
      const t = a.troop;
      if (!t || t.unit.drill || (t.role === 'crew' && !camp)) continue;
      const f = (t.unit.drill = new EnemyLine(t.unit));
      f.battery = t.role === 'crew';
      if (camp && !f.battery && !t.unit.cavalry && !t.unit.flankGuard && !t.unit.post) {
        t.unit.salvos = 4;
        foot.push(f);
      }
    }
    if (camp && foot.length >= 4) {
      // Leave the forward party and the objective detachments available.
      const choices = foot
        .slice(2)
        .sort((a, b) => Math.abs(a.unit.approach - camp.x) - Math.abs(b.unit.approach - camp.x));
      choices[0].reserve = true;
    }
  }
  arrive(m: Mob) {
    const line = m.troop?.unit.drill;
    if (!line) return;
    const files = this.ranks.get(line);
    if (files) files.push(m);
    else this.ranks.set(line, [m]);
  }
  get lines() {
    return this.ranks.keys();
  }
  get situation() {
    let volley = 0,
      posted = 0,
      turn = 0,
      reserves = 0,
      screening = 0,
      batteries = 0,
      defending = 0;
    for (const f of this.lines)
      if (!f.unit.retreat) {
        if (f.position?.task === 'Reserve') reserves++;
        if (f.position?.task === 'Screen') screening++;
        if (f.position?.task === 'Camp guard') defending++;
        if (f.battery) batteries++;
        if (f.motion === 'volley' || f.motion === 'form') volley++;
        if (f.mark || f.party) posted++;
        if (f.motion === 'wheel') turn++;
      }
    return [
      posted && posted + ' on objectives',
      volley && volley + ' firing lines',
      turn && turn + ' turning',
      batteries && batteries + (batteries === 1 ? ' battery' : ' batteries'),
      reserves && reserves + ' in reserve',
      screening && screening + ' screening',
      defending && 'Defending camp',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  update(b: Battle, dt: number) {
    if (!this.ranks.size) return;
    if (b.time >= this.check) {
      this.check = b.time + 0.24;
      this.inspect(b);
    }
    for (const f of this.lines) f.tick(dt);
  }
  private inspect(b: Battle) {
    const ready: EnemyLine[] = [];
    for (const [f, files] of this.ranks) {
      f.sample(files, b);
      if (!f.alive || f.unit.retreat) {
        this.ranks.delete(f);
        continue;
      }
      ready.push(f);
    }
    if (!ready.length || b.orders?.pact) return;
    const opponentsNow = opponents(b);
    const orders = b.orders!;
    const changed = this.revision !== orders.index || this.waiting !== orders.waiting;
    if (
      changed ||
      this.rethink <= b.time ||
      ready.some((f) => f.lastStep < 0 || f.party?.settled || f.mark?.progress === 1)
    ) {
      this.revision = orders.index;
      this.waiting = orders.waiting;
      this.rethink = b.time + (b.duty?.air.fog ? 3 : 1.5);
      this.detail(b, ready, opponentsNow);
    }
    for (const f of ready) this.direct(b, f, opponentsNow);
    this.intervals(ready);
  }

  // Leave a front and a little depth between neighbouring regiments.
  // The second line yields to a regiment on its flag. This affects only
  // the guide's next steps, never the soldiers' actual positions.
  private intervals(lines: EnemyLine[]) {
    for (const f of lines) {
      f.sidestep = 0;
      f.clearance = 1;
      if (!f.speed || f.passage || f.motion === 'close' || f.contacts || f.stalled > 0.75) continue;
      let move = 0;
      for (const other of lines) {
        if (other === f || other.passage || other.alive < 8) continue;
        const dx = other.at.x - f.at.x,
          dz = other.at.z - f.at.z;
        if (Math.abs(dz) > 34 || Math.abs(dx) > 34) continue;
        const forward = dx * f.front.x + dz * f.front.z;
        const depth = f.halfDepth + other.halfDepth + 2.8;
        if (Math.abs(forward) >= depth) continue;
        const lateral = dx * f.front.z - dz * f.front.x;
        const interval = f.halfWidth + other.halfWidth + 2.3;
        if (Math.abs(lateral) >= interval) continue;
        if ((f.mark || f.party) && !other.halted && !other.mark && !other.party) continue;
        const side = lateral === 0 ? Math.sign(f.unit.number - other.unit.number) : -Math.sign(lateral);
        const shift = interval - Math.abs(lateral);
        if (Math.abs(lateral) < interval * 0.45 && forward > 0) {
          f.clearance = 0.36;
        }
        move += side * Math.min(1, shift / 6) * Math.min(1, (depth - Math.abs(forward)) / 3);
      }
      f.sidestep = clamp(move, -1, 1) * f.speed * 0.61;
    }
  }
  private detail(b: Battle, ready: EnemyLine[], targets: Contact[]) {
    const prizes = objectives(b);
    const tasked = new Map<EnemyLine, Prize>();
    const method = this.command.method;
    // Send one intact formation per live objective. Order changes release
    // the others, so the whole wave never compresses into a single ring.
    for (const p of prizes) {
      let chosen: EnemyLine | undefined,
        best = Infinity;
      for (const f of ready) {
        if (
          f.battery ||
          (f.reserve && !f.committed) ||
          (b.rivalCamp && f.unit.cavalry && !p.party) ||
          f.unit.post ||
          tasked.has(f) ||
          f.unit.flankGuard ||
          f.alive < 5 ||
          b.time - f.joined > 122
        )
          continue;
        const assigned = p.mark ? f.mark === p.mark : f.party === p.party;
        const commuting = f.unit.cavalry;
        const score =
          separation(f.at, p) * (commuting ? 0.82 : 1) +
          (commuting ? (p.party ? -11 : 44) : 0) +
          (assigned ? -41 : 0) +
          (f.contacts ? 30 : 0) +
          (f.unit.lost / f.unit.size) * 18 +
          (f.motion === 'volley' ? 15 : 0);
        if (score < best) {
          best = score;
          chosen = f;
        }
      }
      if (chosen) tasked.set(chosen, p);
    }
    for (const f of ready) {
      f.position = undefined;
      const prize = tasked.get(f);
      const old = f.mark ?? f.party;
      f.mark = prize?.mark;
      f.party = prize?.party;
      if (old !== (f.mark ?? f.party)) {
        f.holdSince = 0;
        f.engaged = f.until = f.nextVolley = 0;
      }
      f.lastStep = this.revision;
      f.objective = prize?.name ?? '';
      const u = f.unit;
      let best = Infinity,
        pick: Contact | undefined;
      for (const t of targets) {
        const side = left(u.approach || f.at.x);
        const d = separation(f.at, t);
        const cover = prize ? Math.min(55, separation(prize, t)) * 0.42 : 0;
        const scatter = Math.max(0, t.assigned - Math.floor(t.weight / 125)) * 12;
        const wings = u.flankGuard && t.id < 0 && left(t.x) === side;
        const bonus = wings ? 24 : u.cavalry && t.guns ? 17 : 0;
        const score =
          d +
          cover +
          scatter -
          bonus +
          Math.abs(t.x - u.approach) * 0.18 +
          (t.routing ? (u.cavalry ? -6 : 21) : 0) -
          (t.id === f.target ? 13 : 0);
        if (score < best) {
          best = score;
          pick = t;
        }
      }
      f.target = pick?.id;
      if (pick && !f.battery && !(f.reserve && !f.committed)) pick.assigned++;
      if (prize) f.order = prize.party ? 'escort' : 'post';
      else if (u.flankGuard) f.order = 'wing';
      else if (
        u.cavalry ||
        ((method === 'wheel' || method === 'feint') && Math.abs(u.approach) > 41 && u.number % 2 === 0)
      )
        f.order = 'turn';
      else if (
        !pick ||
        (!b.rivalCamp && (b.time - f.joined > 105 || (method === 'rush' && u.number % 5 === 0)))
      )
        f.order = 'breakthrough';
      else f.order = 'line';
    }
    if (b.rivalCamp) coordinate(b, ready, targets);
  }
  // Stay in line until a crossing is necessary. Do not make the whole
  // regiment chase a moving target from one bridge to the next.
  private cross(b: Battle, f: EnemyLine) {
    const { at, goal, guide } = f;
    const bank = bankWidth[b.map] + 1.35;
    const from = at.z - brook(at.x, b.map),
      to = goal.z - brook(goal.x, b.map);
    if (f.passage && !b.engineering.open(f.passage.x)) f.passage = undefined;
    if (f.passage) {
      if (f.across >= f.alive * 0.72 || to * f.passage.direction < -bank) {
        f.passage = undefined;
        return false;
      }
    } else {
      if (Math.abs(to) < bank || Math.sign(to) === Math.sign(from) || Math.abs(from) < bank) return false;
      const direction = Math.sign(to);
      const mid = b.engineering.crossing(at.x * 0.67 + goal.x * 0.33);
      const z = brook(mid, b.map);
      if (Math.abs(at.z - z) > 22) {
        goal.x = mid;
        goal.z = z;
        return false;
      }
      f.passage = { x: mid, z, direction, width: bridgeWidth(mid), edge: bank };
    }
    const p = f.passage;
    f.motion = 'cross';
    f.speed = 0;
    // Files that are through deploy into their old positions, making
    // room for those still on the bridge. Travel itself stays physical.
    guide.x = p.x;
    guide.z = p.z + p.direction * (p.edge + f.halfDepth + 2.4);
    f.toward.x = p.x;
    f.toward.z = guide.z + 20 * p.direction;
    return true;
  }
  private direct(b: Battle, f: EnemyLine, targets: Contact[]) {
    const { unit: u, at, guide } = f;
    const age = b.time - f.joined;
    // A trapped remnant must not pin a wave forever. If the flag has
    // been cut off for too long the survivors disengage by the normal route.
    const pitched = !!b.rivalCamp;
    if (!u.post && (age > (pitched ? 195 : 160) || f.stalled > 24)) {
      u.retreat = true;
      this.command.report.extracted++;
      return;
    }
    const mark = f.mark,
      escort = f.party;
    let target = targets.find((p) => p.id === f.target);
    let nearest = Infinity;
    for (const p of targets) {
      const d = dist2(p, at);
      if (d < nearest && d < 32 * 32 && !p.routing) {
        nearest = d;
        target = p;
      }
    }
    const dist = target ? separation(target, at) : Infinity;
    const goal = f.goal,
      bounds = arena(b.map);
    const occupied = !!mark && (dist2(at, mark) < 4.1 ** 2 || (f.occupied >= 8 && dist2(at, mark) < 7 ** 2));
    const fast = u.cavalry;
    let turn = false;
    // A real contact, assigned objective or defence of camp overrides the
    // approach. Do not march back to an abandoned waypoint after fighting.
    let axis = u.axis;
    if (axis) {
      const protectedOrder = f.position && f.position.task !== 'Form line' && f.position.task !== 'Screen';
      if (dist < 41 || age > axis.limit || f.stalled > 3 || f.contacts || f.engaged ||
          mark || escort || u.post || protectedOrder || f.passage) {
        u.axis = axis = undefined;
      } else if (at.z >= axis.z || dist2(at,axis)<5**2) {
        if (!f.arrivedAt) f.arrivedAt=b.time;
        if (b.time-f.arrivedAt >= axis.wait) u.axis = axis = undefined;
      }
    }
    if (axis) {
      goal.x=axis.x;
      goal.z=axis.z;
      turn=axis.wheel;
    } else if (f.position) {
      goal.x = f.position.x;
      goal.z = f.position.z;
    } else if (u.post) {
      // Posted infantry holds the village. Riders may intercept nearby
      // companies but return to the post once they leave the perimeter.
      const intercept = fast && target && !target.routing && dist2(target, u.post) < 38 ** 2;
      const to = intercept ? target! : u.post;
      goal.x = to.x;
      goal.z = to.z;
    } else if (escort) {
      const lead = escort.moving ? Math.min(6, escort.speed * 1.1) : 0;
      goal.x = escort.x + Math.sin(escort.angle) * lead;
      goal.z = escort.z - Math.cos(escort.angle) * lead;
    } else if (mark) {
      goal.x = mark.x;
      goal.z = mark.z;
    } else if (!target || f.order === 'breakthrough') {
      goal.x = clamp(u.approach * 0.62, -41, 41);
      goal.z = bounds.rear + 14;
    } else {
      const side = left(u.approach || at.x);
      // Riders keep the outside lane until abreast of the company. Their
      // charge is against a real formation, not an invisible exit trigger.
      turn = f.order === 'turn' && at.z < target.z - 9 && dist > 21 && age < 78;
      const shift = turn ? side * (fast ? 22 : 17) : 0;
      goal.x = target.x + shift;
      goal.z = target.z + (turn ? 1 : 2);
    }
    goal.x = clamp(goal.x, bounds.left + f.halfWidth + 2, bounds.right - f.halfWidth - 2);
    const range = separation(goal, at);
    const sit = (!!axis && !!f.arrivedAt) || (!!f.position && range < 3) || (!!u.post && range < 3) || occupied || (!!escort && range < 2);
    if (sit && !f.holdSince) f.holdSince = b.time;
    if (!sit) f.holdSince = 0;
    if (sit) f.passage = undefined;
    else if (river(b.map) && this.cross(b, f)) return;
    const close = f.contacts >= Math.min(4, f.alive * 0.12) || dist < 8;
    const face = target && dist < 59 ? target : goal;
    const first = !f.engaged;
    const passed = at.z > goal.z + 8;
    const contact =
      target &&
      dist < enemyBand(b.enemyDrill, u.guard) * 0.8 &&
      (f.order !== 'breakthrough' || dist < 14) &&
      (!mark || range < 31 || dist < 15);
    const fire =
      !fast && !f.battery && contact && !target?.routing && !close && !passed && age < (pitched ? 155 : 108);
    if (fire && first && !sit) {
      f.engaged = b.time;
      f.until =
        b.time +
        (pitched
          ? this.command.method === 'rush'
            ? 24
            : 35
          : this.command.method === 'rush'
            ? 4.1
            : u.salvos === 3
              ? 23.7
              : 13.6);
      f.nextVolley = b.time + 1.25;
      guide.x = at.x;
      guide.z = at.z;
    }
    if (close) f.until = 0;
    // When there is no exchange, move up instead of waiting on a
    // blocked sightline or continuing to face a fleeing company.
    if (pitched && f.engaged && (target?.routing || dist > 54 || (!f.discharged && b.time > f.engaged + 7)))
      f.until = 0;
    const dress = f.engaged && b.time < f.until && !close && dist < 56;
    if (sit) {
      f.motion = 'guard';
      // The centre stays on the flag, facing pressure. Surviving files
      // turn in place instead of chasing men out of the objective.
      guide.x = axis ? at.x : goal.x;
      guide.z = axis ? at.z : goal.z;
      if (!f.nextVolley) f.nextVolley = b.time + 0.85;
    } else if (dress) {
      f.motion = b.time < f.engaged + 0.84 ? 'form' : 'volley';
    } else {
      f.motion = turn ? 'wheel' : mark || escort ? 'occupy' : dist < 23 ? 'close' : 'advance';
    }
    if (f.halted) {
      f.speed = 0;
      if (target && dist < (f.battery ? 100 : 47)) {
        f.toward.x = target.x;
        f.toward.z = target.z;
      } else {
        f.toward.x = guide.x;
        f.toward.z = guide.z + 16;
      }
      if (b.time - f.nextVolley > 1.28) f.nextVolley += enemySignal * (1 - enemySkill(u.level) * 19 * 0.007);
      return;
    }
    const rate =
      !fast && dist < enemyBand(b.enemyDrill, u.guard) + 6
        ? marchInContact
        : at.z + f.halfDepth < -56
          ? 5.6 + Math.min(1, (-at.z - 56) / 24) * 1.8
          : fast
            ? enemyHorsePace
            : 2.92;
    // Waypoints come from the physical centre. Never let the guide outrun
    // stragglers indefinitely, even in mud, fog or a bottleneck.
    const lag = separation(at, guide);
    const lead = f.stalled > 1.25 ? 16 : f.dressed > 0.46 ? 11 : at.z < -56 ? 6 : 3.5;
    if (lag > lead) {
      guide.x = at.x + ((guide.x - at.x) * lead) / lag;
      guide.z = at.z + ((guide.z - at.z) * lead) / lag;
    }
    f.speed = rate * (f.motion === 'close' ? 1 : f.dressed > 0.66 ? 0.92 : lag > 3 ? 0.68 : 0.8);
    if (f.motion === 'close' && dist < 12 && !mark && !escort) f.speed = rate;
    // Steer the front gradually on the approach. The side of a line can
    // move laterally without crossing over its neighbour to turn around.
    const bearing = at.z < -48 ? goal : face;
    f.toward.x = guide.x + (bearing.x - at.x) * (at.z < -42 ? 0.36 : 1);
    f.toward.z = guide.z + (bearing.z - at.z);
    if (!target || dist > 57 || turn) {
      f.toward.x = guide.x;
      f.toward.z = guide.z + 22;
    }
  }
}
