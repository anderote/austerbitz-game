import { FieldStories } from './companions';
import { gradeOf, suitOf, suitNames, type Silk, type Suit, type Worth, valueOfUnit } from './spoils';
import { trophyCount, trophyBonus, colourTiming, fieldRole, colourRange, colourEscorts, checkEscorts, escortPost, freeRunners, assignment } from './colour-party';
import { trained } from './attaches';
import { setting, studied } from './studies';
import { assignDuty, SearchParty } from './staff-duty';
import type { Detachment } from './columns';
import { lineLimit } from './deployment';
import { commissioned } from './commissions';
import { type Temperament, type Colours, blankCitation } from './distinctions';
import { scene } from './road';
import { Conditions } from './conditions';
import type { Battle, Man, Mob, Squad, RecoveryParty } from './battle';
import { waterBonus, teamBonus, activeRank, standing } from './baggage';
import type { Arm } from './regiment';
import { inTrial } from './road';
import { Footpath } from './procession';
import { battery, corps, mounted } from './units';
import { clamp, dist2, ranks, type Point } from './world';

export type DutyReport = {
  escorted?: number;
  deliveries: number;
  lost: number;
  salvaged: number;
  supplies?: number;
  lostColours?: number;
  relieved: number;
  exhausted: number;
  screened: number;
};
export type Recovery = Point & {
  colours?: Silk;
  supplies: number;
  contested?: boolean;
  enemyHeld: number;
  mark: number;
  at: number;
  held: number;
  guard: number;
  name: string;
};
export type Cart = {
  fuse?:number;
  home?: Point;
  ride: Footpath;
  to: number;
  health: number;
  duration: number;
  last: number;
  load: boolean;
};

// Pool rounds within a company. Recruits only bring their own allotment.
export class FieldKit {
  returned = 0;
  serving = false;
  command?: Temperament;
  unbroken = false;
  ammo = 0;
  max = 0;
  fatigue = 0;
  cohesion = 100;
  smoke = 0;
  mud = 0;
  flank = 0;
  rear = 0;
  press = 0;
  reserve = false;
  priority = false;
  resting = false;
  blocked = 0;
  screened = 0;
  readyAt = 0;
  tired = false;
  private lastFire = 0;
  private effort = 0;
  readonly carried: number;
  constructor(
    readonly arm: Arm,
    men: Man[],
    reserve = false,
  ) {
    this.reserve = reserve;
    this.carried = mounted(arm) ? 0 : arm === 'gatling' ? 210 : battery(arm) ? 30 : 27;
    this.arrive(men);
  }
  arrive(men: Man[]) {
    const extra = this.carried * men.filter((m) => m.ranged).length;
    this.max += extra;
    this.ammo += extra;
  }
  get fraction() {
    return this.max ? this.ammo / this.max : 1;
  }
  get burden() {
    return clamp((this.fatigue - 29) / 71, 0, 1);
  }
  get pace() {
    return 1 - this.burden * 0.24 - (100 - this.cohesion) * (corps(this.arm) === 'Infantry' ? 0.0003 : 0.00083);
  }
  get cycle() {
    return 1 + this.burden * 0.35 + (100 - this.cohesion) * 0.0018;
  }
  get sight() {
    return 1 - this.smoke * 0.22;
  }
  get morale() {
    return this.burden * 0.46 + (100 - this.cohesion) * 0.004;
  }
  get state() {
    return this.rear > 0
      ? 'Rear exposed'
      : this.flank > 0
        ? 'Flanked'
        : this.cohesion < 32
          ? 'Scattered'
          : this.fatigue >= 78
            ? 'Exhausted'
            : this.blocked > 0
              ? 'Line screened'
              : this.smoke > 0.37
                ? 'Smoke'
                : this.fatigue >= 51
                  ? 'Winded'
                  : this.mud > 0.48
                    ? 'In mud'
                    : this.resting
                      ? 'Resting'
                      : 'Steady';
  }
  hit(s: Squad, angle: number, fatal: boolean) {
    const square = s.formation === 'square' || !!s.position;
    const facing = Math.cos(angle - s.order.angle);
    const shock = square || facing < -0.66 ? 0 : facing > 0.62 ? 1 : 0.5;
    if (!s.routing && shock === 1) this.rear = 3.2;
    else if (!s.routing && shock) this.flank = 3.2;
    this.press = 2.25;
    this.cohesion = Math.max(0, this.cohesion - (fatal ? 1.07 : 0.19) * (1 + shock));
    return 1 + shock * 0.68 + this.morale;
  }
  engage() {
    this.effort++;
    this.press = 1.6;
  }
  fire() {
    this.ammo = Math.max(0, this.ammo - 1);
  }
  update(b: Battle, s: Squad, air: Conditions, dt: number) {
    const n = s.men.length;
    if (!n) return;
    const move = Math.min(1, s.marching / n),
      // In clear ground a minute at the walk should leave a company fresh.
      base = mounted(this.arm) ? 0.62 : battery(this.arm) ? 0.56 : 0.48;
    const hit = this.press > 0;
    const rounds = (s.shots - this.lastFire) / Math.max(1, this.max / Math.max(1, this.carried));
    this.lastFire = s.shots;
    const rest = move < 0.08 && !hit && !s.firing && !rounds;
    this.smoke = air.density(s.at);
    this.mud = air.mud(s.at);
    this.resting = rest && this.fatigue > 3 && b.time >= this.readyAt;
    const running =
      s.order.run && !s.routing && !s.refit && !s.charge && s.steel?.mode !== 'charge' && !battery(this.arm);
    const strain =
      move * base * (running ? 4 : 1) * (1 + this.mud * 0.45) +
      Number(hit) * 0.38 +
      (s.surge > 0.1 ? 0.7 : 0);
    const recovery = this.resting
      ? s.refit || b.nearWard(s.at)
        ? 3.8
        : 2.05 + 0.18 * s.fifes + 0.16 * s.medics
      : 0.12;
    const water = this.resting && b.issue.detail === 'water' ? waterBonus(activeRank(b.c, 'water')) : 0;
    const mount = mounted(this.arm) ? activeRank(b.c, 'remounts') : 0;
    const ration = b.issue.ration === 'hearty' ? 0.83 : b.issue.ration === 'lean' ? 1.14 : 1;
    const exertion = rounds * (this.arm === 'gatling' ? 0.15 : 0.95) + (1.15 * this.effort) / n + strain * dt;
    this.effort = 0;
    this.fatigue = clamp(
      this.fatigue +
        exertion *
          (1 - 0.06 * mount) *
          ration *
          (1 - 0.05 * (trained(b.c, 'cadence') + trained(b.c, 'anthem'))) -
        recovery *
          (1 + water / 100) *
          (1 + 0.1 * trained(b.c, 'rest')) *
          dt *
          (this.command === 'patient' ? 1.15 : 1),
      0,
      100,
    );
    this.tired ||= this.fatigue >= 78;
    if (rounds > 0 || s.firing || move > 0.1 || hit) this.readyAt = b.time + 1.6;
    const restore = (s.officer ? 2.15 : 1.08) + 0.45 * s.support + s.drums * 0.65 + s.flags.length * 0.34;
    this.cohesion = clamp(
      this.cohesion +
        dt *
          ((hit ? 0.2 : 1) * restore * (1 - move) -
            move * (s.routing ? 5.5 : running ? 0.95 : 0.42) -
            this.burden * 0.24),
      0,
      100,
    );
    this.rear = Math.max(0, this.rear - dt);
    this.flank = Math.max(0, this.flank - dt);
    this.press = Math.max(0, this.press - dt);
    this.blocked = Math.max(0, this.blocked - dt);
  }
}

// Each cart has one path, an outbound manifest, and a vulnerable return.
// Reserves exchange orders through the same movement checks as player commands.
export class FieldDuty {
  readonly air: Conditions;
  readonly stories:FieldStories;
  readonly citations = blankCitation();
  readonly carts: Cart[] = [];
  readonly drops: Recovery[] = [];
  readonly depot: Point;
  readonly depots: Point[];
  readonly search: SearchParty;
  private spare = false;
  private pair = -1;
  private queue: number[] = [];
  teams: number;
  loads: number;
  delivered = 0;
  lost = 0;
  lastCollector = -1;
  recovered = 0;
  reliefs = 0;
  private nextRelief = 0;
  private nextLoad = 0;
  private serial = 0;
  private tick = 0;
  constructor(readonly b: Battle) {
    this.stories=new FieldStories(b);
    this.air = new Conditions(b);
    for (const s of b.squads) s.kit.serving = b.onField(s.id);
    const r = activeRank(b.c, 'wagons');
    const team = b.issue.detail === 'teamsters' ? activeRank(b.c, 'teamsters') : 0;
    this.teams =
      b.hasCamp && standing(b.c, 'wagons') && !inTrial(b.c, 'isolated')
        ? 2 + teamBonus(team) + trained(b.c, 'teams') + Math.floor(r / 2)
        : 0;
    this.loads = this.teams
      ? Math.ceil(
          ((b.party?.ids.length ?? b.squads.length) + b.reinforcements.length) *
            (1.05 + 0.16 * (b.plan.waveCounts.length - 2)),
        ) +
        3 * trained(b.c, 'cargo') +
        2 * trained(b.c, 'proof') +
        Math.round(r * 4) +
        Math.round(3 * team) +
        4 * commissioned(b.c, 'drivers') +
        2 * b.c.tech.train
      : 0;
    const w = b.base.find((s) => s.id === 'wagons') ?? b.ward;
    const forward = setting(b.c, 'forward'),
      split = setting(b.c, 'contracts');
    this.depot = b.roads.space({ x: w.x, z: w.z - 5 - forward * 18 });
    this.depots = split
      ? [-1, 1].map((side) => b.roads.space({ x: this.depot.x + side * 26, z: this.depot.z }))
      : [this.depot];
    const load = setting(b.c, 'carpentry');
    if (this.teams) this.loads = Math.max(1, this.loads + (load === 1 ? 2 : load === 2 ? -2 : 0) - forward);
    this.spare = !!studied(b.c, 'spares');
    this.search = new SearchParty(b);
    assignDuty(b);
    this.pair = setting(b.c, 'signals') - 1;
    if (!b.squads[this.pair]?.men.length) this.pair = -1;
    for (const key of ['survey', 'rotation'] as const) {
      const id = setting(b.c, key) - 1,
        s = b.squads[id];
      if (!s?.men.length || !b.onField(id) || s.queue.length || s.order.station || id === this.pair) continue;
      if (this.pair >= 0 && corps(s.kit.arm) !== corps(b.squads[this.pair].kit.arm)) continue;
      s.kit.reserve = true;
      this.queue.push(id);
    }
    this.air.pulse(0.25);
  }
  get ready() {
    return standing(this.b.c, 'wagons') && this.teams > 0;
  }
  travelling(id: number) {
    return this.carts.find((w) => w.to === id);
  }
  request(id: number) {
    const s = this.b.squads[id];
    if (
      !s ||
      !s.men.length ||
      !s.kit.max ||
      s.kit.fraction >= 0.96 ||
      this.travelling(id) ||
      !this.ready ||
      !this.loads
    )
      return false;
    s.kit.priority = !s.kit.priority;
    this.nextLoad = 0;
    return true;
  }
  // A single manual order always takes precedence over automatic rotation.
  reserve(id: number) {
    const s = this.b.squads[id];
    if (!s || !s.men.length || s.routing || s.refit || s.order.station || s.queue.length) return false;
    s.kit.reserve = !s.kit.reserve;
    return true;
  }
  private rotate() {
    const { b } = this;
    const idle = (s: Squad) =>
      s.men.length > 0 &&
      !s.refit &&
      !s.queue.length &&
      !s.routing &&
      !s.order.station &&
      !s.groundTarget &&
      !s.marked &&
      !b.wardQueue.has(s.id) &&
      s.marching < s.men.length * 0.12;
    this.queue = this.queue.filter(
      (id) => b.squads[id].kit.reserve && b.squads[id].men.length && !b.squads[id].routing,
    );
    if (!b.squads[this.pair]?.men.length) this.pair = -1;
    for (const back of b.squads) {
      const queued = this.queue.indexOf(back.id);
      if (queued > 0) continue;
      const k = back.kit;
      if (
        !k.reserve ||
        !idle(back) ||
        k.fatigue > 35 ||
        k.fraction <= 0.55 ||
        k.cohesion < 68 ||
        k.press ||
        back.firing
      )
        continue;
      let old: Squad | undefined,
        best = 0;
      for (const s of b.squads) {
        if (
          (queued === 0 && this.pair >= 0 && s.id !== this.pair) ||
          (queued < 0 && this.queue.length > 0 && s.id === this.pair) ||
          !idle(s) ||
          s.kit.reserve ||
          corps(k.arm) !== corps(s.kit.arm) ||
          back.men.length < s.men.length * 0.66
        )
          continue;
        if (s.kit.fatigue < (queued === 0 ? 60 : 75) && s.kit.fraction > 0.04 && s.kit.cohesion > 24)
          continue;
        const d = dist2(s.at, back.at);
        if (d > (queued === 0 ? 110 : 65) ** 2) continue;
        const score = 120 + s.kit.fatigue + (1 - s.kit.fraction) * 65 - d * 0.028;
        if (score > best) {
          best = score;
          old = s;
        }
      }
      if (!old) continue;
      if (
        b.moveGroup(
          [
            { id: old.id, to: { ...back.order } },
            { id: back.id, to: { ...old.order } },
          ],
          false,
          false,
          true,
        ) !== 2
      )
        continue;
      k.reserve = false;
      old.kit.reserve = true;
      this.reliefs++;
      if (queued === 0) {
        this.queue.shift();
        this.pair = back.id;
      }
      this.nextRelief = b.time + (queued === 0 && studied(b.c, 'rotation') ? 20 : 8);
      b.message(ranks[back.id] + ' relieves ' + ranks[old.id] + ' · Falling back to rest');
      return;
    }
  }
  // Recoveries live on the field, never in a shared three-slot inventory.
  // Cache contents stack locally, so a rout drops baggage without spawning
  // a separate object for every soldier in a 144-man formation.
  readonly prizes = new Map<Colours, Man>();
  readonly recaptured = new Map<Mob, Silk>();
  private readonly dismounted = new WeakSet<Detachment>();
  carryingPrize(p: Man) {
    return !!p.prize;
  }
  private readonly issued = new Set<string>();
  private readonly routed = new WeakSet<Detachment>();
  private readonly spilled = new WeakSet<Detachment>();
  private readonly heartened = new Set<string>();
  private readonly seekers = new Map<Mob, Point>();
  private readonly rallyAt = new Map<Colours, number>();
  private scattered = 0;
  supplies = 0;
  lostColours = 0;
  private key(f: Silk) {
    return [f.wave, f.enemy, f.number, !!f.corrupt, f.suit].join('/');
  }
  drop(p: Point, name: string, separate = false, supplies = 2) {
    const { b } = this;
    const front = lineLimit(b.map, true, Math.abs(p.x));
    const spot = b.roads.space({ x: p.x, z: Math.max(front + 1, p.z) });
    if (!separate) {
      const nearby = this.drops.find((q) => !q.colours && dist2(q, spot) < 9 ** 2 && b.roads.clear(q, spot));
      if (nearby) {
        nearby.supplies += supplies;
        nearby.name = 'Baggage';
        return nearby;
      }
    }
    const item: Recovery = {
      x: spot.x,
      z: spot.z,
      at: b.time,
      mark: ++this.serial,
      held: 0,
      enemyHeld: 0,
      guard: -1,
      name,
      supplies,
    };
    this.drops.push(item);
    return item;
  }
  // The headquarters standard is secured at the exit. It belongs to the
  // last escort and is independent of individual battalion flags in waves.
  returnStandard(p: Point & { guard: number }, number: number) {
    const guard = this.b.squads[p.guard];
    if (!guard) return;
    const man = guard.men.filter((m) => m.hp > 0).sort((a, b) => dist2(a, p) - dist2(b, p))[0];
    if (!man) return;
    this.citations.colours.push({
      day: this.b.c.night,
      company: guard.id,
      man: man.man.id,
      enemy: scene(this.b.map)?.rival ?? 'Russian',
      number,
      suit: 'foot',
      grade: 2,
    });
  }
  private loose(p: Point, f: Silk) {
    const item = this.drop(
      p,
      (f.corrupt ? 'Black' : f.enemy) + ' ' + f.number + ' · ' + suitNames[suitOf(f)],
      true,
      0,
    );
    // Do not copy the previous captor or day into a new award.
    const { enemy, number, corrupt, wave, suit, grade } = f;
    item.colours = { enemy, number, corrupt, wave, suit, grade };
    return item;
  }
  standard(
    p: Point,
    number: number,
    corrupt = false,
    suit: Suit = 'foot',
    grade: Worth = corrupt ? 2 : 1,
    enemy = scene(this.b.map)?.rival ?? 'Russian',
  ) {
    const f: Silk = {
      enemy,
      number,
      wave: this.b.wave || 1,
      suit,
      grade,
      ...(corrupt ? { corrupt: true as const } : {}),
    };
    const key = this.key(f);
    if (this.issued.has(key)) return;
    this.issued.add(key);
    return this.loose(p, f);
  }
  private regiment(m: Mob) {
    const t = m.troop!,
      u = t.unit;
    if (this.dismounted.has(u)) return;
    this.dismounted.add(u);
    const suit = t.role === 'crew' ? 'gun' : u.cavalry ? 'horse' : 'foot';
    const grade = suit === 'gun' ? (u.size >= 4 ? 3 : 2) : valueOfUnit(u);
    this.standard(m, u.number, false, suit, grade, u.rival);
    u.colours = false;
  }
  private reclaim(m: Mob) {
    const flag = this.recaptured.get(m);
    if (!flag) return;
    this.recaptured.delete(m);
    this.loose(m, flag);
  }
  scatter(m: Mob) {
    const t = m.troop!;
    this.reclaim(m);
    if (this.b.orders?.pact || m.z < lineLimit(this.b.map, true, Math.abs(m.x)) - 6) return;
    if (!this.routed.has(t.unit)) {
      this.routed.add(t.unit);
      if (!this.spilled.has(t.unit)) {
        this.spilled.add(t.unit);
        this.drop(m, t.role === 'crew' ? 'Limber' : 'Abandoned packs', false, t.role === 'crew' ? 4 : 2);
      }
    }
    if (t.role === 'standard' || t.guidon || (t.role === 'crew' && t.unit.colours)) this.regiment(m);
  }
  abandon(m: Mob) {
    this.reclaim(m);
    const t = m.troop;
    if (t) {
      const u = t.unit;
      if (t.role === 'standard' || t.guidon || (t.role === 'crew' && t.file === 0)) this.regiment(m);
      if (
        !this.routed.has(u) &&
        (t.role === 'officer' ||
          t.role === 'crew' ||
          u.lost === u.size ||
          u.lost % (u.cavalry ? 16 : 36) === 0)
      ) {
        const last = u.lost === u.size;
        if (last) this.spilled.add(u);
        this.drop(
          m,
          t.role === 'crew' ? 'Limber' : t.role === 'horse' ? 'Saddlebags' : 'Supply chest',
          false,
          t.role === 'crew' || last ? 2 : 1,
        );
      }
    } else if (
      m.kind === 'marshal' ||
      m.kind === 'captain' ||
      m.kind === 'brute' ||
      ++this.scattered % 38 === 0
    ) {
      this.drop(m, 'Lost provisions', false, m.kind === 'marshal' ? 5 : m.kind === 'captain' ? 2 : 1);
    }
  }
  seek(m: Mob) {
    return m.troop?.unit.retreat ? undefined : this.seekers.get(m);
  }
  private rivals(p: Point, flag: Silk, escort?: Man) {
    if (!flag.corrupt && this.b.rescueRoutes.swarmed(p)) return;
    // A small colour guard can break ranks to retrieve a flag. Leave
    // the rest of each formation under its commander's orders.
    let closest: Mob | undefined,
      gap = Infinity;
    for (const m of this.b.hostiles.near(p, 16)) {
      if (m.health <= 0 || m.troop?.unit.retreat || this.recaptured.has(m)) continue;
      if (flag.corrupt ? !m.echo : !m.troop || (m.troop.unit.rival ?? flag.enemy) !== flag.enemy) continue;
      if (
        m.gun || m.gunPost || m.troop?.role === 'crew' ||
        m.troop?.role === 'standard' ||
        m.troop?.guidon ||
        m.echo?.role === 'flag'
      )
        continue;
      const d = dist2(m, p);
      if (d >= 16 ** 2 || d >= gap || this.seekers.has(m) || !this.b.roads.clear(m, p) ||
          !flag.corrupt && this.b.rescueRoutes.exposed(m, p)) continue;
      gap = d;
      closest = m;
    }
    if (closest) this.seekers.set(closest, escort ?? p);
    return gap < (escort ? 1.85 : 2.8) ** 2 ? closest : undefined;
  }
  private enemyTakes(m: Mob, f: Silk) {
    this.recaptured.set(m, f);
    this.seekers.delete(m);
    this.b.message(
      (f.corrupt ? 'The risen' : 'The enemy') + ' recovered No. ' + f.number + ' · Take it back',
      true,
    );
  }
  settle() {
    // Resolve the last casualty even on the tick that ends the field.
    for (const [flag, man] of this.prizes)
      if (man.hp <= 0 || this.b.squads[flag.company].routing) this.lose(flag, man);
  }
  private lose(f: Colours, p: Man, m?: Mob) {
    this.prizes.delete(f);
    delete p.prize;
    this.rallyAt.delete(f);
    const i = this.citations.colours.indexOf(f);
    if (i >= 0) this.citations.colours.splice(i, 1);
    const s = this.b.squads[f.company];
    s.heldColours--;
    this.lostColours++;
    if (m) this.enemyTakes(m, f);
    else {
      this.loose(p, f);
      this.b.message(ranks[s.id] + ' dropped the captured colours · No. ' + f.number, true);
    }
  }
  // One runner per drop, including on the march. Share the movement loop with
  // recovery of our own colours so the original file stays reserved.
  private readonly reaches: number[] = [];
  private volunteer(drop: Recovery, cleanup = false) {
    const b = this.b;
    if (drop.colours && !this.reaches.length)
      for (const s of b.squads) this.reaches[s.id] = colourRange(b, s);
    const range = drop.colours ? Math.max(16, ...this.reaches) : cleanup ? 16 : 8;
    let best = Infinity,
      runner: Man | undefined;
    for (const q of b.friends.near(drop, range)) {
      if (
        q.wing ||
        q.gun || q.gunPost || q.hp <= 0 ||
        q.fled ||
        q.torchPost ||
        (q.tossUntil ?? 0) > b.time ||
        q.shot ||
        q.pursuit ||
        q.thrust ||
        fieldRole(q) !== 'private' ||
        q.prize
      )
        continue;
      const s = b.squads[q.man.company],
        d = dist2(q, drop);
      if (
        d >= best ||
        d > (drop.colours ? this.reaches[s.id] : range) ** 2 ||
        freeRunners(s) <= 0 || assignment(s, q) ||
        s.routing ||
        s.fleeing ||
        s.fallenColours ||
        s.refit ||
        s.order.station ||
        s.steel ||
        s.charge ||
        !b.onField(s.id) ||
        battery(b.c.companies[s.id].arm) ||
        (this.search.busy && this.search.company === s.id) ||
        b.rescueRoutes.exposed(q, drop) ||
        !b.roads.clear(q, drop) ||
        !b.roads.clear(drop, q.path[0] ?? q.goal)
      )
        continue;
      runner = q;
      best = d;
    }
    if (runner) {
      const squad = b.squads[runner.man.company];
      const party: RecoveryParty = { runner, drop, escorts: [] };
      (squad.parties ??= []).push(party);
      return party;
    }
  }
  private salvage(dt: number, cleanup = false) {
    const { b } = this;
    this.seekers.clear();
    this.reaches.length = 0;
    const outbound = new Map<Recovery, RecoveryParty>();
    const dispatch: RecoveryParty[] = [];
    const release = (party: RecoveryParty) => {
      const parties = b.squads[party.runner.man.company].parties!;
      parties.splice(parties.indexOf(party), 1);
    };
    // Give colours priority over nearby stores.
    const stores: Recovery[] = [];
    for (const s of b.squads)
      for (let i = (s.parties?.length ?? 0) - 1; i >= 0; i--) {
        const party = s.parties![i];
        checkEscorts(b, party);
        const { runner: q, drop } = party;
        if (
          q.gun || q.gunPost || q.hp <= 0 ||
          q.fled ||
          s.routing ||
          s.fleeing ||
          s.steel ||
          s.charge ||
          s.order.station ||
          s.refit ||
          (this.search.busy && this.search.company === s.id) ||
          q.prize ||
          !b.onField(s.id) ||
          !this.drops.includes(drop) ||
          !b.roads.clear(q, drop) ||
          !b.roads.clear(drop, q.path[0] ?? q.goal)
        )
          release(party);
        else outbound.set(drop, party);
      }
    this.settle();
    for (const [f, m] of this.prizes) {
      const rival = this.rivals(m, f, m);
      const held = rival ? (this.rallyAt.get(f) ?? 0) + dt : 0;
      if (held + 1e-8 >= colourTiming.reclaim) this.lose(f, m, rival);
      else this.rallyAt.set(f, held);
    }
    for (const [m] of this.recaptured) if (m.health <= 0 || m.troop?.unit.retreat) this.reclaim(m);
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const p = this.drops[i];
      const party = outbound.get(p);
      if (b.ice?.open(p.x, p.z)) {
        if (party) release(party);
        this.drops.splice(i, 1);
        continue;
      }
      // Check the danger before dispatch, not while the party is running
      // or physically holding the prize. Contact with a rival still contests it.
      if (!party && !p.held && b.rescueRoutes.swarmed(p)) {
        p.contested = true;
        p.held = p.enemyHeld = 0;
        continue;
      }
      let man: Man | undefined,
        best = colourTiming.touch ** 2 + 1e-8;
      for (const q of b.friends.near(p, colourTiming.touch)) {
        if (
          q.wing ||
          (this.search.seconds > 0 && this.search.busy && q.man.company === this.search.company) ||
          q.gun || q.gunPost || q.hp <= 0 ||
          q.fled ||
          (party && party.runner !== q) ||
          q.prize ||
          (p.colours && fieldRole(q) === 'bearer') ||
          b.squads[q.man.company]?.fallenColours?.runner === q ||
          escortPost(b.squads[q.man.company]?.fallenColours, q) ||
          (!party && assignment(b.squads[q.man.company], q)) ||
          q.torchPost ||
          q.pursuit ||
          b.squads[q.man.company]?.routing
        )
          continue;
        const d = dist2(q, p);
        if (!party && (q.awayFromFile || q.moving)) continue;
        if (d < best && b.roads.clear(p, q)) {
          best = d;
          man = q;
        }
      }
      const s = man && b.squads[man.man.company];
      const f = p.colours;
      const foe = f && b.time - p.at >= colourTiming.guardDelay ? this.rivals(p, f) : undefined;
      // A defender can block physical contact with the pole. Keep the runner
      // committed and pause both clocks while they fight at the colours.
      const runner = party?.runner;
      const contest = foe && runner && (dist2(runner, p) <= 2.8 ** 2 ||
        party?.escorts.some(e => dist2(e.man, p) <= 2.8 ** 2));
      p.contested = !!(foe && (man || contest));
      if (!party && !man) {
        if (f) {
          const next = this.volunteer(p);
          if (next) dispatch.push(next);
        } else stores.push(p);
      }
      if (p.contested) continue;
      if (!man || (!f && p.guard !== s?.id)) p.held = 0;
      p.guard = s?.id ?? -1;
      if (foe) {
        if ((p.enemyHeld += dt) + 1e-8 >= colourTiming.reclaim) {
          if (party) release(party);
          this.drops.splice(i, 1);
          this.enemyTakes(foe, f!);
        }
        continue;
      }
      p.enemyHeld = 0;
      if (!man || !s) continue;
      p.held += f ? Math.min(dt, b.time - p.at) : dt;
      if (p.held + 1e-8 < (f ? colourTiming.capture : 0.48)) continue;
      this.drops.splice(i, 1);
      if (party) release(party);
      if (f) {
        const trophy = { ...f, day: b.c.night, company: s.id, man: man.man.id };
        this.citations.colours.push(trophy);
        this.prizes.set(trophy, man);
        this.stories.standard(man,trophy.number);
        man.prize = true;
        s.heldColours++;
        const k = this.key(f);
        if (!this.heartened.has(k)) {
          this.heartened.add(k);
          s.morale = Math.min(100, s.morale + 10 + 2 * gradeOf(f));
        }
        b.message(ranks[s.id] + ' took ' + p.name + ' · ' + trophyBonus(trophyCount(s)) + ' · Elite bearer ' + man.man.name, true);
      } else {
        this.recovered++;
        this.lastCollector = s.id;
        this.supplies += p.supplies;
        const add = Math.min(s.kit.max - s.kit.ammo, Math.ceil(0.6 * s.kit.max));
        if (add > 0) {
          s.kit.ammo += add;
          s.kit.priority = false;
        } else this.loads++;
        b.message(
          ranks[s.id] + ' · +' + p.supplies + ' supplies · ' + (add > 0 ? add + ' rounds' : 'One wagon load'),
        );
      }
      b.effects.push({ kind: 'rally', x: p.x, z: p.z, ci: s.id });
    }
    for (const p of stores) {
      const next = this.volunteer(p, cleanup);
      if (next) dispatch.push(next);
    }
    // Assign separate pickups first. Spare hands guard exposed runners.
    for (const party of dispatch) {
      const { runner, drop } = party;
      const s = b.squads[runner.man.company];
      if (freeRunners(s) > 0)
        party.escorts = colourEscorts(b, s, runner, drop, drop.colours ? this.reaches[s.id] : cleanup ? 16 : 8, !drop.colours);
    }
  }
  private dispatch() {
    const { b } = this;
    if (!this.ready || !this.loads || this.carts.length >= this.teams) return;
    let target: Squad | undefined,
      score = 0;
    for (const s of b.squads) {
      const k = s.kit;
      if (!s.men.length || !k.max || s.routing || this.travelling(s.id) || (!k.priority && k.fraction > 0.5))
        continue;
      const urgency = (k.priority ? 2 : 0) + 1 - k.fraction + (s.firing ? 0.13 : 0);
      if (urgency > score) {
        target = s;
        score = urgency;
      }
    }
    if (!target) return;
    target.kit.priority = false;
    const home = this.depots.reduce((a, p) => (dist2(p, target.at) < dist2(a, target.at) ? p : a));
    this.carts.push({
      home,
      ride: this.haul(home, target.at),
      to: target.id,
      health: 100,
      duration: 0,
      last: b.time,
      load: true,
    });
    this.nextLoad = b.time + 1.5;
    this.loads--;
  }
  private haul(start: Point, end: Point) {
    return new Footpath(
      start,
      [{ x: end.x, z: end.z }],
      7.25 +
        0.6 * activeRank(this.b.c, 'wheels') +
        activeRank(this.b.c, 'wagons') * 0.4 +
        0.7 * commissioned(this.b.c, 'drivers'),
      true,
    );
  }
  // A team cut down by infantry still leaves a recoverable load. Burning
  // powder is a separate hazard. An empty cart can never explode.
  ignite(cart:Cart) {
    if(cart.fuse||!cart.load||cart.health<=0)return;
    cart.fuse=this.b.time+3.5;
    cart.ride.moving=false;
    this.b.message('Ammunition on fire · Clear the wagon!',true);
  }
  shell(p:Point,radius:number,power:number){
    for(const cart of this.carts){
      const d=Math.sqrt(dist2(p,cart.ride));
      if(d>radius+1.1||!this.b.cover.clear(p,cart.ride))continue;
      const impact=power*(1-d/(radius+1.1));
      if(impact>=4)this.ignite(cart);
      cart.health-=impact*6;
    }
  }
  private convey(dt: number) {
    const { b } = this;
    for (let i = this.carts.length - 1; i >= 0; i--) {
      const cart = this.carts[i],
        r = cart.ride;
      if(cart.fuse){
        if(b.time>=cart.fuse||b.ice?.open(r.x,r.z)){
          this.carts.splice(i,1);
          this.lost++;
          this.teams--;
          if(!b.ice?.open(r.x,r.z))b.powderBlast(r);
        }
        continue;
      }
      cart.duration += dt;
      r.advance(b.roads, dt * this.air.haul(r));
      if (b.time - cart.last >= 0.25) {
        const threat = b.pressureAt(r, 3.5);
        cart.health -= Math.min(16, threat * 2) * (b.time - cart.last);
        cart.last = b.time;
      }
      if (b.ice?.open(r.x, r.z) || cart.health <= 0) {
        if (cart.load && this.spare) {
          this.loads++;
          this.spare = false;
          b.message('Spare team recovered the wagon load');
        } else if (cart.load) this.drop(r, 'Lost wagon', true);
        this.lost++;
        this.teams--;
        this.carts.splice(i, 1);
        b.message('Supply team overrun!', true);
        continue;
      }
      if (cart.to < 0) {
        if (r.done || cart.duration > 75) {
          if (cart.load && this.ready) this.loads++;
          this.carts.splice(i, 1);
        }
        continue;
      }
      const s = b.squads[cart.to];
      if (s.men.length && dist2(r, s.at) < 8.2 ** 2) {
        const add = s.kit.max - s.kit.ammo;
        if (add) {
          s.kit.ammo = s.kit.max;
          this.delivered++;
          cart.load = false;
          b.effects.push({ kind: 'rally', x: r.x, z: r.z, ci: s.id });
        }
      } else if (s.men.length && cart.duration < 55) {
        if (r.done || dist2(s.at, r.stops[0]) > 11 ** 2) cart.ride = this.haul(r, s.at);
        continue;
      }
      cart.to = -1;
      cart.ride = this.haul(r, cart.home ?? this.depot);
      cart.duration = 0;
    }
  }
  // After victory volunteers can fetch supplies too. Existing escorts
  // finish without new wagon dispatches or automatic relief orders.
  collect(dt: number) {
    const before = this.search.stores;
    this.search.advance(dt);
    this.supplies += this.search.stores - before;
    this.tick += dt;
    if (this.tick < 0.24) return;
    this.salvage(this.tick, true);
    this.tick = 0;
  }
  update(dt: number) {
    const { b } = this;
    this.tick += dt;
    this.convey(dt);
    if (this.tick < 0.24) return;
    for(const {ride} of this.carts)if(ride.moving)this.air.wheel(ride);
    if(b.orders)for(const p of b.orders.traffic)if(p.present&&p.moving&&p.cargo==='train')this.air.wheel(p);
    this.air.pulse(this.tick);
    for (const s of b.squads) s.kit.update(b, s, this.air, this.tick);
    this.salvage(this.tick);
    if (b.time >= this.nextLoad) this.dispatch();
    if (b.time >= this.nextRelief) {
      this.nextRelief = b.time + 1;
      this.rotate();
    }
    this.tick = 0;
  }
  result(): DutyReport {
    return {
      escorted: this.search.escorted || undefined,
      deliveries: this.delivered,
      lost: this.lost,
      salvaged: this.recovered,
      supplies: this.supplies,
      lostColours: this.lostColours,
      relieved: this.reliefs,
      exhausted: this.b.squads.filter((s) => s.kit.tired).length,
      screened: this.b.squads.reduce((n, s) => n + s.kit.screened, 0),
    };
  }
}
