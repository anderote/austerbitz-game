import { Vicinity } from './spatial';
import { countershot } from './flight';
import type { Battle, Man, Mob } from './battle';
import type { Navigation } from './navigation';
import { clamp, dist2, randomStream, type Point } from './world';

// Only real combat creates calls. Investigating a spot never relays it.
export const pileSight = 5.5;
export const combatRange = 8;
export type Wander = Point & { until: number; speed: number };
export type Haunt = Point & { radius: number };
export type Muster = Wander & { face: number; target?: Man; release: number; fired?: number };

export function haunt(z: Mob, seed: number): Haunt {
  const roll = randomStream(seed ^ Math.imul(z.id + 7, 2654435761));
  const kind = roll();
  const radius = kind < 0.7 ? 1.6 + roll() * 2.4 : kind < 0.9 ? 9 + roll() * 8 : 24 + roll() * 16;
  return { x: z.x, z: z.z, radius };
}

// Keep the same patch of ground across alarms. Only an actual chase or
// a brief attempt at drill can take a homebody beyond its usual circuit.
export function wander(z: Mob, nav: Navigation, tick: number, rear: number, seed: number): Wander {
  const home = z.haunt ??= haunt(z, seed);
  const last = z.wander;
  if (last && last.until > tick && (!last.speed || dist2(z, last) > 0.04)) return last;
  const roll = randomStream(seed ^ Math.imul(z.id + 1, 2654435761) ^ tick);
  const local = home.radius <= 4;
  const far = dist2(z, home) > home.radius ** 2;
  if (local && !far && last?.speed && roll() < 0.58)
    return { x: z.x, z: z.z, speed: 0, until: tick + 26 + Math.floor(roll() * 76) };
  const angle = far ? Math.atan2(home.x - z.x, z.z - home.z) :
    last ? z.face + (roll() - 0.5) * (local ? 4.1 : 2.1) : z.drift + z.id * 2.39996 + roll();
  const speed = 0.39 + roll() * 0.26;
  const { left, right, front } = nav.bounds;
  const limit = Math.min(nav.bounds.rear, rear - 0.5);
  for (let i = 0; i < 8; i++) {
    const a = angle + 2.39996 * i;
    const distance = i < 4 ? (local ? Math.min(home.radius, 2.8) : 4.6) : 1.1;
    const x = clamp(z.x + distance * Math.sin(a), left + 0.4, right - 0.4);
    const goal = { x, z: clamp(z.z - distance * Math.cos(a), front + 0.4, limit) };
    if (!far && dist2(home, goal) > home.radius ** 2) continue;
    if (dist2(z, goal) >= 0.64 && nav.clear(z, goal))
      return { ...goal, speed, until: tick + 78 + Math.floor(roll() * (local ? 62 : 126)) };
  }
  return { x: z.x, z: z.z, speed: 0, until: tick + 12 };
}

export type Call = Point & { until: number; breach: boolean; local?: boolean };
export class Horde {
  private nextMuster = 0;

  // Once in a while a knot of idle dead remembers its old drill. At most
  // one small detachment forms at a time. No new enemies or wave budget.
  muster(b: Battle, tick: number) {
    if (b.time < this.nextMuster || b.fieldSecured) return;
    const roll = randomStream(b.c.seed ^ Math.imul(tick, 104729));
    this.nextMuster = b.time + 6 + roll() * 5;
    const idle = b.mobs.filter(m => m.fromPile && m.wander && !m.muster && !m.burning && m.health > 0);
    if (idle.length < 6 || roll() > 0.45) return;
    const lead = idle[Math.floor(roll() * idle.length)];
    const group = idle.filter(m => dist2(lead, m) < 7 ** 2 && b.roads.clear(lead, m))
      .sort((a, d) => dist2(lead, a) - dist2(lead, d)).slice(0, 18);
    if (group.length < 6) return;
    const centre = { x: 0, z: 0 };
    for (const m of group) {
      centre.x += m.x / group.length;
      centre.z += m.z / group.length;
    }
    let target: Man | undefined;
    let best = 31 ** 2;
    for (const p of b.men) {
      if (p.fled || p.hp <= 0) continue;
      const d = dist2(p, centre);
      if (d < best && b.cover.clear(centre, p)) {
        best = d;
        target = p;
      }
    }
    const face = target ? Math.atan2(target.x - centre.x, centre.z - target.z) : roll() * Math.PI * 2;
    const cos = Math.cos(face), sin = Math.sin(face), files = Math.ceil(group.length / 2);
    const aligned: Mob[] = [];
    for (let i = 0; i < files * 2 && group.length; i++) {
      const across = (i % files - (files - 1) * 0.5) * 1.32 + (roll() - 0.5) * 0.24;
      const back = (i < files ? -0.82 : 0.82) + (roll() - 0.5) * 0.34;
      const x = centre.x + cos * across - sin * back, z = centre.z + sin * across + cos * back;
      if (x < b.roads.bounds.left || x > b.roads.bounds.right || z < b.roads.bounds.front ||
          z > b.convoyZ - 1) continue;
      const goal = { x, z };
      let index = -1, nearest = 6 ** 2;
      for (let j = 0; j < group.length; j++) {
        const d = dist2(goal, group[j]);
        if (d < nearest && b.roads.clear(group[j], goal)) {
          index = j;
          nearest = d;
        }
      }
      if (index < 0) continue;
      const [m] = group.splice(index, 1);
      m.muster = { x, z, face, target, speed: 0.68, until: tick + 12 * 24, release: b.time + 7 + roll() * 2.2 };
      aligned.push(m);
    }
    if (aligned.length < 5) {
      for (const m of aligned) m.muster = undefined;
      return;
    }
    this.nextMuster = b.time + 28 + roll() * 16;
    b.message('The dead are trying to dress their ranks');
  }

  // One ragged discharge. Scatter, a slow aim and weak powder make these
  // scavenged muskets much worse than the trained infantry they imitate.
  volley(b: Battle, m: Mob) {
    const rank = m.muster!;
    if (dist2(m, rank) > 0.065) return false;
    const target = rank.target;
    m.face = rank.face;
    if (!target || target.hp <= 0 || target.fled || dist2(m, target) > 33 ** 2 || rank.fired) return true;
    m.face = Math.atan2(target.x - m.x, m.z - target.z);
    if (b.time >= rank.release && b.cover.clear(m, target)) {
      rank.fired = b.time;
      const shot = countershot(b.map, m, target, 0.85, 0.08, b.rng);
      shot.feral = true;
      b.incoming.push(shot);
      b.returnFire++;
      b.effects.push({ kind: 'shot', actorId: m.id, x: m.x, z: m.z, lift: m.lift, angle: m.face, to: shot.end });
      b.duty?.air.cloud(m);
    }
    return true;
  }

  private calls = new Map<number, Call>();
  private audible = new Vicinity<Call>();

  signal(p: Point, now: number, breach = false, local = false) {
    const cell = Math.floor(p.x / 4) + Math.floor(p.z / 4) * 1024 + (breach ? 1e7 : local ? 2e7 : 0);
    this.calls.set(cell, { x: p.x, z: p.z, until: now + (breach ? 4 : 2.6), breach, local });
  }

  update(now: number) {
    this.audible.clear();
    for (const [cell, call] of this.calls) {
      if (call.until <= now) this.calls.delete(cell);
      else this.audible.add(call, call.local ? combatRange : 18);
    }
  }

  listen(z: Mob, nav: Navigation, now: number) {
    const nearby = this.audible.at(z);
    if (!nearby) return;
    const range = z.kind === 'runner' || z.frenzy ? 18 : 13;
    let best = Infinity,
      pick: Call | undefined;
    for (const call of nearby) {
      if (call.until <= now || (call.breach && (z.fromPile || call.z <= z.z + 0.6))) continue;
      const d = dist2(call, z);
      if (d < 1.5 || d > (z.fromPile || call.local ? combatRange ** 2 : range * range)) continue;
      const score = d * (call.breach ? 0.65 : 1);
      if (score < best && nav.clear(z, call)) {
        pick = call;
        best = score;
      }
    }
    return pick;
  }
}
