import { WoodFire } from './wood-fire';
import { assignment, escortPost } from './colour-party';
import { torchTip, throwWindup } from './orchard/sockets';
import { BuildingFire, nearWall, torchTarget, type Structure } from './building-fire';
import type { Battle, Corpse, Man, Mob, Squad } from './battle';
import type { Station } from './orders-book';
import { scene } from './road';
import { fits } from './quartermaster';
import { torchKit, type TorchKit } from './studies';
import { offLimits } from './deployment';
import { heatQuery, PyreFire, visitDead, type Ash, type Toss } from './pyre-fire';
import { brook, dist2, ground, water, type Point } from './world';

export const radius = 5;
const maxBatch = 8,
  limit = 8;
export const moundSize = 36,
  innerRadius = 2.5,
  innerMinimum = 12,
  severeRot = 54,
  warningTime = 50,
  torchReach = 12,
  blueRadius = 3.5,
  riseReach = 18,
  restTime = 6;
export type Victim = Man | Mob | Corpse;
// The frozen columns follow the actual escort posts, including on replay.
const retreat: Record<string, Station[]> = {
  Medyn: ['orchard', 'crest'],
  Yelnya: ['crest', 'east'],
  Krasny: ['orchard', 'upper', 'gate'],
  Orsha: ['far', 'span'],
  Berezina: ['ford', 'bridge', 'road'],
};
export const thawRadius = 9;
const thawTime = 4;
// Keep the spread and exposure curves independent of the ignition threshold.
const fullPressure = 72;
type Heap = Point & { count: number };
type Site = Point & {
  phase: 'warning' | 'burning' | 'active' | 'ground';
  manual?: boolean;
  blue?: boolean;
  owner?: Man;
  kit?: TorchKit;
  heat?: { owner: Man; power: number; wet: number };
  expires?: number;
  building?: Structure;
  raised: number;
  reach: number;
  core: number;
  dense: boolean;
  frozen?: boolean;
  strength: number;
  lights: Corpse[];
  search: number;
  mark?: { target: Victim; exposure: number };
  empty?: boolean;
  due: number;
  lit: number;
  tended: number;
  revision?: number;
  bearer?: Man;
  aim?: Point;
  toss?: Toss;
  fire?: PyreFire;
};

// Sparse, anchored clusters. The simulation touches a few neighbours at
// death and at most eight timed sites, independent of the corpse archive.
export class Pyres {
  private readonly heaps = new Map<number, Heap[]>();
  readonly sites: Site[] = [];
  readonly buildings = new BuildingFire();
  readonly woods = new WoodFire();
  readonly ash: Ash[] = [];
  private last = 0;
  private nextHeat = 0;
  // Seven Nights starts with six small companies and no campaign research.
  // Let the maximum pressure rise with the siege, reaching full force in endless play.
  private get pressureLimit() {
    const c = this.b.c;
    if (!c.route) return Math.min(1, c.night / 10);
    // Small workshop exercises can field a single company without any camp staff.
    return c.route.custom ? Math.min(1, c.companies.length / 4) : 1;
  }
  // Keep the opening watch playable with a small garrison. Accelerate
  // sharply as the siege transitions to endless play.
  private get surge() {
    return this.pressureLimit ** 5;
  }
  constructor(private readonly b: Battle) {}
  get frozenPosts() {
    const b = this.b;
    if (!b.orders || b.c.route?.custom) return [];
    const posts = b.orders.sites;
    const name = scene(b.map).name;
    return (retreat[name] ?? []).map((key) => {
      const p = posts[key];
      if (name !== 'Berezina' || key === 'road') return p;
      const x=p.x+Math.sign(p.x)*13;
      return b.roads.space({x,z:brook(x,b.map)-11});
    });
  }

  seedRetreat() {
    const b = this.b;
    for (const [i, post] of this.frozenPosts.entries()) {
      const centre = b.roads.space(
        post,
        undefined,
        (p) => !water(p.x, p.z, b.map) && this.sites.every((s) => dist2(s, p) > (2 * radius) ** 2),
      );
      const site = this.site(centre);
      // A deterministic spiral keeps the pile fixed on retry without consuming combat RNG.
      for (let j = 0; j < 48; j++) {
        const angle = j * 2.4 + i;
        let r = Math.sqrt(j) * 0.55;
        const p = { ...centre };
        do {
          p.x = centre.x + Math.cos(angle) * r;
          p.z = centre.z + Math.sin(angle) * r;
          r *= 0.65;
        } while (r > 0.05 && (b.roads.solid(p) || water(p.x, p.z, b.map)));
        const body: Corpse = {
          x: p.x,
          z: p.z,
          angle: angle * 1.37,
          time: -60,
          id: 9000000 + i * 100 + j,
          ci: -1,
          kind: 'man',
          permanent: true,
          russian: j % 3 === 0,
          enemyRole: j % 3 === 0 ? 'line' : undefined,
        };
        b.surface.deposit(body, 1);
        b.surface.archive(body);
      }
      this.survey(site, false);
      site.frozen = true;
      site.due = Infinity;
      this.sites.push(site);
    }
  }

  deposit(body: Corpse) {
    if (body.transient || this.sites.some((s) => !s.manual && dist2(s, body) < (radius * 2) ** 2)) return;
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
    if (
      ++nearest.count < moundSize ||
      this.sites.some((s) => !s.manual && dist2(s, nearest!) < (radius * 2) ** 2)
    )
      return;
    // The heap counter is only a cheap candidate filter. Burned and removed
    // bodies cannot supply either half of the ignition requirement.
    const site = this.site(nearest);
    this.survey(site, false);
    if (!site.dense) return;
    // Keep the bound on simultaneous sources, never on the number of
    // outbreaks in a long battle. Depleted sites yield to fresh piles.
    if (this.sites.length >= limit && this.sites.filter((s) => !s.manual).length >= limit) {
      const idle = this.sites.findIndex((s) => s.empty && !s.toss && !s.bearer && s.phase !== 'burning');
      if (idle < 0) return;
      this.sites.splice(idle, 1);
    }
    nearest.count = 0;
    this.sites.push(site);
    if (this.sites.length === 1)
      this.b.message('Restless dead · Select equipped infantry and choose Torch', true);
  }
  private site({ x, z }: Point, manual = false): Site {
    return {
      x,
      z,
      manual,
      phase: manual ? 'ground' : 'warning',
      raised: 0,
      reach: radius,
      core: 0,
      dense: false,
      strength: 0,
      lights: [],
      search: 0,
      due: this.b.time + warningTime,
      lit: 0,
      tended: 0,
    };
  }
  submerge(hole: Point, r: number) {
    for (let z = Math.floor((hole.z - r) / radius); z <= Math.floor((hole.z + r) / radius); z++)
      for (let x = Math.floor((hole.x - r) / radius); x <= Math.floor((hole.x + r) / radius); x++) {
        const key = x + z * 4096;
        const cell = this.heaps.get(key);
        if (!cell) continue;
        const kept = cell.filter((p) => dist2(p, hole) > r * r);
        if (!kept.length) this.heaps.delete(key);
        else if (kept.length !== cell.length) this.heaps.set(key, kept);
      }
    for (let i = this.sites.length - 1; i >= 0; i--)
      if (dist2(this.sites[i], hole) <= r * r && !this.sites[i].fire) {
        this.stop(this.sites[i]);
        this.sites.splice(i, 1);
      }
  }
  incendiaryTarget(at: Point) {
    if (torchTarget(this.b, at)) return true;
    let found = false;
    visitDead(this.b, at, 1.5, () => { found = true; }, 'fire');
    return found;
  }
  ignitionRadius(radius: number) {
    return radius * (1 - .45 * this.b.weather.rain);
  }
  ignite({ x, z }: Point, radius: number, owner?: Man) {
    radius = this.ignitionRadius(radius);
    const at = { x, z };
    this.buildings.ignite(this.b, at, radius, owner);
    const fire = new PyreFire(this.b, at, radius);
    if (!fire.lit) return;
    const site = this.site(at, true);
    site.fire = fire;
    site.owner = owner;
    site.phase = 'burning';
    site.lit = this.b.time;
    this.sites.push(site);
  }
  blast(at: Point, r: number) {
    const b = this.b;
    const lost: Corpse[] = [];
    visitDead(b, at, r, (body) => lost.push(body), 'blast');
    for (const body of lost) {
      body.destroyed = true;
      b.surface.unearth(body);
      const i = b.corpses.indexOf(body);
      if (i >= 0) b.corpses.splice(i, 1);
    }
    // Hits on the core break the source. A glancing impact only removes
    // local fuel. Refresh warning lights and exposure before the next pulse.
    this.submerge(at, r);
    for (const site of this.sites) {
      if (site.fire) {
        if (site.fire.inRange(at, r)) site.fire.refreshHeat();
        continue;
      }
      if (site.manual || dist2(site, at) > (site.reach + r) ** 2) continue;
      this.survey(site, false);
      if (site.core < severeRot) site.mark = undefined;
      if (site.empty) {
        site.strength = 0;
        this.stop(site);
      }
    }
  }
  private awaken(site: Site) {
    site.phase = 'active';
    this.b.message('Restless dead · The mound has awakened', true);
    site.reach = 7;
    site.strength = 0;
    this.pulse(site);
  }
  // Only a small neighbourhood is inspected. Recount real bodies because
  // another mound, the ice or a fire may already have removed some of them.
  private survey(site: Site, draw: boolean) {
    const b = this.b,
      reach = site.reach;
    const chosen: Corpse[] = [],
      scores: number[] = [];
    let core = 0,
      inner = 0,
      available = 0,
      seen = 0;
    const lights = site.lights;
    lights.length = 0;
    visitDead(b, site, reach, (body) => {
      const d = dist2(body, site);
      // Sample a handful of actual positions for the lights without
      // sorting a whole pile or using the simulation's random stream.
      seen++;
      const i = seen <= 16 ? seen - 1 : (Math.imul(body.id, 2654435761) >>> 0) % seen;
      if (i < 16) lights[i] = body;
      if (d <= radius * radius) core++;
      if (d <= innerRadius ** 2) inner++;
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
    });
    site.core = core;
    site.dense = core >= moundSize && inner >= innerMinimum;
    site.empty = !seen;
    return { chosen, available, seen };
  }

  private pulse(site: Site) {
    const b = this.b;
    const seconds = b.c.difficulty === 'story' ? 1.65 : b.c.difficulty === 'imperial' ? 0.95 : 1.15;
    const { chosen, available, seen } = this.survey(site, true);
    // The local pile sets the ceiling. A fringe of scattered casualties
    // can feed an established mound but cannot cause lethal rot on its own.
    const pressure = Math.min(1, site.core / fullPressure);
    site.strength = Math.min(site.strength, pressure);
    const surge = this.surge;
    const batch = Math.min(
      available,
      site.raised === 0 ? (site.frozen ? 6 : 1) : 1 + Math.floor(surge + site.strength * (3.5 + 2.5 * surge)),
    );
    for (let i = 0; i < batch; i++) {
      const body = chosen[i];
      if (dist2(site, body) <= radius * radius) site.core--;
      b.stirFromPile(body);
      site.raised++;
    }
    site.empty = batch === seen;
    if (site.empty) site.strength = 0;
    site.due =
      b.time +
      (available ? (seconds * (5.25 - 4.25 * surge)) / (1 + (2 - 1.35 * surge) * site.strength) : 0.85);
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
        ? // Preserve the original respite between volleys in Seven Nights.
          p.hp > 0 && !p.fled && (!!b.c.route || !p.recovery) && (!!p.wing || b.onField(p.man.company))
        : 'health' in p
          ? p.health > 0 && !!p.troop
          : !!p.patient && p.patient !== 'revival' && !p.stirring);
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
  // A plain right-click on a glow or its core sends the nearest available soldier.
  // Drag orders and ordinary movement outside these small targets are unchanged.
  equipped(squads: readonly Squad[]) {
    return squads.some((s) => this.hasTorches(s));
  }
  blueEquipped(squads: readonly Squad[]) {
    return squads.some(s => this.hasTorches(s) && torchKit(this.b.c,s.id).blue);
  }
  private hasTorches(s: Squad) {
    const co = this.b.c.companies[s.id];
    return !!co.gear.torches && fits(co, 'torches') && this.b.onField(s.id) && s.men.length > 0;
  }
  target(at: Point) {
    if (this.b.fieldSecured) return;
    let best: Site | undefined,
      nearest = Infinity;
    for (const site of this.sites) {
      if (site.manual || site.phase === 'burning' || site.empty) continue;
      let d = dist2(at, site);
      if (d > radius ** 2) d = Infinity;
      for (const p of site.lights) {
        const gap = dist2(at, p);
        if (gap < 2.3 ** 2) d = Math.min(d, gap);
      }
      if (d < nearest) {
        best = site;
        nearest = d;
      }
    }
    return best;
  }
  private stop(site: Site, returning = true) {
    const p = site.bearer;
    if (!p) return;
    delete site.bearer;
    delete site.aim;
    delete p.torchPost;
    if (!site.toss) delete p.tossAt;
    site.tended = 0;
    if (returning && p.hp > 0 && !p.fled && !this.b.squads[p.man.company]?.routing) {
      const path = this.b.roads.via(p, p.goal);
      p.path = path ?? [];
      if (!path) p.goal = { x: p.x, z: p.z };
    }
  }
  cancel(id: number, returning = true) {
    for (const site of this.sites) if (site.bearer?.man.company === id) this.stop(site, returning);
  }
  private ready(s: Squad, p: Man) {
    return (
      !s.routing &&
      !s.fleeing &&
      p.hp > 0 &&
      !p.gun && !p.gunPost &&
      !p.fled &&
      !assignment(s, p) &&
      !escortPost(s.fallenColours, p) &&
      !this.b.duty?.carryingPrize(p) &&
      s.fallenColours?.runner !== p
    );
  }
  private approach(p: Man, site: Point) {
    const b = this.b,
      nav = b.roads;
    const range = torchKit(b.c, p.man.company).reach;
    if (dist2(p, site) <= range ** 2 && nav.clear(p, site))
      return { post: { x: p.x, z: p.z }, path: [] };
    if (b.squads[p.man.company].order.station) return;
    const angle = Math.atan2(p.z - site.z, p.x - site.x);
    for (const offset of [0, 0.55, -0.55, 1.15, -1.15, 1.9, -1.9, Math.PI]) {
      const post = nav.space({
        x: site.x + Math.cos(angle + offset) * (range - 3),
        z: site.z + Math.sin(angle + offset) * (range - 3),
      });
      const d = dist2(post, site);
      if (
        d < 6 ** 2 ||
        d > range ** 2 ||
        offLimits(b.map, true, post) ||
        nav.solid(post) ||
        !nav.clear(post, site)
      )
        continue;
      const path = nav.via(p, post);
      if (path) return { post, path };
    }
  }
  // Ground orders can target a single casualty before a mound forms.
  // They share the throwing animation and fire simulation, never the rot budget.
  orderAt(point: Point, squads: readonly Squad[], blue = false) {
    const b = this.b;
    if (b.orders?.protectedCity) return 'Hold fire under the flag of truce';
    const building = !blue && torchTarget(b, point);
    if (!building && (water(point.x, point.z, b.map) || b.ice?.open(point.x, point.z))) return 'Choose dry ground';
    if (blue) {
      if (!this.blueEquipped(squads)) return 'Research Blue Flame and equip infantry with torches';
      const spot = this.site(point, true);
      spot.blue = true;
      const error = this.dispatch(spot, squads, point);
      if (!error) this.sites.push(spot);
      return error;
    }
    if (building) {
      if (b.ceasefire && 'section' in building) return 'Truce · Fire only at the dead';
      if (!('height' in building || 'section' in building) || ('section' in building && b.rivalCamp?.seized))
        return 'Friendly position · Choose another target';
      if (this.buildings.burning.has(building) || this.sites.some(s => s.building === building))
        return 'Building already targeted';
      const spot = this.site(building, true);
      spot.building = building;
      const error = this.dispatch(spot, squads, point);
      if (!error) this.sites.push(spot);
      return error;
    }
    const site = this.target(point);
    if (site) {
      let near = false;
      visitDead(b, point, 1.8, () => {
        near = true;
      });
      if (near) return this.dispatch(site, squads, point);
    }
    if (this.sites.some((s) => s.manual && (s.bearer || s.toss) && dist2(point, s) < 1))
      return 'Torch already ordered';
    const spot = this.site(point, true);
    const error = this.dispatch(spot, squads, point);
    if (!error) this.sites.push(spot);
    return error;
  }
  order(site: Site, squads: readonly Squad[], point: Point = site) {
    if (this.b.orders?.protectedCity) return 'Hold fire under the flag of truce';
    const b = this.b;
    if (
      b.state !== 'fight' ||
      b.fieldSecured ||
      site.phase === 'burning' ||
      site.empty ||
      !this.sites.includes(site)
    )
      return 'No restless dead here';
    if (site.bearer || site.toss) return 'Torch already ordered';
    // A mature site can have no fuel left at its original centre.
    // Snap to a real casualty near the chosen glow, only once per order.
    let nearest = Infinity;
    const aim = { x: site.x, z: site.z };
    visitDead(b, site, site.reach, (body) => {
      const d = dist2(body, point);
      if (d < nearest) {
        aim.x = body.x;
        aim.z = body.z;
        nearest = d;
      }
    });
    if (nearest === Infinity) return 'No restless dead here';
    return this.dispatch(site, squads, aim);
  }
  private dispatch(site: Site, squads: readonly Squad[], point: Point) {
    const b = this.b;
    if (b.state !== 'fight') return 'Orders only during battle';
    if (site.bearer || site.toss) return 'Torch already ordered';
    const aim = { x: point.x, z: point.z };
    const candidates: Man[] = [];
    for (const s of squads)
      if (!s.wheel && this.hasTorches(s) && (!site.blue || torchKit(b.c,s.id).blue))
        for (const p of s.men)
          if (!p.torchPost && !p.shot && !p.thrust && (p.tossUntil ?? 0) <= b.time && this.ready(s, p))
            candidates.push(p);
    if (!candidates.length) return 'No available soldier with torches';
    candidates.sort((a, d) => dist2(a, aim) - dist2(d, aim));
    for (const p of candidates) {
      if (site.building) Object.assign(aim, nearWall(site.building, p));
      const route = this.approach(p, aim);
      if (!route) continue;
      delete p.tossAt;
      delete p.tossUntil;
      site.bearer = p;
      site.aim = aim;
      site.tended = 0;
      site.revision = b.roads.revision;
      p.torchPost = { ...route.post, look: Math.atan2(aim.x - route.post.x, route.post.z - aim.z) };
      p.path = route.path;
      return '';
    }
    return 'No clear throwing position · Move closer';
  }
  private tend(site: Site, dt: number) {
    const b = this.b,
      now = b.time;
    if (site.toss) {
      if (now < site.toss.end) return;
      if (site.blue) {
        // Never construct a PyreFire here. Blue light cannot claim a pile,
        // light a building, consume a fallen soldier or harm a bearer.
        delete site.toss;
        site.phase = 'burning';
        site.lit = now;
        site.expires = now + 5 - 1.5 * b.weather.rain * (site.kit?.wet ?? 1);
        return;
      }
      if (site.building && !(b.ceasefire && 'section' in site.building)) this.buildings.light(site.building, now, site.owner, site.kit);
      const fire = new PyreFire(b, site.toss.to, undefined, site.kit);
      if (site.owner && site.kit) site.heat = { owner: site.owner, power: site.kit.power, wet: site.kit.wet };
      delete site.toss;
      if (!fire.lit && !site.manual) return;
      site.phase = 'burning';
      site.fire = fire;
      site.lit = now;
      site.mark = undefined;
      site.lights.length = 0;
      return;
    }
    const p = site.bearer;
    if (!p) return;
    const s = b.squads[p.man.company];
    if (
      !this.hasTorches(s) ||
      !this.ready(s, p) ||
      !p.torchPost ||
      !s.men.includes(p) ||
      site.empty ||
      s.wheel
    ) {
      this.stop(site, !s.routing && !s.wheel);
      return;
    }
    if (site.revision !== b.roads.revision) {
      this.stop(site);
      b.message('Torch order interrupted · Route changed');
      return;
    }
    if (p.path.length || dist2(p, p.torchPost) > 0.015) return;
    const aim = site.aim!;
    const kit = torchKit(b.c, s.id);
    if (dist2(p, aim) > kit.reach ** 2 || !b.roads.clear(p, aim)) {
      this.stop(site);
      b.message('Torch order interrupted · No clear throw');
      return;
    }
    // Start winding up on arrival. No stationary preparation timer.
    p.tossAt ??= now + throwWindup;
    site.tended += dt;
    if (now < p.tossAt) return;
    p.tossAt = now;
    const d = Math.sqrt(dist2(p, aim));
    const end = now + 0.68 + 0.045 * d;
    const { x, z } = aim;
    const tip = torchTip(p, now, true);
    site.owner = p;
    site.kit = kit;
    site.toss = {
      from: { x: tip.x, z: tip.z, y: ground(p.x, p.z, b.map) + (p.lift ?? 0) + tip.height },
      to: { x, z, y: b.surface.level(x, z) + 0.23 },
      start: now,
      end,
    };
    p.tossUntil = end;
    this.stop(site);
  }
  update() {
    const b = this.b,
      now = b.time;
    const dt = Math.min(0.25, now - this.last);
    this.last = now;
    this.buildings.update(b, dt);
    if (!this.sites.length && !this.buildings.burning.size && !this.woods.flames.length) return;
    this.woods.update(b);
    for (let i = this.sites.length - 1; i >= 0; i--) {
      const site = this.sites[i];
      if (site.manual) {
        if (site.expires !== undefined) {
          if (now >= site.expires || b.ice?.open(site.x, site.z)) this.sites.splice(i, 1);
          else if (now >= this.nextHeat) b.blueFire(site, site.kit?.blueRadius ?? blueRadius, site.owner, site.kit?.power, site.kit?.wet);
          continue;
        }
        if (site.fire ? !site.fire.update(b, this.ash) : !site.bearer && !site.toss) this.sites.splice(i, 1);
        continue;
      }
      if (!site.fire || site.fire.update(b, this.ash)) continue;
      this.survey(site, false);
      if (!site.dense) {
        this.sites.splice(i, 1);
        continue;
      }
      // An isolated patch can burn out before the flame reaches the
      // main heap. An intact core gets a new warning, never a free purge.
      delete site.fire;
      site.phase = 'warning';
      site.strength = site.raised = 0;
      site.reach = radius;
      site.search = now;
      site.due = now + warningTime;
    }
    if (now >= this.nextHeat) {
      this.nextHeat = now + 0.25 - 1e-8;
      const fires = this.sites.filter(s => s.fire);
      if (fires.length || this.buildings.burning.size || this.woods.flames.length) {
        const nearby = heatQuery(fires, now);
        b.scorch(p => {
          const site = nearby(p);
          if (site) return site.heat ?? site.owner ?? true;
          return this.buildings.touches(p) || this.woods.touches(p);
        });
      }
    }
    // Never prolong the last wave with a self-sustaining loop.
    const clearing =
      b.fieldSecured ||
      (b.wave === b.plan.waveCounts.length &&
        !b.pending &&
        !b.mobs.some((m) => m.health > 0 && !m.fromPile && !m.troop?.unit.retreat));

    for (const site of this.sites) {
      if (site.phase === 'burning' || b.ice?.open(site.x, site.z, 0.68)) continue;
      if (site.manual) {
        this.tend(site, dt);
        continue;
      }
      if (clearing) {
        site.mark = undefined;
        site.empty = true;
        this.stop(site);
        if (site.toss) this.tend(site, dt);
        continue;
      }
      if (site.phase === 'active') {
        if (!site.empty) {
          site.strength = Math.min(
            site.core / fullPressure,
            this.pressureLimit,
            site.strength + dt / (36 - 20 * this.surge),
          );
          const limit = riseReach + 10 * Math.max(0, (site.strength - 0.25) / 0.75);
          if (site.reach < limit)
            site.reach = Math.min(
              limit,
              site.reach + dt * (0.32 + 0.4 * site.strength + this.surge * (1.33 + 1.4 * site.strength)),
            );
        }
        if (now >= site.due) this.pulse(site);
        this.expose(site, dt);
      } else {
        if (site.search <= now) {
          this.survey(site, false);
          site.search = now + 1;
        }
        // Density gates ignition only. Active mounds keep their expanding
        // reach and can raise even a single casualty on the fringe.
        if (!site.dense) {
          site.due = site.frozen ? Infinity : now + warningTime;
        } else if (site.frozen) {
          if (
            site.due === Infinity &&
            b.men.some((p) => p.hp > 0 && !p.fled && dist2(site, p) <= thawRadius ** 2)
          ) {
            site.due = now + thawTime;
            b.message('Frozen dead stirring · Burn the pile or move clear', true);
          }
        } else {
          site.due -= dt * this.pressureLimit * Math.min(1.5, (site.core - moundSize) / moundSize);
        }
        site.strength = Math.max(0, 1 - (site.due - now) / (site.frozen ? thawTime : warningTime));
      }
      this.tend(site, dt);
      if (site.phase === 'warning' && now >= site.due) {
        this.survey(site, false);
        if (site.dense) this.awaken(site);
      }
    }
  }
}
