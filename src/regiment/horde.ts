import { Vicinity } from './spatial';
import type { Mob } from './battle';
import type { Navigation } from './navigation';
import { dist2, type Point } from './world';

// Only real combat creates calls. Investigating a spot never relays it.
export const pileSight = 5.5;
export const combatRange = 8;
export type Call = Point & { until: number; breach: boolean; local?: boolean };
export class Horde {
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
