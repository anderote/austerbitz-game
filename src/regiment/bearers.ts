import type { Battle, Corpse } from './battle';
import type { Litter } from './hospital';
import type { Escort } from './rival-camp';
import { Spatial } from './spatial';
import { litterPose } from './litter';
import { dist2, ground, type Point } from './world';

type Team = Litter | Escort;
export type Bearer = Point & {
  hp: number;
  lift: number;
  face: number;
  step: number;
  carrier: Team;
  escape?: Point[];
};

// Incoming.undead describes the *target*. Allied wings and pickets also use
// incoming flights. Only the source of the shot decides who can intercept it.
export function sameArmy(bearer: Bearer, shot: Point) {
  if ('feral' in shot && shot.feral) return false;
  const rival = 'soldier' in bearer.carrier;
  if ('owner' in shot || ('picket' in shot && shot.picket) || 'wing' in shot && shot.wing !== undefined)
    return !rival;
  return 'undead' in shot && rival;
}

// These people are deliberately absent from both armies' target lists.
// Their positions match the two handles, including on a sloping bank.
export class Bearers {
  readonly positions = new Spatial<Bearer>();
  private pairs = new WeakMap<Team, Bearer[]>();
  private live: Bearer[] = [];
  readonly returning: Bearer[] = [];
  private serial = 10000000;
  private height = (x: number, z: number) => this.b.surface.level(x, z);
  constructor(private b: Battle) {}
  update(dt: number) {
    const b = this.b;
    if (
      !this.live.length &&
      !this.returning.length &&
      !b.hospital?.teams.length &&
      !b.rivalCamp?.teams.length
    )
      return;
    this.live.length = 0;
    const record = (t: Team) => {
      let pair = this.pairs.get(t);
      if (!pair) {
        pair = [0, 1].map(() => ({ x: 0, z: 0, face: t.face, step: t.step, carrier: t, hp: 1.85, lift: 0 }));
        this.pairs.set(t, pair);
      }
      const pose = litterPose(t, this.height);
      for (let i = 0; i < 2; i++) {
        const p = pair[i],
          sign = i ? -1 : 1;
        p.x = t.x + sign * pose.dx;
        p.z = t.z + sign * pose.dz;
        p.face = t.face;
        p.step = t.step;
        p.lift = (i ? pose.back : pose.front) - ground(p.x, p.z, b.map);
        this.live.push(p);
      }
    };
    if (b.hospital) for (const t of b.hospital.teams) record(t);
    if (b.rivalCamp) for (const t of b.rivalCamp.teams) record(t);
    for (let i = this.returning.length - 1; i >= 0; i--) {
      const p = this.returning[i],
        path = p.escape!;
      while (path.length && dist2(p, path[0]) < 0.1) path.shift();
      const goal = path[0];
      if (!goal || p.hp <= 0 || !b.roads.clear(p, goal)) {
        this.returning.splice(i, 1);
        continue;
      }
      const d = Math.sqrt(dist2(p, goal)),
        step = Math.min(d, dt * 5);
      p.face = Math.atan2(goal.x - p.x, p.z - goal.z);
      p.x += ((goal.x - p.x) * step) / d;
      p.z += ((goal.z - p.z) * step) / d;
      p.lift = b.surface.pile(p.x, p.z);
      p.step += step * 3.72;
      this.live.push(p);
    }
    this.positions.update(this.live);
  }
  // Blast allegiance is handled at impact. Standing in a spreading fire
  // burns either party. Damage the handles separately, as for direct hits.
  scorch(hot: (p: Point) => unknown) {
    for (const p of this.live) if (p.hp > 0 && hot(p)) this.hit(p, 1.85 / 12 + 1e-8, p.face);
  }
  hit(p: Bearer, amount: number, angle: number) {
    if (p.hp <= 0 || amount <= 0) return;
    const b = this.b,
      t = p.carrier;
    p.hp -= amount;
    b.effects.push({ kind: p.hp > 0 ? 'hit' : 'fall', x: p.x, z: p.z, lift: p.lift, angle });
    if (p.hp > 0) return;
    const body: Corpse = {
      x: p.x,
      z: p.z,
      lift: p.lift,
      ci: -1,
      kind: 'man',
      job: 'medic',
      colours: 'soldier' in t ? b.rivalCamp?.rival : undefined,
      permanent: true,
      id: this.serial++,
      angle: p.face,
      time: b.time,
    };
    b.corpses.push(body);
    b.surface.deposit(body, 1);
    b.pyres.deposit(body);
    if (p.escape) return;
    // A second hit on the surviving porter cannot put a second copy of
    // the patient back on the ground or reserve another bed.
    if ('soldier' in t) b.rivalCamp!.interrupted(b, t);
    else b.hospital!.interrupted(b, t);
    const other = this.pairs.get(t)?.find((q) => q !== p);
    if (other && other.hp > 0) {
      const home = b.roads.space(t.home);
      const path = b.roads.via(other, home);
      other.escape = path ? [...path, home] : [];
      this.returning.push(other);
    }
  }
  burst(at: Point, radius: number, power: number, base = 0) {
    for (const p of this.positions.near(at, radius)) {
      const d = dist2(p, at);
      if (p.hp <= 0 || sameArmy(p, at) || d >= radius * radius || !this.b.cover.clear(at, p)) continue;
      this.hit(p, power * (base + 1 - Math.sqrt(d) / radius), Math.atan2(p.x - at.x, at.z - p.z));
    }
  }
}
