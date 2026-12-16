import type { Battle, Corpse, Man } from './battle';
import { fieldRole } from './colour-party';
import type { Navigation } from './navigation';
import { studied } from './studies';
import { dist2, type Point } from './world';

const radius = 5,
  limit = 8;
export const moundSize = 18,
  warningTime = 50,
  torchReach = 12,
  riseReach = 18,
  restTime = 10;
type Detail = Point & { face: number; step: number; path: Point[]; nav: Navigation; revision: number };
type Heap = Point & { count: number };
type Site = Point & {
  phase: 'warning' | 'burning' | 'active';
  raised: number;
  empty?: boolean;
  due: number;
  lit: number;
  tended: number;
  crew?: Detail;
  retry: number;
};

// Sparse, anchored clusters. The simulation touches a few neighbours at
// death and at most eight timed sites, independent of the corpse archive.
export class Pyres {
  private readonly heaps = new Map<number, Heap[]>();
  readonly sites: Site[] = [];
  readonly torches: Man[] = [];
  private next = 0;
  private last = 0;
  constructor(private readonly b: Battle) {}
  deposit(body: Corpse) {
    if (
      body.transient ||
      this.sites.length >= limit ||
      this.sites.some((s) => dist2(s, body) < (radius * 2) ** 2)
    )
      return;
    const col = Math.floor(body.x / radius),
      row = Math.floor(body.z / radius);
    let nearest: Heap | undefined,
      d = radius ** 2;
    for (let x = col - 1; x <= col + 1; x++)
      for (let z = row - 1; z <= row + 1; z++) {
        const cell = this.heaps.get(x + z * 4096);
        if (cell)
          for (const h of cell) {
            const r = dist2(body, h);
            if (r < d) {
              d = r;
              nearest = h;
            }
          }
      }
    if (!nearest) {
      const key = col + row * 4096,
        cell = this.heaps.get(key) ?? [];
      cell.push({ x: body.x, z: body.z, count: 1 });
      this.heaps.set(key, cell);
      return;
    }
    if (++nearest.count !== moundSize || this.sites.some((s) => dist2(s, nearest!) < (radius * 2) ** 2))
      return;
    const { x, z } = nearest;
    this.sites.push({
      x,
      z,
      phase: 'warning',
      raised: 0,
      due: this.b.time + warningTime,
      lit: 0,
      tended: 0,
      retry: 0,
    });
    if (this.sites.length === 1)
      this.b.message('Restless dead · Bring a torch bearer within 12 m before they rise', true);
  }
  submerge(hole: Point, r: number) {
    for (const [key, cell] of this.heaps) {
      const kept = cell.filter((p) => dist2(p, hole) > r * r);
      if (!kept.length) this.heaps.delete(key);
      else if (kept.length !== cell.length) this.heaps.set(key, kept);
    }
    for (let i = this.sites.length - 1; i >= 0; i--)
      if (dist2(this.sites[i], hole) <= r * r) this.sites.splice(i, 1);
  }
  private resolve(site: Site, burn: boolean) {
    const b = this.b;
    site.crew = undefined;
    site.lit = b.time;
    site.phase = burn ? 'burning' : 'active';
    if (!burn) {
      site.tended = 0;
      b.message('Restless dead · The mound has awakened', true);
      this.pulse(site);
      return;
    }
    // Preserve stretcher patients and scripted sleepers. Both may still
    // need to leave this location even after the permanent pile is gone.
    b.surface.submerge(site, radius, true);
    for (let i = b.corpses.length - 1; i >= 0; i--) {
      const body = b.corpses[i];
      if (!body.transient && dist2(site, body) <= radius ** 2) b.corpses.splice(i, 1);
    }
  }
  // A dormant source checks for fresh casualties but cannot manufacture
  // attackers out of empty ground. Only search on a pulse, never per tick.
  private pulse(site: Site) {
    const b = this.b;
    const seconds = b.c.difficulty === 'story' ? 10 : b.c.difficulty === 'imperial' ? 5 : 6;
    site.due = b.time + seconds;
    // The last few risen must be clearable without extending the mop-up.
    if (
      b.wave === b.plan.waveCounts.length &&
      !b.pending &&
      !b.mobs.some((m) => m.health > 0 && !m.fromPile && !m.troop?.unit.retreat)
    )
      return;
    let chosen: Corpse | undefined,
      best = -Infinity;
    const consider = (body: Corpse) => {
      if (body.transient || body.stirring || b.time - body.time < restTime) return;
      const distance = dist2(body, site);
      if (distance > riseReach ** 2 || b.ice?.open(body.x, body.z, 0.68)) return;
      // Outside bodies go first. Then peel the visible crest off the heap.
      const score = (distance > radius ** 2 ? 10 : 0) + (body.lift ?? 0) - distance * 0.001;
      if (score > best) {
        chosen = body;
        best = score;
      }
    };
    for (const body of b.corpses) consider(body);
    for (let z = Math.floor((site.z - riseReach) / 12); z <= Math.floor((site.z + riseReach) / 12); z++)
      for (let x = Math.floor((site.x - riseReach) / 12); x <= Math.floor((site.x + riseReach) / 12); x++) {
        const patch = b.surface.patches.get(x + z * 4096);
        if (patch) for (const body of patch.bodies) consider(body);
      }
    site.empty = !chosen;
    if (!chosen) return;
    b.stirFromPile(chosen);
    site.raised++;
  }
  private dispatch(site: Site) {
    const b = this.b,
      h = b.hospital!,
      nav = b.roads;
    const goal = nav.space(site);
    if (dist2(goal, site) > radius ** 2) return;
    for (const clinic of h.facilities(b).sort((a, c) => dist2(a, site) - dist2(c, site))) {
      const { entrance } = h.gate(clinic, 1, nav);
      const way = nav.via(entrance, goal);
      if (way)
        return {
          x: entrance.x,
          z: entrance.z,
          face: 0,
          step: 0,
          path: [...way, goal],
          nav,
          revision: nav.revision,
        };
    }
  }
  private advance(t: Detail, dt: number) {
    const p = t.path[0];
    if (!p) return;
    const d = Math.sqrt(dist2(t, p)),
      step = Math.min(d, dt * this.b.hospital!.plan.pace * 1.08);
    if (d > 0.001) {
      const dx = p.x - t.x,
        dz = p.z - t.z;
      t.face = Math.atan2(dx, -dz);
      t.x += (dx * step) / d;
      t.z += (dz * step) / d;
      t.step += step * 4;
    }
    if (d <= step + 0.001) t.path.shift();
  }
  update() {
    const b = this.b,
      now = b.time;
    if (now >= this.next) {
      this.next = now + 0.25;
      this.torches.length = 0;
      for (const s of b.squads)
        if (!s.routing && b.onField(s.id))
          for (const p of s.men)
            if (p.hp > 0 && !p.recovery && fieldRole(p) === 'torch') this.torches.push(p);
    }
    const dt = Math.min(0.25, now - this.last);
    this.last = now;
    if (!this.sites.length) return;
    const h = b.hospital;
    // Rescue dispatch always owns first claim on the shared team budget.
    let spare = h && studied(b.c, 'relays') && !h.waiting.length ? h.plan.bearers - h.teams.length : 0;
    if (b.fieldSecured) return;
    const busy = new Set<Man>();
    for (const site of this.sites) {
      if (site.phase === 'burning' || b.ice?.open(site.x, site.z, 0.68)) continue;
      if (site.phase === 'active') {
        if (now >= site.due) this.pulse(site);
        continue;
      }
      const torch = this.torches.find(
        (p) => p.hp > 0 && !busy.has(p) && dist2(p, site) <= torchReach ** 2 && b.roads.clear(p, site),
      );
      if (torch) busy.add(torch);
      if (torch || spare <= 0) site.crew = undefined;
      else {
        if (site.crew && (site.crew.nav !== b.roads || site.crew.revision !== b.roads.revision))
          site.crew = undefined;
        if (!site.crew && now >= site.retry) {
          site.crew = this.dispatch(site);
          site.retry = now + 1.5;
        }
        if (site.crew) {
          spare--;
          this.advance(site.crew, dt);
        }
      }
      const tending = torch || (site.crew && !site.crew.path.length);
      site.tended = tending ? site.tended + dt : 0;
      if (site.tended >= 4) this.resolve(site, true);
      else if (now >= site.due) this.resolve(site, false);
    }
  }
}
