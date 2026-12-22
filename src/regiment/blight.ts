import { Unrest } from './unrest';
import type { Appearance, Battle, Man, Mob } from './battle';
import { arms, colours, type Campaign, type Soldier } from './regiment';
import { mounted, battery } from './units';
import { type Rival, uniforms } from './career';
import { scene, phase } from './road';
import { country } from './geography';
import { arena, dist2, clamp, ranks, water, type Point } from './world';
import { guardSection, fieldStrength } from './opposition';
import { countershot } from './flight';
import type { Cover } from './cover';
import type { Spatial } from './spatial';
import { setting } from './studies';
import { atCamp, standing } from './baggage';

// A named remnant keeps the original soldier's identity through recovery.
type Remnant = 'line' | 'flag' | 'drum' | 'captain' | 'straggler';
type File = { standard?: Mob; alive: boolean; number: number; dread: number };
export type Echo = {
  role: Remnant;
  coat: number;
  trim: number;
  medals: number;
  person?: Soldier;
  rival?: Rival;
  file?: File;
  aim: number;
  fired: number;
  target?: Man;
};
export type Source = Point & {
  kind: 'grave' | 'village';
  number: number;
  phase: 'quiet' | 'stirring' | 'rising' | 'spent' | 'sealed';
  wave: number;
  due: number;
  size: number;
  left: number;
  held: number;
  sleeping?: number;
  sent?: number;
  next: number;
};
export const originName = { grave: 'Mass grave', village: 'Abandoned village' };
export type Requiem = {
  named: number[];
  quieted: number[];
  riders: number; // Retained for earlier campaign reports.
  flags: number;
  sealed: number;
  awoken: number;
  blighted: number;
  cleansed: number;
  shades: number;
  lastShots: number;
  sleepers?: number;
  strays?: number;
  ceasefire?: boolean;
};
export function validCurse(c: Campaign, r?: Requiem) {
  const int = (n: number) => Number.isSafeInteger(n) && n >= 0 && n < 1e7;
  return (
    r === undefined ||
    (!!r &&
      [r.riders, r.flags, r.sealed, r.awoken, r.blighted, r.cleansed, r.shades, r.lastShots, r.sleepers ?? 0, r.strays ?? 0].every(int) &&
      (r.ceasefire === undefined || typeof r.ceasefire === 'boolean') &&
      Array.isArray(r.named) &&
      Array.isArray(r.quieted) &&
      new Set(r.named).size === r.named.length &&
      new Set(r.quieted).size === r.quieted.length &&
      r.quieted.every((k) => r.named.includes(k)) &&
      r.named.every((n) => int(n) && n > 0 && n < c.nextId))
  );
}
export function echoName(e: Echo) {
  if (e.person)
    return (
      e.person.name +
      ' · ' +
      ranks[e.person.company] +
      ' · ' +
      (e.medals ? e.medals + ' decorations' : 'Fallen')
    );
  return (
    (e.rival ? e.rival + ' · ' : '') +
    {
      line: 'Last volley',
      flag: 'Black standard',
      drum: 'Hollow drum',
      captain: 'Lost captain',
      straggler: 'Remnant',
    }[e.role] +
    (e.file ? ' · ' + e.file.number : '')
  );
}
export function identity(c: Campaign, m: Soldier): Echo {
  const co = c.companies[m.company],
    cloth = colours[c.livery];
  const role: Remnant = mounted(co.arm)
    ? 'straggler'
    : m.role === 'bearer'
      ? 'flag'
      : m.role === 'drummer' || m.role === 'fifer'
        ? 'drum'
        : m.role === 'officer'
          ? 'captain'
          : m.role === 'private' || m.role === 'sergeant'
            ? 'line'
            : 'straggler';
  const coat =
    mounted(co.arm) || battery(co.arm) || (co.arm === 'light' && c.livery === 'empire')
      ? arms[co.arm].hue
      : cloth.coat;
  return {
    role,
    person: m,
    coat,
    trim: co.arm === 'light' ? 0x9fcc49 : cloth.trim,
    medals: m.personal?.medals?.length ?? 0,
    aim: 0,
    fired: 0,
  };
}
function remnant(role: Remnant, rival?: Rival, file?: File): Echo {
  const u = rival ? uniforms[rival] : undefined;
  return {
    role,
    rival,
    coat: u?.coat ?? 0x303544,
    trim: u?.facing ?? 0x7f3150,
    file,
    medals: 0,
    aim: 0,
    fired: 0,
  };
}
export function formerEnemy(b: Battle, t: NonNullable<Mob['troop']>) {
  const role =
    t.role === 'horse' ? 'straggler' : t.role === 'standard' ? 'flag' : t.role === 'officer' ? 'captain' : 'line';
  return remnant(role, t.unit.rival ?? scene(b.map)?.rival ?? 'Russian');
}
export const curseCount = (c: Campaign) =>
  c.roster.reduce((n, m) => n + Number(!!m.curse && !m.fallen && m.returnDay > c.night), 0);
export const isolation = (c: Campaign) => (!standing(c, 'ward') ? 0 : (c.baggage?.isolation ?? 0));
export const isolationCost = (c: Campaign) => [16, 31, 50][c.baggage?.isolation ?? 0];
export function expandIsolation(c: Campaign) {
  const t = c.baggage,
    cost = isolationCost(c);
  if (!t || !standing(c, 'ward') || !cost || t.supplies < cost || !atCamp(c)) return false;
  t.supplies -= cost;
  t.isolation = (t.isolation ?? 0) + 1;
  return true;
}
export function purge(c: Campaign) {
  const t = c.baggage;
  if (!t || !atCamp(c) || !standing(c, 'ward') || t.supplies < 1) return 0;
  const group = c.roster
    .filter((m) => m.curse && !m.fallen && m.returnDay > c.night)
    .sort((a, b) => b.xp - a.xp)
    .slice(0, t.supplies * 8);
  for (const m of group) {
    delete m.curse;
    m.returnDay = 0;
  }
  t.supplies -= Math.ceil(group.length / 8);
  return group.length;
}
export class Blight {
  readonly report: Requiem = {
    named: [],
    quieted: [],
    riders: 0,
    flags: 0,
    sealed: 0,
    awoken: 0,
    blighted: 0,
    cleansed: 0,
    shades: 0,
    lastShots: 0,
  };
  readonly sources: Source[] = [];
  readonly unrest: Unrest;
  readonly unwell = new Map<number, { man: Man; due: number; warned: boolean }>();
  private readonly interred: Soldier[];
  private next = 0;
  private watch = 0;
  private round = 0;
  private serial = 0;
  readonly scale: number;
  readonly dread: number;
  readonly day: number;
  readonly isolation: number;
  constructor(private b: Battle) {
    const c = b.c;
    this.unrest = new Unrest(b, this);
    this.day = phase(c);
    this.isolation = isolation(c);
    const forces = fieldStrength(c);
    this.scale =
      c.difficulty === 'story'
        ? 0.2
        : clamp(clamp((forces.manpower - 849) / 960, 0, 1.92) * 0.54 + 0.35 * forces.training, 0, 1.3);
    this.dread =
      c.route?.grand && c.difficulty !== 'story'
        ? clamp((this.day - 7) / 6, 0, 1) *
          clamp((forces.manpower - 1450) / 975, 0, 1) *
          clamp(forces.training * 1.4, 0, 1) *
          (b.plan.guns.some((n) => n > 0) ? 0.73 : 1)
        : 0;
    const known = new Set(c.history.flatMap((r) => r.curse?.named ?? []));
    const merit = (m: Soldier) =>
      m.xp + (m.personal?.medals?.length ?? 0) * 135 + (m.role === 'officer' ? 256 : 0);
    this.interred = c.roster
      .filter(
        (m) =>
          m.fallen &&
          m.fallen < c.night &&
          m.struck !== 'desertion' &&
          !known.has(m.id) &&
          (m.served >= 3 || m.role === 'officer' || !!m.personal?.medals?.length),
      )
      .sort((a, b) => merit(b) - merit(a) || b.fallen - a.fallen)
      .slice(0, 3);
    this.prepare();
  }
  get signal() {
    return this.sources.find((s) => s.phase === 'stirring' || s.phase === 'rising');
  }
  get pending() {
    return !!this.unrest.wave || this.sources.some((s) => s.phase === 'rising' || s.phase === 'stirring');
  }
  get active() {
    return this.day > 4 || this.b.wave >= 2;
  }
  get early() {
    return this.day <= 4;
  }
  private prepare() {
    const b = this.b,
      land = country(b.map),
      side = b.map % 2 === 0 ? -1 : 1;
    const edge = Math.min(b.plan.frontage * 0.82, arena(b.map).right - 32);
    const posts = land?.features
      .filter(
        (f) =>
          ['ruin', 'house', 'mill'].includes(f.kind) && Math.abs(f.x) < edge + 16 && f.z < 0 && f.z >= -60,
      )
      .sort((a, z) => Math.abs(a.z + 24) - Math.abs(z.z + 24));
    const village = posts?.[0];
    const count = this.early || b.c.difficulty === 'story' ? 1 : this.scale > 0.6 ? 3 : 2;
    const start = this.early ? 2 : 1;
    if (village)
      this.add(
        'village',
        { x: village.x + Math.sign(village.x || 1) * (village.w + 2.6), z: village.z },
        start,
      );
    const flank = village ? -Math.sign(village.x || 1) : side;
    for (let i = 0; i < count - this.sources.length + 3 && this.sources.length < count; i++) {
      const place = {
        x: flank * (i % 2 ? -1 : 1) * edge * (0.91 - 0.19 * (i % 3)),
        z: -17 - ((b.map * 13 + i * 7) % 17),
      };
      const w = Math.min(b.plan.waveCounts.length, start + this.sources.length);
      this.add('grave', place, w);
    }
  }
  private add(kind: Source['kind'], at: Point, wave: number) {
    const b = this.b,
      s = b.roads.space(at);
    if (
      this.sources.some((p) => dist2(p, s) < 21 ** 2) ||
      Math.abs(s.x) > arena(b.map).right - 9 ||
      s.z > 1 ||
      water(s.x, s.z, b.map, 0.6)
    )
      return;
    const weight = b.c.difficulty === 'story' ? 0.42 : 1;
    const size = Math.round((kind === 'village' ? 48 + 166 * this.scale : 32 + 101 * this.scale) * weight);
    this.sources.push({
      x: s.x,
      z: s.z,
      kind,
      number: ++this.serial,
      wave,
      phase: 'quiet',
      sleeping: kind === 'village' && this.day > 5 && (b.c.seed + b.map * 13) % 4 !== 0
        ? 64 + Math.abs(b.c.seed + b.map * 29) % 50 : undefined,
      due: 0,
      size,
      left: size,
      held: 0,
      next: 0,
    });
  }
  // Each formed section keeps its files while the black standard stands.
  // The ordinary horde keeps its own behaviour and is cheaper to update.
  muster(entries: Appearance[]) {
    const b = this.b;
    if (!this.active) return;
    let inSection = 0,
      file: File | undefined;
    let lone = 0;
    for (const a of entries) {
      if (a.troop || a.emerge || a.kind === 'marshal') continue;
      if (a.guard) {
        if (inSection % guardSection === 0)
          file = {
            alive: true,
            dread: this.dread,
            number: b.wave * 1000 + Math.floor(inSection / guardSection) + 1,
          };
        const role =
          a.kind === 'captain'
            ? 'flag'
            : inSection % guardSection < 5 + Math.round(this.dread * 4)
              ? 'line'
              : inSection % guardSection === 16
                ? 'drum'
                : 'straggler';
        a.echo = remnant(role, undefined, file);
        inSection++;
        continue;
      }
      if (a.kind === 'runner' || a.kind === 'captain' || a.kind === 'lost') lone++;
      if (a.kind === 'captain' && lone % 4 === 1) a.echo = remnant('drum');
      if (a.kind === 'lost' && lone % (this.scale > 0.78 ? 14 : 34) === 0) a.echo = remnant('line');
    }
  }
  raise(m: Mob) {
    const e = m.echo!;
    let armour = 1;
    if (e.file) {
      if (e.role === 'flag') {
        e.file.standard = m;
        armour = 1.52 + 0.48 * this.dread;
      }
      armour *= 1 + 0.28 * this.scale + 0.77 * this.dread;
    }
    if (e.role === 'flag' || e.role === 'drum') armour *= 1.34;
    if (e.person) {
      armour *= 1.4 + Math.min(1.25, e.person.xp / 510) + 0.11 * e.medals;
      if (!this.report.named.includes(e.person.id)) {
        this.report.named.push(e.person.id);
        if (e.medals || e.person.role === 'officer' || this.report.named.length <= 3) {
          this.b.message(e.person.name + ' has risen in the colours of ' + ranks[e.person.company], true);
          e.person.deeds.push('Day ' + this.b.c.night + ' · Returned among the risen');
        }
      }
    }
    m.health = m.max *= armour;
  }
  defeat(m: Mob) {
    const e = m.echo;
    if (!e) return;
    if (e.role === 'flag') {
      if (e.file) {
        e.file.alive = false;
        delete e.file.standard;
      }
      this.report.flags++;
      this.b.duty?.standard(m, e.file?.number ?? 90000 + m.id, true);
    }
    if (e.person && !this.report.quieted.includes(e.person.id)) {
      this.report.quieted.push(e.person.id);
      if (e.person.personal?.medals?.length || e.person.role === 'officer')
        e.person.deeds.push('Day ' + this.b.c.night + ' · Laid to rest');
    }
  }
  // Ghosts that remember their drill may loose a single volley. It uses
  // the normal cover, travel time and sight checks. All other ghosts close.
  volley(m: Mob, dt: number, clock: number, friends: Spatial<Man>, cover: Cover) {
    const e = m.echo!,
      b = this.b;
    if (e.fired) {
      e.fired += dt;
      return e.fired < 0.28;
    }
    if (e.role !== 'line' || m.z < -67 || (e.file && !e.file.alive)) {
      if (e.target) {
        e.target = undefined;
        e.aim = 0;
      }
      return false;
    }
    const range = (e.person ? 37 : e.file ? 35 : 29) + 4 * this.scale;
    const air = b.duty?.air;
    if (!e.target) {
      if ((m.id + clock) % 9 !== 0) return false;
      let best = (range * (1 - 0.22 * (air?.density(m) ?? 0) - 0.18 * (air?.fog ?? 0))) ** 2;
      for (const p of friends.near(m, range)) {
        const d = dist2(p, m);
        if (p.hp > 0 && d < best && d > 49 && cover.clear(m, p)) {
          e.target = p;
          best = d;
        }
      }
    }
    const p = e.target;
    if (!p) return false;
    if (p.hp <= 0 || dist2(p, m) > range * range) {
      e.target = undefined;
      e.aim = 0;
      return false;
    }
    m.face = Math.atan2(p.x - m.x, m.z - p.z);
    e.aim += dt / (1.13 + (m.id % 5) * 0.076);
    if (e.aim >= 1) {
      const cloud = air?.lane(m, p, -10000 - m.id) ?? 0;
      if (cloud >= 0 && cover.clear(m, p)) {
        const strength = e.file?.alive ? e.file.dread : e.person ? this.dread * 0.6 : 0;
        const shot = countershot(
          b.map,
          m,
          p,
          1.45 + 0.58 * this.scale + 6.8 * strength,
          0.64 + 0.1 * strength - 0.48 * cloud,
          b.rng,
        );
        if (strength > 0) shot.cursed = true;
        b.combatNoise(m);
        shot.feral = true;
        b.incoming.push(shot);
        b.returnFire++;
        this.report.lastShots++;
        b.effects.push({ kind: 'shot', x: m.x, z: m.z, angle: m.face, to: shot.end });
        air?.cloud(m);
        e.fired = 0.001;
      }
      e.target = undefined;
      e.aim = 0;
    }
    return true;
  }
  // Every corrupted banner anchors only its own section. Once brought
  // down, the survivors stop dressing on the colours and press forward.
  cadence(m: Mob) {
    const e = m.echo!;
    const standard = e.file?.standard;
    if (!standard || standard === m || !e.file?.alive || m.z > -6 || Math.abs(standard.x - m.x) > 14)
      return 1;
    return clamp(1 + (standard.z - m.z - 1.45) * 0.12, 0.76, 1.28) * (1 + 0.11 * this.dread);
  }
  // A curse attaches only to a confirmed wound, never to a second copy
  // of the casualty. Evacuation clears it. An unattended mark can throw
  // one shade, without removing the real patient from the hospital roll.
  wound(p: Man, force = false) {
    const b = this.b;
    if (!this.active || p.wing || this.unwell.has(p.man.id)) return;
    const roll = ((Math.imul(p.man.id, 1103515245) ^ b.c.seed ^ Math.floor(b.time * 24)) >>> 0) % 100;
    if (!force && roll >= (b.c.difficulty === 'story' ? 8 : 25) - this.isolation * 4) return;
    this.report.blighted++;
    p.man.curse = true;
    this.unwell.set(p.man.id, { man: p, due: b.time + 38 + this.isolation * 12, warned: false });
  }
  forget(p: Man) {
    // A lost patient can no longer throw a shade or earn a cleansing.
    this.unwell.delete(p.man.id);
    delete p.man.curse;
  }
  tend(p: Man) {
    if (!this.unwell.delete(p.man.id)) return;
    delete p.man.curse;
    this.report.cleansed++;
  }
  private watchWard() {
    if (!this.unwell.size) return;
    const b = this.b;
    for (const q of this.unwell.values()) {
      if (q.due === Infinity) continue;
      if (q.due - b.time <= 10 && !q.warned) {
        q.warned = true;
        if (b.time >= this.watch) {
          this.watch = b.time + 22;
          b.message(
            b.hasCamp
              ? 'Black fever · A shade gathers by the hospital'
              : 'Black fever · A shade gathers among the wounded',
          );
        }
      }
      if (b.time < q.due) continue;
      q.due = Infinity;
      if (this.report.shades >= 12 || b.c.difficulty === 'story') continue;
      const from = b.hasCamp
        ? b.roads.space({ x: b.ward.x + (q.man.man.id % 2 ? 10 : -10), z: b.ward.z - 9 })
        : b.roads.space({ x: q.man.x, z: q.man.z });
      b.revenant(from, 'lost', b.ward.x);
      this.report.shades++;
    }
  }
  private stir(s: Source) {
    s.phase = 'stirring';
    s.due = this.b.time + 27;
    this.b.message(originName[s.kind] + ' · Send troops to the violet circle', true);
  }
  private seal(s: Source, dt: number) {
    for (const q of this.b.squads) {
      if (!q.men.length || q.routing || dist2(q.at, s) > 30 ** 2) continue;
      const need = battery(this.b.c.companies[q.id].arm) ? 1 : Math.min(6, q.men.length);
      let n = 0;
      for (const p of q.men)
        if (p.hp > 0 && !p.moving && dist2(p, s) < 10 ** 2 && ++n >= need) {
          s.sent = q.id;
          const watch = setting(this.b.c, 'vigil') === q.id + 1;
          s.held += dt * (watch ? 2 : 1);
          if (s.held >= 5) {
            if (watch) q.kit.fatigue = Math.min(100, q.kit.fatigue + 10);
            s.phase = 'sealed';
            this.report.sealed++;
            this.b.message(ranks[q.id] + ' sealed the ' + originName[s.kind].toLowerCase(), true);
            this.b.effects.push({ kind: 'rally', x: s.x, z: s.z, ci: q.id });
          }
          return;
        }
    }
    s.held = Math.max(0, s.held - dt * 0.7);
  }
  private erupt(s: Source) {
    const b = this.b;
    if (s.next > b.time) return;
    const count = Math.min(s.left, 4 + Math.floor(4 * this.scale));
    s.next = b.time + 0.37;
    for (let j = 0; j < count; j++) {
      const i = s.size - s.left--,
        h = i * 2.39886,
        r = 1.8 + (i % 7);
      const at = b.roads.space({ x: s.x + Math.cos(h) * r, z: s.z + Math.sin(h) * r });
      const person = i === 0 ? this.interred.shift() : undefined;
      const e = person
        ? identity(b.c, person)
        : remnant(i % 51 === 1 ? 'flag' : i % 9 === 3 ? 'line' : i % 53 === 19 ? 'drum' : 'straggler');
      const kind =
        e.role === 'flag' || e.role === 'captain' || e.role === 'drum'
          ? 'captain'
          : i % 6 === 0 || e.person
            ? 'hollow'
            : 'lost';
      const m = b.revenant(at, kind, s.x * 0.64 + Math.sin(i) * 9);
      if (e.role !== 'straggler' || e.person) {
        m.echo = e;
        this.raise(m);
      }
      this.report.awoken++;
    }
    if (!s.left) s.phase = 'spent';
  }
  update() {
    const b = this.b;
    if (!this.active || this.next > b.time) return;
    const dt = Math.min(0.25, b.time - this.next + 0.2);
    this.next = b.time + 0.2;
    this.watchWard();
    this.unrest.update();
    for (const s of this.sources) {
      if (s.phase === 'quiet' && !b.orders?.movements?.sleeping && b.wave >= s.wave && b.time >= this.round && !this.signal && this.unrest.disturbed(s)) {
        this.stir(s);
        this.round = b.time + 42;
      }
      if (s.phase === 'stirring' || s.phase === 'rising') {
        if (b.ice?.open(s.x, s.z)) {
          s.phase = 'spent';
          continue;
        }
        this.seal(s, dt);
        if (s.phase === 'stirring' && b.time >= s.due) {
          s.phase = 'rising';
          b.message(originName[s.kind] + ' · The dead are rising!', true);
        }
        if (s.phase === 'rising') this.erupt(s);
      }
    }
  }
}
