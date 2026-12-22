import type { Battle, Man, Mob, Squad } from './battle';
import { assignment, escortPost, fieldRole } from './colour-party';
import { offLimits } from './deployment';
import type { Navigation } from './navigation';
import { fieldProfile } from './exchange';
import type { Arm } from './regiment';
import { battery, mounted, specialistArms } from './units';
import { clamp, dist2, water, type Point } from './world';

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
  // An infantryman can be marching towards a gun that is still up for grabs.
  // Only crew owns the capture clock. Each carriage has its own detail.
  detail?: { runner: Man; path: Point[]; destination: Point; nav: Navigation; revision: number };
  working: number;
};
export function gunArm(p: Man, arm: Arm) {
  return p.gun ?? (!p.disarmed && !p.man.aide && isCannon(arm) ? arm : undefined);
}
function relinquish(g: Piece) {
  if (g.crew && g.crew !== g.detail?.runner && g.crew.gunPost === g) delete g.crew.gunPost;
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
    if (p.gunPost) this.detach(p);
    const b = this.b;
    const friendly = 'man' in p;
    const arm = friendly
      ? gunArm(p, p.wing ? 'line' : b.c.companies[p.man.company].arm)
      : (p.gun ?? (p.troop?.role === 'crew' ? 'twelve' : undefined));
    if (!arm) return;
    const foreign = p.foreignGun ?? (!friendly && p.troop?.role === 'crew');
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
    for (const p of s.men) if (p.gunPost) this.detach(p);
  }
  canTow(p: Man) {
    return this.volunteer(p);
  }
  private volunteer(p: Man, g?: Piece) {
    if (
      p.hp <= 0 ||
      p.fled ||
      p.gun ||
      (p.gunPost && p.gunPost !== g) ||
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
      !s.spikeUntil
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
  private detach(p: Man | Mob) {
    const g = p.gunPost;
    if (!g) return;
    if (g.detail?.runner === p) delete g.detail;
    if (g.crew === p) relinquish(g);
    delete p.gunPost;
  }
  private recall(g: Piece) {
    const man = g.detail?.runner;
    if (!man) return;
    this.detach(man);
    // A lost carriage can be on the far side of a river. Walk back via
    // a passable crossing instead of drawing a straight line to the file.
    if (man.hp <= 0 || man.fled || man.gun) return;
    const path = this.b.roads.via(man, man.goal);
    if (!path) man.goal = { x: man.x, z: man.z };
    man.path = path ?? [];
  }
  private route(man: Man, g: Piece) {
    const nav = this.b.roads;
    const { left, right, front, rear } = nav.bounds;
    // Only a detached crew can enter the enemy arrival strip. Keep its
    // destination on the battlefield, including half a wheel over the edge.
    const point = { x: clamp(g.x, left, right), z: clamp(g.z, front, rear) };
    if (dist2(point, g) > 1.3 ** 2 || water(point.x, point.z, this.b.map) || this.b.ice?.open(g.x, g.z))
      return;
    const destination = nav.solid(point) ? nav.space(point) : point;
    if (nav.solid(destination) || dist2(destination, g) > 1.3 ** 2) return;
    const path = nav.via(man, destination);
    if (!path) return;
    return { runner: man, path, destination, nav, revision: nav.revision };
  }
  // Used by ordinary movement. Leave the original formation and its
  // route alone until a crew succeeds or the player cancels the order.
  destination(p: Man) {
    const g = p.gunPost!;
    let detail = g.detail;
    if (!detail || detail.runner !== p) return g;
    if (detail.nav !== this.b.roads || detail.revision !== this.b.roads.revision) {
      const next = this.route(p, g);
      if (!next) {
        this.recall(g);
        return p;
      }
      detail = g.detail = next;
    }
    while (detail.path.length && dist2(p, detail.path[0]) < 0.012) detail.path.shift();
    return detail.path[0] ?? detail.destination;
  }
  order(s: Squad, g: Piece) {
    if (
      this.b.state !== 'fight' ||
      g.spiked ||
      !this.pieces.includes(g) ||
      !Number.isFinite(g.x + g.z) ||
      s.routing ||
      s.fleeing ||
      s.spikeUntil
    )
      return false;
    if (g.detail) return g.detail.runner.man.company === s.id;
    if (g.crew && 'man' in g.crew) return g.crew.man.company === s.id;
    const volunteers = s.men.filter((p) => this.volunteer(p)).sort((a, b) => dist2(a, g) - dist2(b, g));
    // A single click reserves one actual soldier immediately, including
    // while paused. A second gun takes the next available volunteer.
    const man = volunteers[0];
    if (!man) return false;
    const detail = this.route(man, g);
    if (!detail) return false;
    g.detail = detail;
    man.gunPost = g;
    man.awayFromFile = true;
    return true;
  }

  private claim(g: Piece, dt: number) {
    const b = this.b;
    if (g.detail && !this.volunteer(g.detail.runner, g)) this.recall(g);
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
        (p !== g.detail?.runner && !b.roads.clear(p, g))
      )
        relinquish(g);
    }
    if (!g.crew) {
      let best = Infinity;
      if (g.detail && !red && !g.detail.path.length && dist2(g.detail.runner, g) < 14 ** 2) {
        g.crew = g.detail.runner;
        best = dist2(g.crew, g);
      } else if (!g.detail && !red && !offLimits(b.map, true, g))
        for (const p of friends) {
          const d = dist2(p, g);
          if (
            d >= 2.7 ** 2 ||
            p.moving ||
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
    p.foreignGun = !!g.foreign;
    p.face = g.face;
    if ('man' in p) {
      if (p.target) p.target.claims = Math.max(0, p.target.claims - 1);
      p.target = undefined;
      p.aim = 0;
      b.duty?.stories.gun(p);
      p.reach = this.range(g.arm);
      p.recovery = p.reloadSpan = 2.2;
      p.path.length = 0;
      p.goal = g.detail?.destination ?? { x: g.x, z: g.z };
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
        this.recall(g);
      }
    }
  }
}
