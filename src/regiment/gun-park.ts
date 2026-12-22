import type { Battle, Man, Mob, Squad } from './battle';
import { assignment, escortPost, fieldRole } from './colour-party';
import { offLimits } from './deployment';
import { fieldProfile } from './exchange';
import type { Arm } from './regiment';
import { battery, mounted, specialistArms } from './units';
import { dist2, water, type Point } from './world';

// One artillery actor already represents a two-man service in the renderer.
// Re-task one actual infantry actor. Never add a soldier to the saved roll.
export type Calibre = 'six' | 'twelve' | 'twentyFour';
export const isCannon = (arm: Arm): arm is Calibre =>
  arm === 'six' || arm === 'twelve' || arm === 'twentyFour';
export const gunName = (arm: Calibre) => specialistArms[arm].name.slice(0, -1);
export const spikeDuration = 4,
  crewDuration = 2.5;
export type Piece = Point & {
  foreign?: boolean;
  arm: Calibre;
  face: number;
  spiked: boolean;
  crew?: Man | Mob;
  working: number;
};
export function gunArm(p: Man, arm: Arm) {
  return p.gun ?? (!p.disarmed && !p.man.aide && isCannon(arm) ? arm : undefined);
}
function relinquish(g: Piece) {
  if (g.crew) delete g.crew.gunPost;
  delete g.crew;
  g.working = 0;
}
export class GunPark {
  readonly pieces: Piece[] = [];
  revision = 0;
  private spiking = new Set<Squad>();
  constructor(private b: Battle) {}

  at(p: Point, distance = 2.35) {
    let best = distance * distance,
      result: Piece | undefined;
    for (const gun of this.pieces) {
      const d = dist2(gun, p);
      if (d < best) {
        best = d;
        result = gun;
      }
    }
    return result;
  }
  range(arm: Calibre) {
    return fieldProfile(this.b.c, arm)?.[0] ?? specialistArms[arm].reach;
  }
  reload(arm: Calibre) {
    return (fieldProfile(this.b.c, arm)?.[1] ?? specialistArms[arm].rate) * 1.15;
  }
  calibre(s: Squad) {
    const arm = this.b.c.companies[s.id].arm;
    for (const m of s.men) {
      if (m.hp <= 0 || m.fled) continue;
      const k = gunArm(m, arm);
      if (k) return k;
    }
  }
  drop(p: Man | Mob, spiked = false) {
    if (p.gunPost) relinquish(p.gunPost);
    const b = this.b;
    const friendly = 'man' in p;
    const arm = friendly
      ? gunArm(p, p.wing ? 'line' : b.c.companies[p.man.company].arm)
      : (p.gun ?? (p.troop?.role === 'crew' ? 'twelve' : undefined));
    if (!arm) return;
    const foreign = p.foreignGun ?? (!friendly && p.troop?.role==='crew');
    delete p.foreignGun;
    this.revision++;
    if (friendly) {
      const native = !p.gun;
      p.disarmed = native;
      if (!native) p.reach = 0;
      if (native) p.ranged = false;
      p.aim = 0;
      if (p.target) p.target.claims = Math.max(0, p.target.claims - 1);
      p.target = undefined;
      if (p.gun) p.recovery = 1.5;
    }
    delete p.gun;
    if (b.ice?.open(p.x, p.z) || water(p.x, p.z, b.map)) return;
    this.pieces.push({ x: p.x, z: p.z, face: p.face, arm, spiked, working: 0, foreign });
    if (!spiked && this.pieces.length === 1)
      b.message('Gun abandoned · Move infantry to the carriage to crew it');
  }

  // A move, rout or a second press calls off spiking. Killing a crew before
  // the countdown ends still leaves a serviceable piece at its position.
  spike(s: Squad) {
    if (this.spiking.has(s)) {
      this.cancel(s);
      return true;
    }
    if (
      this.b.state !== 'fight' ||
      s.routing ||
      s.fleeing ||
      !this.calibre(s) ||
      s.men.some(
        (p) =>
          gunArm(p, this.b.c.companies[s.id].arm) && (p.moving || p.path.length || dist2(p, p.goal) > 0.01),
      )
    )
      return false;
    this.b.halt(s.id);
    this.spiking.add(s);
    this.revision++;
    s.spikeUntil = this.b.time + spikeDuration;
    for (const p of s.men)
      if (gunArm(p, this.b.c.companies[s.id].arm)) {
        if (p.target) p.target.claims = Math.max(0, p.target.claims - 1);
        p.target = undefined;
        p.aim = 0;
      }
    return true;
  }
  cancel(s: Squad) {
    if (this.spiking.delete(s)) this.revision++;
    delete s.spikeUntil;
    delete s.gunOrder;
    for (const p of s.men) if (p.gunPost) relinquish(p.gunPost);
  }
  canTow(p:Man) {
    return this.volunteer(p,undefined,true);
  }
  private volunteer(p: Man, g?: Piece, reassign = false) {
    if (
      p.hp <= 0 ||
      p.fled ||
      p.gun ||
      (!reassign && p.gunPost && p.gunPost !== g) ||
      p.torchPost ||
      p.prize ||
      p.thrust ||
      p.pursuit ||
      (p.tossUntil ?? 0) > this.b.time ||
      !p.ranged
    )
      return false;
    if (!['private', 'sergeant', 'sapper'].includes(fieldRole(p))) return false;
    if (p.wing) return !p.wing.routingOut && (!p.moving || p.gunPost === g);
    const i = p.man.company,
      s = this.b.squads[i],
      arm = this.b.c.companies[i].arm;
    return (
      !battery(arm) &&
      !mounted(arm) &&
      !s.steel &&
      !s.wheel &&
      !s.routing &&
      !s.fleeing &&
      !s.refit &&
      !s.order.station &&
      !assignment(s, p) &&
      !escortPost(s.fallenColours, p) &&
      s.fallenColours?.runner !== p &&
      (reassign || !s.gunOrder || s.gunOrder === g)
    );
  }
  private ready(m: Mob, g: Piece) {
    const t = m.troop;
    return (
      !!t &&
      !m.gun &&
      (!m.gunPost || m.gunPost === g) &&
      m.health > 0 &&
      !t.unit.retreat &&
      !t.guidon &&
      !t.loophole &&
      (t.role === 'line' || t.role === 'guard')
    );
  }
  order(s: Squad, g: Piece) {
    const b = this.b;
    if (
      b.state !== 'fight' ||
      g.spiked ||
      !this.pieces.includes(g) ||
      offLimits(b.map, true, g) ||
      !s.men.some((p) => this.volunteer(p, g, true))
    )
      return false;
    if (s.gunOrder === g) return true;
    // March up in the normal formation. A nearby soldier makes the final
    // approach alone, leaving the rest of the company where it stands.
    const near = s.men.some(
      (p) => this.volunteer(p, g, true) && dist2(p, g) < 14 ** 2 && b.roads.clear(p, g),
    );
    if (!near && !b.move(s.id, { ...s.order, x: g.x, z: g.z, station: undefined, run: false })) return false;
    this.cancel(s);
    s.gunOrder = g;
    return true;
  }

  private claim(g: Piece, dt: number) {
    const b = this.b;
    const friends = b.c.route ? b.friends.near(g, 15) : b.men;
    const foes = b.c.route && !b.ceasefire ? b.hostiles.near(g, 9) : b.mobs;
    let red = false,
      blue = false,
      undead = false;
    for (const p of friends)
      if (p.hp > 0 && !p.fled && dist2(p, g) < 4 ** 2 && b.roads.clear(p, g)) {
        blue = true;
        break;
      }
    for (const m of foes) {
      if (m.health <= 0 || m.troop?.unit.retreat || dist2(m, g) >= 4 ** 2 || !b.roads.clear(m, g)) continue;
      if (m.troop) red = true;
      else undead = true;
    }
    if (undead || (blue && red) || b.rescueRoutes.swarmed(g)) {
      relinquish(g);
      return false;
    }
    if (g.crew) {
      const p = g.crew;
      if (
        ('man' in p ? red || !this.volunteer(p, g) : blue || !this.ready(p, g)) ||
        dist2(p, g) > 16 ** 2 ||
        !b.roads.clear(p, g)
      )
        relinquish(g);
    }
    if (!g.crew) {
      let best = Infinity;
      if (!red && !offLimits(b.map, true, g))
        for (const p of friends) {
          const d = dist2(p, g);
          const ordered = !p.wing && b.squads[p.man.company].gunOrder === g;
          if (
            d >= (ordered ? 14 ** 2 : 2.7 ** 2) ||
            (!ordered && p.moving) ||
            d >= best ||
            !this.volunteer(p, g) ||
            !b.roads.clear(p, g) ||
            !b.roads.clear(g, p.path[0] ?? p.goal) ||
            b.rescueRoutes.exposed(p, g)
          )
            continue;
          best = d;
          g.crew = p;
        }
      if (!blue)
        for (const m of foes) {
          const d = dist2(m, g);
          if (d >= 7 ** 2 || d >= best || !this.ready(m, g) || !b.roads.clear(m, g)) continue;
          best = d;
          g.crew = m;
        }
      if (g.crew) g.crew.gunPost = g;
    }
    const p = g.crew;
    if (!p) return false;
    if (dist2(p, g) > 1.3 ** 2) {
      g.working = 0;
      return false;
    }
    g.working += dt;
    if (g.working + 1e-8 < crewDuration) return false;
    this.revision++;
    p.gun = g.arm;
    p.foreignGun=!!g.foreign;
    p.face = g.face;
    if ('man' in p) {
      if (p.target) p.target.claims = Math.max(0, p.target.claims - 1);
      p.target = undefined;
      p.aim = 0;
      b.duty?.stories.gun(p);
      p.reach = this.range(g.arm);
      p.recovery = p.reloadSpan = 2.2;
      p.path.length = 0;
      p.goal = { x: g.x, z: g.z };
      b.message((p.wing ? 'Allies' : p.man.name) + ' crewed a ' + gunName(g.arm));
    } else {
      const t = p.troop!;
      t.target = undefined;
      t.aim = t.stood = t.salvos = 0;
      t.delay = t.reloadSpan = 2.2;
      b.message('Enemy infantry recovered a ' + gunName(g.arm));
    }
    relinquish(g);
    return true;
  }
  tick(dt: number) {
    const b = this.b;
    for (const s of this.spiking) {
      if (s.routing || s.fleeing || !this.calibre(s)) {
        this.cancel(s);
        continue;
      }
      if (b.time + 1e-8 < s.spikeUntil!) continue;
      for (const p of s.men)
        if (p.hp > 0 && !p.fled && gunArm(p, b.c.companies[s.id].arm)) this.drop(p, true);
      this.cancel(s);
      b.message('Guns spiked · These pieces cannot be used again', true);
    }
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const g = this.pieces[i];
      const submerged = b.ice?.open(g.x, g.z);
      if (g.spiked && !submerged) continue;
      if (submerged || this.claim(g, dt)) {
        relinquish(g);
        this.pieces.splice(i, 1);
        for (const s of b.squads) if (s.gunOrder === g) delete s.gunOrder;
      }
    }
  }
}
