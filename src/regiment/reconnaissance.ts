import type { Battle } from './battle';
import type { Contact, EnemyLine } from './enemy-drill';
import { battery, mounted } from './units';
import { dist2 } from './world';

// A report is a snapshot, never a reference to a formation or its orders.
// This is the only place the opposing staff can get a fresh French position.
// Individuals still have their own checks for a shot or hand-to-hand combat.
export function formations(b: Battle) {
  const list: Contact[] = [];
  for (const s of b.squads) {
    if (!s.men.length) continue;
    const arm = b.c.companies[s.id].arm;
    const guns = battery(arm);
    list.push({
      x: s.at.x,
      z: s.at.z,
      id: s.id,
      guns,
      assigned: 0,
      routing: !!s.routing,
      shots: s.shots,
      weight: s.men.length * (guns ? 12 : mounted(arm) ? 1.4 : 1),
    });
  }
  for (const w of b.wings)
    if (w.men.length)
      list.push({
        x: w.at.x,
        z: w.at.z,
        id: -1 - w.id,
        weight: w.men.length,
        routing: w.state === 'Routing',
        guns: false,
        assigned: 0,
      });
  return list;
}

function visible(b: Battle, line: EnemyLine, p: Contact, d: number) {
  if (d <= 19 ** 2) return true;
  const air = b.duty?.air,
    a = line.at;
  const range =
    (line.unit.cavalry ? 108 : line.battery ? 93 : 78) *
    (1 - Math.min(0.55, (air?.fog ?? 0) * 2.3)) *
    (1 - (air?.rain ?? 0) * 0.16);
  if (d > range ** 2 || !b.cover.clear(a, p)) return false;
  if (!air?.haze.length) return true;
  const n = Math.ceil(Math.sqrt(d) / 3.5);
  let smoke = 0;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    smoke += air.smoke[air.cell(a.x + (p.x - a.x) * t, a.z + (p.z - a.z) * t)] || 0;
    if (smoke > 1.05) return false;
  }
  return true;
}

export class Reconnaissance {
  private readonly reports = new Map<number, Contact>();
  private readonly shots = new Map<number, number>();
  private next = 0;
  get contacts() {
    return Array.from(this.reports.values());
  }
  // Before contact only broad sectors on the deployment line are known.
  // A night raid starts with the sentries alone watching the approaches.
  survey(b: Battle) {
    this.reports.clear();
    for (const p of formations(b)) {
      this.shots.set(p.id, p.shots ?? 0);
      if (b.orders?.script.engagement === 'raid' || Math.abs(p.z) > 42) continue;
      this.reports.set(p.id, {
        ...p,
        x: Math.round(p.x / 18) * 18,
        z: Math.round(p.z / 14) * 14,
        weight: Math.max(20, Math.round(p.weight / 40) * 40),
        routing: false,
        estimate: true,
        observed: b.time,
      });
    }
  }
  observe(b: Battle, lines: EnemyLine[]) {
    if (b.time < this.next || b.orders?.movements?.sleeping) return;
    this.next = b.time + (b.duty?.air.fog ? 1.35 : 0.67);
    const live = lines.filter((f) => f.alive && !f.unit.retreat);
    for (const p of formations(b)) {
      const fired = (p.shots ?? 0) > (this.shots.get(p.id) ?? 0);
      this.shots.set(p.id, p.shots ?? 0);
      let heard = false,
        seen = false;
      for (const line of live) {
        const d = dist2(line.at, p);
        if (visible(b, line, p, d)) {
          seen = true;
          break;
        }
        if (fired && d < (p.guns ? 148 : 84) ** 2) heard = true;
      }
      if (seen) this.reports.set(p.id, { ...p, observed: b.time });
      else if (heard && b.time - (this.reports.get(p.id)?.observed ?? -Infinity) > 2) {
        this.reports.set(p.id, {
          ...p,
          x: 18 * Math.round(p.x / 18),
          z: 18 * Math.round(p.z / 18),
          routing: false,
          weight: p.guns ? 60 : 80,
          observed: b.time,
          estimate: true,
        });
      }
    }
    for (const [id, p] of this.reports) {
      const age = b.time - p.observed!;
      // A scout arriving at an empty position invalidates the old report.
      if (age > 18 || (age > 1.6 && live.some((f) => dist2(f.at, p) < 15 ** 2))) this.reports.delete(id);
      else if (age > 2) p.estimate = true;
    }
  }
}
