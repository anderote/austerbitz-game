import type { Battle, Corpse, Man, Mob } from './battle';
import { fieldRole } from './colour-party';
import type { Navigation } from './navigation';
import { studied } from './studies';
import { dist2, type Point } from './world';

export const radius = 5;
const maxBatch = 4,
  limit = 8;
export const moundSize = 18,
  severeRot = moundSize * 3,
  warningTime = 50,
  torchReach = 12,
  riseReach = 18,
  restTime = 10;
export type Victim = Man | Mob | Corpse;
type Detail = Point & { face: number; step: number; path: Point[]; nav: Navigation; revision: number };
type Heap = Point & { count: number };
type Site = Point & {
  phase: 'warning' | 'burning' | 'active';
  raised: number;
  reach: number;
  core: number;
  strength: number;
  lights: Corpse[];
  search: number;
  mark?: { target: Victim; exposure: number };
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
  // Seven Nights starts with six small companies and no campaign research.
  // Let the maximum pressure rise with the siege, reaching full force in endless play.
  private get pressureLimit() {
    return this.b.c.route ? 1 : Math.min(1, this.b.c.night / 10);
  }
  constructor(private readonly b: Battle) {}
  deposit(body: Corpse) {
    if (body.transient || this.sites.some((s) => dist2(s, body) < (radius * 2) ** 2)) return;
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
    if (++nearest.count < moundSize || this.sites.some((s) => dist2(s, nearest!) < (radius * 2) ** 2)) return;
    // Keep the bound on simultaneous sources, never on the number of
    // outbreaks in a long battle. Depleted sites yield to fresh piles.
    if (this.sites.length >= limit) {
      const idle = this.sites.findIndex((s) => s.empty && s.phase !== 'burning');
      if (idle < 0) return;
      this.sites.splice(idle, 1);
    }
    const { x, z } = nearest;
    nearest.count = 0;
    this.sites.push({
      x,
      z,
      phase: 'warning',
      raised: 0,
      reach: radius,
      core: moundSize,
      strength: 0,
      lights: [],
      search: 0,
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
    site.mark = undefined;
    if (!burn) {
      site.tended = 0;
      b.message('Restless dead · The mound has awakened', true);
      site.reach = 7;
      site.strength = 0;
      this.pulse(site);
      return;
    }
    // Preserve stretcher patients and scripted sleepers. Both may still
    // need to leave this location even after the permanent pile is gone.
    site.lights.length = 0;
    b.surface.submerge(site, radius, true);
    for (let i = b.corpses.length - 1; i >= 0; i--) {
      const body = b.corpses[i];
      if (!body.transient && dist2(site, body) <= radius ** 2) b.corpses.splice(i, 1);
    }
  }
  // Only a small neighbourhood is inspected. Recount real bodies because
  // another mound, the ice or a fire may already have removed some of them.
  private survey(site: Site, draw: boolean) {
    const b = this.b,
      reach = site.reach;
    const chosen: Corpse[] = [],
      scores: number[] = [];
    let core = 0,
      available = 0,
      seen = 0;
    const lights = site.lights;
    lights.length = 0;
    const consider = (body: Corpse) => {
      if (body.transient || body.stirring) return;
      const d = dist2(body, site);
      if (d > reach * reach || b.ice?.open(body.x, body.z, 0.68)) return;
      // Sample a handful of actual positions for the lights without
      // sorting a whole pile or using the simulation's random stream.
      seen++;
      const i = seen <= 16 ? seen - 1 : (Math.imul(body.id, 2654435761) >>> 0) % seen;
      if (i < 16) lights[i] = body;
      if (d <= radius * radius) core++;
      if (b.time - body.time < restTime) return;
      available++;
      if (!draw) return;
      const score = (d > radius * radius ? 10 : 0) + (body.lift ?? 0) - d * 0.001;
      if (scores.length === maxBatch && score <= scores[maxBatch - 1]) return;
      let at = scores.length;
      while (at && score > scores[at - 1]) at--;
      scores.splice(at, 0, score);
      chosen.splice(at, 0, body);
      if (scores.length > maxBatch) {
        scores.pop();
        chosen.pop();
      }
    };
    for (const body of b.corpses) consider(body);
    for (let z = Math.floor((site.z - reach) / 12); z <= Math.floor((site.z + reach) / 12); z++)
      for (let x = Math.floor((site.x - reach) / 12); x <= Math.floor((site.x + reach) / 12); x++) {
        const patch = b.surface.patches.get(x + z * 4096);
        if (patch) for (const body of patch.bodies) consider(body);
      }
    site.core = core;
    site.empty = !seen;
    return { chosen, available, seen };
  }

  private pulse(site: Site) {
    const b = this.b;
    const seconds = b.c.difficulty === 'story' ? 10 : b.c.difficulty === 'imperial' ? 5 : 6;
    const { chosen, available, seen } = this.survey(site, true);
    // The local pile sets the ceiling. A fringe of scattered casualties
    // can feed an established mound but cannot cause lethal rot on its own.
    const pressure = Math.min(1, site.core / (4 * moundSize));
    site.strength = Math.min(site.strength, pressure);
    const batch = Math.min(available, 1 + Math.floor(site.strength * (maxBatch - 0.5)));
    for (let i = 0; i < batch; i++) {
      const body = chosen[i];
      if (dist2(site, body) <= radius * radius) site.core--;
      b.stirFromPile(body);
      site.raised++;
    }
    site.empty = batch === seen;
    if (site.empty) site.strength = 0;
    site.due = b.time + (available ? seconds / (1 + 2 * site.strength) : 2);
  }

  private expose(site: Site, dt: number) {
    const b = this.b;
    if (site.core < severeRot || site.empty) {
      site.mark = undefined;
      return;
    }
    const exposed = (p: Victim) =>
      dist2(site, p) <= radius * radius &&
      !b.ice?.open(p.x, p.z, 0.68) &&
      ('hp' in p
        ? p.hp > 0 && !p.fled && !p.recovery && (!!p.wing || b.onField(p.man.company))
        : 'health' in p
          ? p.health > 0 && !!p.troop
          : !!p.patient && !p.stirring);
    if (site.mark) {
      const target = site.mark.target;
      if (!exposed(target)) site.mark = undefined;
      else if ((site.mark.exposure += dt) >= ('patient' in target ? 6 : 12)) {
        // A neighbouring mound can drain the core while someone is marked.
        this.survey(site, false);
        if (site.core >= severeRot) b.turnFromRot(target);
        site.mark = undefined;
      }
      return;
    }
    if (site.search > b.time) return;
    site.search = b.time + 1;
    // One threatened person per core. A physically lifted casualty leaves
    // these collections, even if the crew is still on the way to a bed.
    let victim: Victim | undefined,
      nearest = Infinity;
    const consider = (p: Victim) => {
      const d = dist2(site, p);
      if (d < nearest && exposed(p)) {
        nearest = d;
        victim = p;
      }
    };
    for (const p of b.corpses) if (p.patient) consider(p);
    for (const p of b.surface.pending) if (p.patient) consider(p);
    if (!victim) {
      for (const p of b.men) consider(p);
      for (const p of b.allies) consider(p);
      for (const p of b.mobs) if (p.troop) consider(p);
    }
    if (victim) site.mark = { target: victim, exposure: 0 };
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
    for (let i = this.sites.length - 1; i >= 0; i--) {
      const site = this.sites[i];
      if (site.phase === 'burning' && now - site.lit > 11) this.sites.splice(i, 1);
    }
    const h = b.hospital;
    // Rescue dispatch always owns first claim on the shared team budget.
    let spare = h && studied(b.c, 'relays') && !h.waiting.length ? h.plan.bearers - h.teams.length : 0;
    if (b.fieldSecured) return;
    // Never prolong the last wave with a self-sustaining loop.
    const clearing =
      b.wave === b.plan.waveCounts.length &&
      !b.pending &&
      !b.mobs.some((m) => m.health > 0 && !m.fromPile && !m.troop?.unit.retreat);
    const busy = new Set<Man>();
    for (const site of this.sites) {
      if (site.phase === 'burning' || b.ice?.open(site.x, site.z, 0.68)) continue;
      if (clearing) {
        site.mark = undefined;
        site.empty = true;
        site.crew = undefined;
        continue;
      }
      if (site.phase === 'active') {
        if (!site.empty) {
          site.strength = Math.min(site.core / (4 * moundSize), this.pressureLimit, site.strength + dt / 36);
          const limit = riseReach + 10 * Math.max(0, (site.strength - 0.25) / 0.75);
          if (site.reach < limit)
            site.reach = Math.min(limit, site.reach + dt * (0.32 + 0.4 * site.strength));
        }
        if (now >= site.due) this.pulse(site);
        this.expose(site, dt);
      } else {
        if (site.search <= now) {
          this.survey(site, false);
          site.search = now + 1;
        }
        // Dense heaps mature earlier. The warning is entirely visual.
        site.strength = Math.min(1, Math.max(0, 1 - (site.due - now) / warningTime));
        if (site.core < moundSize) site.due += dt;
        else site.due -= dt * this.pressureLimit * Math.min(1.5, (site.core - moundSize) / (2 * moundSize));
      }
      if (site.empty || (site.phase === 'warning' && site.core < moundSize)) {
        site.crew = undefined;
        site.tended = 0;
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
      else if (site.phase === 'warning' && site.core >= moundSize && now >= site.due)
        this.resolve(site, false);
    }
  }
}
