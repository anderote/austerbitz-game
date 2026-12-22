import type { TorchKit } from './studies';
import type { Battle, Corpse } from './battle';
import { bodyAngle, bodyCentre } from './surface';
import { dist2, type Point } from './world';

export type Ash = Point & { angle: number; time: number };
export type Toss = { from: Point & { y: number }; to: Point & { y: number }; start: number; end: number };

// The surface archive is indexed in 12 m patches. Include both fresh and
// archived losses, even if they changed lists since the previous tick.
export function visitDead(
  b: Battle,
  at: Point,
  reach: number,
  visit: (body: Corpse) => void,
  mode: 'rot' | 'fire' | 'blast' = 'rot',
) {
  const consider = (body: Corpse) => {
    if (
      (mode !== 'blast' &&
        (body.transient || body.stirring || body.burn)) ||
      body.destroyed ||
      (body.horseOnly && mode === 'rot') ||
      body.patient ||
      dist2(at, body) > reach * reach ||
      b.ice?.open(body.x, body.z, 0.68)
    )
      return;
    visit(body);
  };
  for (const body of b.corpses) consider(body);
  if (mode === 'fire') for (const body of b.surface.pending) consider(body);
  for (let z = Math.floor((at.z - reach) / 12); z <= Math.floor((at.z + reach) / 12); z++)
    for (let x = Math.floor((at.x - reach) / 12); x <= Math.floor((at.x + reach) / 12); x++) {
      const patch = b.surface.patches.get(x + z * 4096);
      if (patch) for (const body of patch.bodies) consider(body);
    }
}

const scale = 1.5;
const cell = (p: Point) => Math.floor(p.x / scale) + Math.floor(p.z / scale) * 4096;
// Test actual distances even when a short gap spans multiple grid cells.
const spread = 2.5;
const steps = Math.ceil(spread / scale);
const adjacent: number[] = [];
for (let z = -steps; z <= steps; z++)
  for (let x = -steps; x <= steps; x++) {
    const gap = Math.hypot(Math.max(0, Math.abs(x) - 1), Math.max(0, Math.abs(z) - 1));
    if ((x || z) && gap * scale <= spread) adjacent.push(x + z * 4096);
  }
type Hearth = Point & { sparked?: boolean; fuel: Corpse[]; next: number; hot: number; since: number; until: number; layers: number; load: number; bed?: Ash; ash?: Ash };

// Heat passes between occupied neighbouring cells. A packed cell feeds
// its own flame one casualty at a time. No all-pairs comparisons.
export class PyreFire {
  readonly cells = new Map<number, Hearth>();
  private burning: Corpse[] = [];
  private tick = 0;
  private survey = 0;
  readonly lit: boolean;
  private rain: number;
  constructor(
    b: Battle,
    readonly origin: Point,
    blastRadius?: number,
    private readonly kit?: TorchKit,
  ) {
    this.rain = b.weather.rain * (kit?.wet ?? 1);
    if (kit?.pots) blastRadius = 2.5;
    this.gather(b);
    let first: Hearth | undefined;
    for (const h of this.cells.values()) if (!first || dist2(h, origin) < dist2(first, origin)) first = h;
    if (blastRadius !== undefined) {
      for (const h of this.cells.values())
        if (dist2(h, origin) <= blastRadius ** 2 && b.roads.clear(origin, h)) this.light(b, h);
    } else if (first && dist2(first, origin) < 2.5 ** 2 && b.roads.clear(origin, first)) this.light(b, first);
    this.lit = this.burning.length > 0;
    // A torch in bare earth smoulders briefly. Only connected fuel can
    // turn that short flare into a sustained fire.
    if (!this.lit)
      this.cells.set(cell(origin), {
        x: origin.x,
        z: origin.z,
        fuel: [],
        layers: 0,
        load: 0,
        next: 0,
        hot: 0,
        since: b.time,
        until: b.time + (2.5 - 1.75 * this.rain) * (kit?.duration ?? 1),
      });
  }
  get heatRadius() {
    return (this.kit?.radius ?? 1.5) * (1 - this.rain / 3);
  }
  touches(p: Point, now: number) {
    const reach = this.heatRadius;
    if (!this.inRange(p, reach)) return false;
    const k = cell(p);
    const span = reach > scale ? 2 : 1;
    for (let dz = -span*4096; dz <= span*4096; dz += 4096)
      for (let dx = -span; dx <= span; dx++) {
        const h = this.cells.get(k + dx + dz);
        if (h && h.until > now && dist2(h, p) <= reach ** 2) return true;
      }
    return false;
  }
  // Follow the burning bodies instead of stopping eight metres from the
  // first torch. Leave room for the next hop and the offset of a fallen body.
  private centre: Point = { x: 0, z: 0 };
  private radius = 8;
  inRange(p: Point, margin: number) {
    return dist2(this.centre, p) <= (this.radius + margin) ** 2;
  }
  private gather(b: Battle) {
    this.survey = b.time + 0.65;
    for (const h of this.cells.values()) h.fuel.length = 0;
    this.centre = this.origin;
    this.radius = 8;
    if (this.burning.length) {
      let left = Infinity, right = -Infinity, front = Infinity, rear = -Infinity;
      for (const body of this.burning) {
        left = Math.min(left, body.x);
        right = Math.max(right, body.x);
        front = Math.min(front, body.z);
        rear = Math.max(rear, body.z);
      }
      this.centre = { x: (left + right) / 2, z: (front + rear) / 2 };
      this.radius += Math.hypot(right - left, rear - front) / 2;
    }
    visitDead(
      b,
      this.centre,
      this.radius,
      (body) => {
        const at = bodyCentre(body, 1),
          k = cell(at);
        let h = this.cells.get(k);
        if (!h) this.cells.set(k, (h = { ...at, fuel: [], next: 0, hot: 0, since: 0, until: 0, layers: 0, load: 0 }));
        h.fuel.push(body);
      },
      'fire',
    );
    // Burn downwards from exposed bodies, keeping buried layers in place.
    for (const h of this.cells.values()) h.fuel.sort((a, d) => (a.lift ?? 0) - (d.lift ?? 0));
  }
  private light(b: Battle, h: Hearth) {
    const now = b.time;
    while (h.fuel.length) {
      const body = h.fuel.pop()!;
      if (
        body.destroyed ||
        body.burn ||
        body.stirring ||
        body.transient ||
        body.patient ||
        b.ice?.open(body.x, body.z, 0.68)
      )
        continue;
      const at = bodyCentre(body, 1);
      h.x = at.x;
      h.z = at.z;
      if (h.until <= now) {
        h.since = now;
        h.layers = 0;
      }
      const variation = (Math.imul(body.id, 2654435761) >>> 0) / 4294967296;
      // Exposed bodies burn through first. Each layer below them is more
      // sheltered, sustaining the pile long after the surface turns to ash.
      const mass = body.mounted ? 3 : 1;
      const depth = 1 + Math.min(2.5, 0.19 * Math.sqrt(h.layers++));
      h.load += mass;
      body.burn = { start: now, end: now + (9 + variation * 3) * depth * mass };
      // Anchor the growing scorch mark to the first layer to burn away.
      if (!h.bed || body.burn.end < h.bed.time)
        h.bed = { ...at, time: body.burn.end, angle: bodyAngle(body) };
      this.burning.push(body);
      h.until = Math.max(h.until, body.burn.end);
      // Rain wets the exposed layer even when a deep stack holds heat.
      const feed = Math.max(0.14, (0.85 + variation * 0.45) / (1 + h.fuel.length * 0.055));
      h.next = now + feed + this.rain * (.85 + feed);
      return;
    }
  }
  // An impact can remove just one pocket of a larger fire. Extinguish
  // its heat immediately so it cannot relight the far side of the gap.
  refreshHeat() {
    for (const h of this.cells.values()) h.until = h.load = 0;
    for (const body of this.burning) {
      if (body.destroyed) continue;
      const h = this.cells.get(cell(bodyCentre(body, 1)))!;
      h.load += body.mounted ? 3 : 1;
      h.until = Math.max(h.until, body.burn!.end);
    }
  }
  update(b: Battle, ash: Ash[]) {
    const now = b.time;
    if (now < this.tick) return true;
    this.rain = b.weather.rain * (this.kit?.wet ?? 1);
    this.tick = now + 0.1;
    if (now >= this.survey) this.gather(b);
    const reach = spread - 1.4 * this.rain;
    for (const [k, h] of this.cells) {
      if (!h.fuel.length || now < h.next) continue;
      if (h.until <= now) {
        let near = false;
        for (const offset of adjacent) {
          const other = this.cells.get(k + offset);
          if (
            other &&
            other.until > now &&
            now - other.since >= (.2 + .5 * this.rain) &&
            dist2(other, h) <= reach ** 2 &&
            b.roads.clear(other, h)
          ) {
            near = true;
            break;
          }
        }
        if (!near) {
          h.hot = 0;
          continue;
        }
        if (!h.hot) h.hot = now + (.9 + 1.5 * this.rain) + Math.abs(k % 7) * .04;
        if (now < h.hot) continue;
      }
      this.light(b, h);
    }
    let n = 0;
    for (const body of this.burning) {
      if (body.destroyed) continue;
      if (now < body.burn!.end) {
        this.burning[n++] = body;
        continue;
      }
      if (b.ice?.open(body.x, body.z, 0.68)) continue;
      b.surface.pending.delete(body);
      b.surface.unearth(body);
      const i = b.corpses.indexOf(body);
      if (i >= 0) b.corpses.splice(i, 1);
      const at = bodyCentre(body, 1),
        h = this.cells.get(cell(at))!;
      h.load = Math.max(0, h.load - (body.mounted ? 3 : 1));
      if (!h.ash) {
        h.ash = { ...at, time: now, angle: bodyAngle(body) };
        if (ash.length >= 768) ash.shift();
        ash.push(h.ash);
      }
    }
    this.burning.length = n;
    return n > 0 || (!this.lit && this.cells.get(cell(this.origin))!.until > now);
  }
}

// One lookup per exposed soldier, including bearers and mounted crews. Rebuild
// at the damage cadence from live hearths, preserving ignition order when a
// neutral fire overlaps a friendly one. A fire can spread far from its origin.
export function heatQuery<T extends { fire?: PyreFire }>(sites: T[], now: number) {
  if(sites.length < 4) return (p: Point) => {
    for(const site of sites)if(site.fire?.touches(p,now)) return site;
  };
  const size=4;
  const cells=new Map<number, {site:T; hearth:Point; reach:number}[]>();
  for (const site of sites) {
    const fire=site.fire;
    if(!fire)continue;
    const reach=fire.heatRadius;
    for(const h of fire.cells.values()){
      if(h.until<=now)continue;
      const touch={site,hearth:h,reach};
      for(let z=Math.floor((h.z-reach)/size);z<=Math.floor((h.z+reach)/size);z++){
        for(let x=Math.floor((h.x-reach)/size);x<=Math.floor((h.x+reach)/size);x++){
          const key=x+4096*z;
          const block=cells.get(key);
          if(block)block.push(touch);
          else cells.set(key,[touch]);
        }
      }
    }
  }
  return (p:Point)=>{
    const block=cells.get(Math.floor(p.x/size)+4096*Math.floor(p.z/size));
    if(block)for(const t of block)
      if(dist2(p,t.hearth)<=t.reach*t.reach && t.site.fire!.inRange(p,t.reach))return t.site;
  };
}
