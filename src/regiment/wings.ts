import { battalion } from './army-strength';
import { fieldRole, recoverColours, type FallenColours } from './colour-party';
import { impactRadius, specialistArms, paceOf } from './units';
import { rangeAccuracy } from './exchange';
import { escapeRoute, march, spreadStep } from './maneuver';
import type { Battle, Man, Mob } from './battle';
import type { Soldier } from './regiment';
import type { Navigation, Reservations } from './navigation';
import type { Cover } from './cover';
import type { Spatial } from './spatial';
import { wingCode } from './conditions';
import { countershot } from './flight';
import { clamp, dist2, pace, postedWing, sq, type Point } from './world';

// Adjacent regiments are field units, never entries on the player's rolls.
// They guard their own stretch of the line and watch for a change of flank.
export const wingSize = battalion;
export const wingStation = (x: number, z = -5.1) => ({ x, z });
export const wingRank = (map: number, id: number) => 13 + ((map * 17 + id * 11) % 81);
export const wingBlue = 0x15518b;
export const wingTrim = 0x36dbbb;
export class Wing {
  fallenColours?: FallenColours;
  get routingOut() {
    return this.withdrawing;
  }
  readonly men: Man[] = [];
  readonly at: Point;
  readonly name: string;
  readonly station: Point;
  readonly truce: boolean;
  private posted = false;
  readonly formation: boolean;
  readonly square: boolean;
  private readonly originalZ: number;
  private objective = 0;
  private decision = 0;
  private readonly anchor: number;
  private shook = 0;
  private withdrawing = false;
  readonly rank: number;
  losses = 0;
  escaped = 0;
  shots = 0;
  kills = 0;
  moving = 0;
  engaged = 0;
  readonly doctrine: 'Hold' | 'Screen' | 'Liaison';
  private relief = 0;
  get independent() {
    return !this.withdrawing && !this.posted && !!this.men.length;
  }
  get assignment() {
    return this.withdrawing ? 'Withdraw' : this.posted ? 'Detached' : this.formation ? 'Line' : this.truce ? 'Escort' : this.doctrine;
  }
  relieve() {
    this.shook = Math.max(0, this.shook - 34);
    this.relief = 24;
  }
  get state() {
    return this.men.length === 0
      ? this.escaped
        ? 'Withdrawn'
        : 'Lost'
      : this.withdrawing
        ? 'Routing'
        : this.moving > this.men.length * 0.2
          ? 'Redeploying'
          : this.engaged > 0
            ? 'Engaged'
            : 'Holding';
  }
  constructor(
    readonly id: number,
    x: number,
    b: Battle,
    nav: Navigation,
    make: (m: Soldier, at: Point) => Man,
    joined?: Mob[],
    patrol?: { gate: Point; size: number; relief?:boolean },
    formation?: { station: Point; occupied: Reservations; square: boolean },
  ) {
    this.truce = !!joined || (!!patrol&&!patrol.relief);
    this.rank = wingRank(b.map, id);
    this.doctrine = (['Hold', 'Screen', 'Liaison'] as const)[this.rank % 3];
    const detail = patrol || joined ? undefined : postedWing(b.map,id);
    this.formation = !!formation;
    this.square = formation?.square ?? !!detail?.square;
    this.posted = !!detail;
    this.name = detail ? detail.name : patrol?.relief?'Corps reserve':patrol ? 'Lost patrol' : joined ? 'Truce guard ' + this.rank : this.rank + 'e de ligne';
    this.anchor = this.objective = x;
    this.station = formation ? { ...formation.station } : (patrol?.gate ?? wingStation(x, detail?.z));
    this.originalZ = this.station.z;
    this.at = { ...this.station };
    const occupied: Point[] | Reservations = formation?.occupied ?? [];
    for (let i = 0; i < (patrol?.size ?? joined?.length ?? wingSize); i++) {
      const old = joined?.[i];
      const point = old ? { x: old.x, z: old.z } : nav.space(this.slot(i, x), occupied);
      if (old) old.health = 0;
      occupied.push(point);
      const man: Soldier = {
        id: 1000000 + id * wingSize + i,
        name: this.name,
        company: -1,
        home: 'France',
        age: 24,
        served: 0,
        joined: b.c.night,
        kills: 0,
        xp: 0,
        wounds: 0,
        fallen: 0,
        returnDay: 0,
        trait: 'resolute',
        morale: 100,
        deeds: [],
        role:
          i === 9
            ? 'officer'
            : i === 10
              ? 'bearer'
              : i === 30
                ? 'drummer'
                : i === 60
                  ? 'sergeant'
                  : 'private',
      };
      const p = make(man, point);
      p.wing = this;
      if (this.square) p.face = this.outward(p);
      p.hp = p.max = (p.man.role === 'officer' ? 4.6 : 3.35) + b.enemyDrill * 0.55;
      p.ranged = man.role === 'private' || man.role === 'sergeant';
      p.reach = 47 + 4 * b.enemyDrill;
      p.recovery = (i % 11) * 0.078;
      this.men.push(p);
    }
  }
  outward(p: Man) {
    const i = (p.man.id - 1000000) % wingSize;
    return Math.floor(i < 64 ? i / 16 : (i - 64) / 14) * Math.PI / 2;
  }
  private slot(i: number, x: number) {
    // Two complete ranks, with each corner counted exactly once.
    // A 17-by-17 outer square has 64 places and its inner rank 56.
    if (this.square) {
      const width = i<64?16:14;
      const n = i<64?i:i-64;
      const side = Math.floor(n/width);
      const fixed = .51*width, file = (n%width - width/2)*1.02;
      const dx = [file,fixed,-file,-fixed][side], dz = [-fixed,file,fixed,-file][side];
      return {x:x+dx,z:this.station.z+dz};
    }
    return { x: x + ((i % 20) - 9.5) * 1.17, z: this.station.z + (Math.floor(i / 20) - 2.5) * 1.13 };
  }
  private release(p: Man) {
    if (p.target) p.target.claims = Math.max(0, p.target.claims - 1);
    p.target = undefined;
    p.aim = 0;
  }
  casualty(p: Man) {
    this.release(p);
    this.losses++;
    this.shook +=
      (p.moving ? 1.46 : 1) + (p.man.role === 'officer' ? 12 : fieldRole(p) === 'bearer' ? 10 : 0);
  }
  private relocate(x: number, nav: Navigation) {
    this.objective = x;
    const spots: Point[] = [];
    const routes: Point[][] = [];
    for (const p of this.men) {
      if (p.hp <= 0) continue;
      this.release(p);
      if (this.withdrawing) {
        p.path = escapeRoute(nav, p, false, p.man.id, p.x - this.at.x) ?? [];
        p.goal = p.path.at(-1) ?? { x: p.x, z: p.z };
        continue;
      }
      const at = nav.space(this.slot((p.man.id - 1000000) % wingSize, x), spots);
      spots.push(at);
      const path = nav.formationRoute(p, at, routes);
      if (!path) continue;
      if (path.length) routes.push(path);
      p.path = path;
      p.goal = at;
    }
  }
  assign(p: Point, nav: Navigation) {
    if (this.withdrawing || !this.men.length) return false;
    this.posted = true;
    this.station.x = p.x;
    this.station.z = p.z;
    this.relocate(p.x, nav);
    return true;
  }
  resume(nav: Navigation) {
    if (!this.posted || this.withdrawing || this.truce) return;
    this.posted = false;
    this.station.x = this.anchor;
    this.station.z = this.originalZ;
    this.relocate(this.anchor, nav);
  }
  reroute(nav: Navigation, routesUpdated = false) {
    if (this.withdrawing || (this.moving && !routesUpdated)) this.relocate(this.objective, nav);
  }
  private command(b: Battle, nav: Navigation, near: Spatial<Mob>) {
    if (this.withdrawing) return;
    if (this.shook >= (this.doctrine === 'Hold' ? 94 : 88) || this.losses >= (this.relief > 0 ? 108 : 94)) {
      this.withdrawing = true;
      this.relocate(this.at.x, nav);
      b.message(this.name + ' broke on the ' + (this.station.x < 0 ? 'west' : 'east') + ' flank!', true);
      return;
    }
    // Keep shoulder-to-shoulder battalions dressed on their own frontage
    // until called on by a field order. They can still send aid or break.
    if (this.formation || this.posted || this.decision > b.time || this.moving || this.engaged > 0) return;
    this.decision = b.time + 2.4;
    if (!this.men.some((p) => p.man.role === 'officer' && p.hp > 0)) return;
    // Watch a bounded sector, re-dress before contact, then hold through
    // the firefight. Hysteresis avoids marching back and forth to reload.
    let at = 0,
      n = 0;
    for (const z of near.near(this.station, 65)) {
      if (z.health <= 0 || z.troop?.unit.retreat || Math.abs(z.x - this.anchor) > 36 || z.z > 4) continue;
      if (z.z > -31) return;
      n++;
      at += z.x;
    }
    const range = this.doctrine === 'Hold' ? 5 : this.doctrine === 'Screen' ? 16 : 12;
    // Liaison troops close an exposed seam on the inner side of their sector.
    const inside = this.anchor - Math.sign(this.anchor) * 22;
    const unattended =
      this.doctrine === 'Liaison' &&
      !b.squads.some((s) => s.men.length && !s.routing && Math.abs(s.at.x - inside) < 14);
    const x =
      n > 14
        ? clamp(at / n, this.anchor - range, this.anchor + range)
        : unattended
          ? this.anchor - Math.sign(this.anchor) * 9
          : this.anchor;
    if (Math.abs(x - this.objective) > 6.5) this.relocate(Math.round(x), nav);
  }
  update(
    b: Battle,
    dt: number,
    nav: Navigation,
    near: Spatial<Mob>,
    cover: Cover,
    clock: number,
    melee: (m: Mob, amount: number, p: Man) => void,
  ) {
    if (!this.men.length) return;
    this.engaged = Math.max(0, this.engaged - dt);
    this.relief = Math.max(0, this.relief - dt);
    this.command(b, nav, near);
    if (this.fallenColours) recoverColours(b, this, dt);
    const aimRate = (this.relief ? 1.24 : 1) / (0.61 - 0.12 * b.enemyDrill);
    let x = 0,
      z = 0,
      keep = 0;
    this.moving = 0;
    for (const p of this.men) {
      if (p.hp <= 0) continue;
      p.shot = Math.max(0, p.shot - dt);
      p.hit = Math.max(0, p.hit - dt);
      while (p.path.length && dist2(p, p.path[0]) < 0.012) p.path.shift();
      if (this.withdrawing && !p.path.length) {
        p.hp = 0;
        this.escaped++;
        continue;
      }
      this.men[keep++] = p;
      const fetching = this.fallenColours?.runner === p ? this.fallenColours : undefined;
      const goal = p.gunPost ?? fetching ?? p.path[0] ?? p.goal;
      const dx = goal.x - p.x,
        dz = goal.z - p.z;
      const wasMoving = p.moving;
      const posted = p.ranged;
      const mobile = !p.gun && this.doctrine === 'Screen' && posted && !this.withdrawing;
      p.moving = dx * dx + dz * dz > 0.006;
      if (p.moving) {
        const stride = Math.min(
          1,
          ((this.withdrawing ? 5.8 : p.gun ? paceOf(p.gun) : mobile && this.engaged ? 3.7 * march.pace : 3.7) *
            dt *
            pace(p.x, p.z, b.map) *
            (b.duty?.air.stride(p) ?? 1) *
            b.surface.stride(p, dx, dz)) /
            Math.hypot(dx, dz),
        );
        const to = this.withdrawing
          ? spreadStep(nav, p, goal, this.men, p.man.id, 1.01, Math.hypot(dx, dz) * stride, (q) => q.hp > 0)
          : undefined;
        const sx = to ? to.x - p.x : dx * stride,
          sz = to ? to.z - p.z : dz * stride;
        const open = b.meleeStep(p, sx, sz, false);
        p.x += sx * open;
        p.z += sz * open;
        p.walk += Math.hypot(sx, sz) * open * 3.72;
        p.moving = open > 1e-6;
        if (p.moving) {
          this.moving++;
          if (!mobile || !wasMoving || p.recovery) this.release(p);
          p.settle = 0.9;
          p.bearing = Math.atan2(sx, -sz);
          if (!p.target) p.face = p.bearing;
        }
      }
      x += p.x;
      z += p.z;
      p.recovery = Math.max(0, p.recovery - dt * (p.moving ? march.reload : 1));
      if (fetching || p.gunPost) {
        this.release(p);
        continue;
      }
      if (!posted && p.target) this.release(p);
      if (p.moving && !mobile) continue;
      if (!p.moving) p.settle = Math.max(0, p.settle - dt);
      if (p.target && (p.target.health <= 0 || dist2(p, p.target) > sq(p.reach + 1))) this.release(p);
      if (!p.target && !p.shot && (!p.settle || (p.moving && mobile)) && (clock + p.man.id) % 5 === 0) {
        const air = b.duty?.air;
        const r =
          posted && !p.recovery ? p.reach * (air ? 1 - 0.22 * air.density(p) - 0.22 * air.fog : 1) : 2.11;
        let best = sq(r),
          enemy: Mob | undefined;
        for (const m of near.near(p, r)) {
          if (m.health <= 0 || m.troop?.unit.retreat) continue;
          const d = dist2(p, m),
            score = d + (d > 4.42 ? m.claims * 11 : 0);
          if (score >= best || (d <= 4.42 ? !nav.clear(p, m) : !cover.clear(p, m, !!p.gun))) continue;
          best = score;
          enemy = m;
        }
        if (enemy) {
          if (best <= 4.42) {
            this.engaged = 3;
            b.holdFile(p, 0.45);
            p.face = Math.atan2(enemy.x - p.x, p.z - enemy.z);
            p.combat = true;
            p.shot = 0.26;
            if (p.energy >= 0) {
              melee(enemy, 1.02, p);
              p.energy = -0.85;
            }
          } else {
            p.target = enemy;
            enemy.claims++;
          }
        }
      }
      p.energy = Math.min(1, p.energy + dt);
      const m = p.target;
      if (!m) {
        if (this.square && !p.moving && !p.settle && !p.shot) p.face = this.outward(p);
        continue;
      }
      this.engaged = 3;
      const angle = Math.atan2(m.x - p.x, p.z - m.z);
      const delta = Math.atan2(Math.sin(angle - p.face), Math.cos(angle - p.face));
      p.face += clamp(delta, -dt * 7.7, dt * 7.7);
      p.aim = Math.min(1, p.aim + dt * aimRate * (p.moving ? march.aim : 1));
      if (p.aim < 1 || Math.abs(delta) > 0.17) continue;
      const veil = b.duty?.air.lane(p, m, wingCode + this.id, !!p.gun) ?? 0;
      if (veil >= 0 && cover.clear(p, m, !!p.gun)) {
        b.duty?.air.cloud(p, !!p.gun);
        const shot = countershot(
          b.map,
          p,
          m,
          p.gun ? specialistArms[p.gun].power * 2.6 : 1.87 + b.enemyDrill * 0.83,
          rangeAccuracy(dist2(p, m), p.reach, 0.075 + b.enemyDrill * 0.12) -
            veil * 0.55 -
            (p.moving ? march.penalty : 0),
          b.rng,
          p.gun ? impactRadius(p.gun) : 0,
        );
        shot.picket = true;
        shot.wing = this.id;
        b.combatNoise(p);
        b.incoming.push(shot);
        b.effects.push({
          kind: 'shot',
          actorId: p.man.id,
          lift: p.lift,
          x: p.x,
          z: p.z,
          angle: p.face,
          to: shot.end,
          size: shot.size,
          calibre: p.gun,
        });
        p.combat = false;
        p.shot = 0.37;
        p.recovery = (p.gun ? b.guns.reload(p.gun) : 9.45 - b.enemyDrill * 0.95) * p.cadence;
        p.reloadSpan = p.recovery;
        this.shots++;
      }
      this.release(p);
    }
    this.men.length = keep;
    if (keep) {
      this.at.x = x / keep;
      this.at.z = z / keep;
    }
  }
}
