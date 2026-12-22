import type { Appearance, Battle } from './battle';
import type { Detachment } from './columns';
import { windows } from './street-fighting';
import { landmarks, type Feature } from './geography';
import { approachRoad } from './opening-lines';
import { arena, clamp, crossing, dist2, river, type Point } from './world';

// Draw from the published strength of the first wave. Keep the formation
// IDs, officers, colours, ammunition and the commander's uncommitted reserve.
export class ForwardLines {
  readonly foot: Detachment[] = [];
  readonly horse: Detachment[] = [];
  readonly guns: Detachment[] = [];
  readonly ranks = new Map<Detachment, Appearance[]>();
  constructor(
    readonly b: Battle,
    entries: Appearance[],
    reserve?: ReadonlySet<Appearance>,
  ) {
    for (const a of entries) {
      const t = a.troop;
      if (!t || t.unit.flankGuard || t.unit.drill?.reserve || reserve?.has(a)) continue;
      const u = t.unit;
      if (!this.ranks.has(u)) {
        this.ranks.set(u, []);
        (t.role === 'crew' ? this.guns : u.cavalry ? this.horse : this.foot).push(u);
      }
      this.ranks.get(u)!.push(a);
    }
  }
  private aim(u: Detachment, destination: Point) {
    u.post = destination;
    u.approach = destination.x;
    u.axis = undefined;
    if (river(this.b.map)) u.center = crossing(destination.x, this.b.map);
  }
  // The starting position and destination can differ. A reserve committed
  // later must physically march from its assembly area or the road entrance.
  post(u: Detachment | undefined, at: Point, destination = at) {
    if (!u) return;
    this.aim(u, destination);
    const { right, front } = arena(this.b.map);
    for (const a of this.ranks.get(u)!) {
      const t = a.troop!;
      a.x = clamp(at.x + t.flank, 1 - right, right - 1);
      a.z = clamp(at.z - t.row * 1.48, front + 1, -15);
      a.goal = destination.x + t.flank;
      a.time = 0;
    }
    return u;
  }
  // Use the same physical windows as a player garrison. The main body
  // forms in the street, with a few files behind each accessible facade.
  house(u: Detachment | undefined, at: Point, held: Feature[], limit = 16) {
    if (!u) return;
    const f = landmarks(this.b.map)
      .filter((f) => f.kind === 'house' && !held.includes(f) && dist2(at, f) < 11 ** 2)
      .sort((a, b) => dist2(a, at) - dist2(b, at))[0];
    if (!f) return;
    const men = this.ranks
      .get(u)!
      .filter((a) => !a.troop!.loophole && (a.troop!.role === 'line' || a.troop!.role === 'guard'));
    const shutters = [];
    let count = 0;
    for (const p of windows(f)) {
      if (!p.deck || count >= limit || count >= men.length) break;
      if (this.b.roads.solid(p) || p.look === 0) continue;
      shutters.push(p);
      const a = men[count++];
      a.x = p.x;
      a.z = p.z;
      a.troop!.loophole = { house: f, at: { x: p.x, z: p.z }, lift: p.deck, look: p.look! };
    }
    if (count) {
      held.push(f);
      this.b.engineering.shutters.set(f, shutters);
      this.b.engineering.version++;
    }
    return f;
  }
  enter(u: Detachment | undefined, destination: Point, side: number, delay: number) {
    if (!u) return;
    this.aim(u, destination);
    const start = approachRoad(this.b, destination, side);
    for (const a of this.ranks.get(u)!) {
      const t = a.troop!,
        p = start(t.flank, t.row);
      a.x = p.x;
      a.z = p.z;
      a.goal = destination.x + t.flank;
      a.time = delay + t.row * 0.26;
    }
    return u;
  }
}
