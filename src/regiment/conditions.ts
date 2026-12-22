import type { Battle, Man, Mob } from './battle';
import { Surface } from './district';
import { country } from './geography';
import { arena, bankWidth, brook, clamp, dist2, fork, ground, river, road, type Point } from './world';

// The sim owns one low-resolution field. Smoke is advected over the same cells
// that record foot traffic. Nothing here depends on camera position or fps.
export const cellSize = 2.25;
export const wingCode = 64;
type Figure = Man | Mob;
export class Conditions {
  readonly width: number;
  readonly depth: number;
  readonly left: number;
  readonly front: number;
  readonly wear: Uint8Array;
  smoke: Float32Array;
  private next: Float32Array;
  // Lazily filled only in cells reached by traffic or smoke.
  private soil: Uint8Array;
  private hollow: Int8Array;
  private airborne = false;
  private frontRank: Int16Array;
  private height: Float32Array;
  private mass: Uint8Array;
  private opposing: Int32Array;
  private redMass: Uint8Array;
  rain = 0;
  wet = 0;
  readonly haze: number[] = [];
  rev = 0;
  fog = 0;
  wind = 0;
  constructor(readonly b: Battle) {
    const bounds = arena(b.map);
    this.left = bounds.left - 14;
    this.front = bounds.front - 40;
    this.width = Math.ceil((bounds.right + 14 - this.left) / cellSize);
    this.depth = Math.ceil((bounds.rear + 17 - this.front) / cellSize);
    const n = this.width * this.depth;
    this.wear = new Uint8Array(n);
    this.soil = new Uint8Array(n);
    this.hollow = new Int8Array(n).fill(-1);
    this.smoke = new Float32Array(n);
    this.next = new Float32Array(n);
    this.frontRank = new Int16Array(n);
    this.height = new Float32Array(n);
    this.mass = new Uint8Array(n);
    this.opposing = new Int32Array(n);
    this.redMass = new Uint8Array(n);
    this.rain = b.weather.rain;
    this.wet = b.weather.wet;
    this.wind = (b.map % 3 === 2 ? -1 : 1) * (0.65 + (b.map % 7) * 0.19);
  }
  cell(x: number, z: number) {
    const col = Math.floor((x - this.left) / cellSize);
    return col < 0 || col >= this.width ? -1 : col + Math.floor((z - this.front) / cellSize) * this.width;
  }
  cloud(p: Point, heavy = false) {
    const i = this.cell(p.x, p.z);
    if (i >= this.width && i < this.smoke.length - this.width) {
      this.airborne = true;
      this.smoke[i] = Math.min(1.8, this.smoke[i] + (heavy ? 1.52 : 0.109));
    }
  }
  density(p: Point) {
    return Math.min(1, this.smoke[this.cell(p.x, p.z)] || 0);
  }
  mud(p: Point) {
    return ((this.wear[this.cell(p.x, p.z)] || 0) / 255) * this.wet;
  }
  stride(p: Point, horse = false) {
    return 1 - this.rain * 0.043 - this.mud(p) * (horse ? 0.41 : 0.28);
  }
  // A loaded wagon on deep ruts can lose over half its speed. The team in
  // front still governs the interval when the driver behind finds dry ground.
  haul(p: Point) {
    return 1 - this.rain * 0.05 - this.mud(p) * 0.53;
  }
  wheel(p: Point) {
    const i = this.cell(p.x, p.z);
    if (i >= 0 && i < this.wear.length) this.trample(i, 4);
  }
  private trample(i: number, weight: number) {
    if (this.wear[i] >= 255) return;
    if (!this.soil[i]) {
      const x = this.left + ((i % this.width) + 0.5) * cellSize,
        z = this.front + (Math.floor(i / this.width) + 0.5) * cellSize;
      const map = this.b.map,
        land = country(map),
        district = land?.district;
      const route = district?.surfaceAt(x, z);
      const hard =
        route === Surface.Street ||
        !!land?.paving?.(x, z) ||
        (river(map) && Math.abs(z - brook(x, map)) < bankWidth[map] + 0.6);
      const track =
        route === Surface.Lane ||
        Math.abs(x - road(z, map)) < 2.8 ||
        Math.abs(x - fork(z, map, x < 0 ? -1 : 1)) < 1.95;
      this.soil[i] = hard ? 1 : track ? 4 : 2;
    }
    const rate = this.soil[i];
    const limit = rate === 1 ? 24 : 255;
    this.wear[i] = Math.min(limit, this.wear[i] + weight * rate);
  }
  // Wind is broken up along banks and in hollows. Use relief on both
  // sides, so a steep but exposed hillside does not trap the whole cloud.
  shelter(k: number) {
    if (this.hollow[k] < 0) {
      const x = this.left + ((k % this.width) + 0.5) * cellSize,
        z = this.front + (Math.floor(k / this.width) + 0.5) * cellSize;
      const y = (dx: number, dz: number) => ground(x + dx, z + dz, this.b.map);
      const rise = Math.max(Math.min(y(-14, 0), y(14, 0)), Math.min(y(0, -14), y(0, 14))) - y(0, 0);
      this.hollow[k] = Math.round(100 * clamp(rise / 1.55, 0, 1));
    }
    return this.hollow[k] * 0.01;
  }
  private rank(p: Figure, side: number, moving: boolean) {
    const i = this.cell(p.x, p.z);
    if (i < 0 || i >= this.wear.length) return;
    if (moving) this.trample(i, 1);
    if (!side) return;
    const code = side < 0 ? this.opposing : this.frontRank;
    const count = side < 0 ? this.redMass : this.mass;
    if (!count[i]) code[i] = side;
    else if (code[i] !== side) code[i] = 0;
    if (count[i] < 255) count[i]++;
    if (side > 0) this.height[i] = Math.max(this.height[i], (p.lift ?? 0) + 1.62);
  }
  pulse(dt: number) {
    const { b, width: w, smoke: a, next: d } = this;
    this.rev++;
    this.haze.length = 0;
    this.rain = b.weather.rain;
    this.wet = b.weather.wet;
    this.fog = Math.max(
      b.weather.visibilityLoss,
      b.orders?.step?.special === 'fog' && !b.orders.waiting ? 1 - b.orders.ratio ** 4 : 0,
    );
    this.frontRank.fill(0);
    this.opposing.fill(0);
    this.height.fill(0);
    this.mass.fill(0);
    this.redMass.fill(0);
    for (const s of b.squads) for (const p of s.men) if (p.hp > 0) this.rank(p, s.id + 1, p.moving);
    for (const w of b.wings) for (const p of w.men) if (p.hp > 0) this.rank(p, wingCode + w.id, p.moving);
    for (const m of b.mobs)
      if (m.health > 0) this.rank(m, m.troop ? -1 - Math.abs(m.troop.unit.number) : 0, !m.troop?.stood);
    for (const p of b.orders?.fires ?? []) this.cloud(p, true);
    if (!this.airborne) return;
    this.airborne = false;
    const u = Math.min(0.55, (dt * Math.abs(this.wind)) / cellSize);
    const f = this.wind > 0 ? -1 : 1;
    const decay = Math.exp(-dt * (0.48 + 0.34 * this.rain));
    const trapped = Math.exp(-dt * (0.16 + 0.34 * this.rain));
    for (let k = w, end = a.length - w; k < end; k++) {
      if (k % w === 0 || k % w === w - 1) {
        d[k] = 0;
        continue;
      }
      const diffusion = (a[k - w] + a[k + w] + a[k - 1] + a[k + 1]) * 0.05;
      if (!a[k] && !diffusion) {
        d[k] = 0;
        continue;
      }
      const hollow = a[k] ? this.shelter(k) : 0,
        upwind = a[k + f] ? this.shelter(k + f) : 0;
      const v =
        (a[k] * (0.8 - u * (1 - 0.62 * hollow)) + a[k + f] * u * (1 - 0.62 * upwind) + diffusion) *
        (decay + (trapped - decay) * hollow);
      d[k] = v < 0.001 ? 0 : v;
      if (d[k]) this.airborne = true;
      if (v > 0.132) this.haze.push(k);
    }
    this.next = a;
    this.smoke = d;
  }

  // Evaluate at the moment a shot is ready, never for every candidate pair.
  // A negative value means the lane is screened by another friendly formation.
  // The height check gives both the high ground and parapets real clearance.
  lane(from: Figure, to: Point & { lift?: number }, side: number, high = false) {
    const d = Math.sqrt(dist2(from, to));
    if (d < 3.6) return 0;
    const steps = Math.ceil(d / (cellSize * 0.8)),
      dx = (to.x - from.x) / steps,
      dz = (to.z - from.z) / steps;
    const code = side < 0 ? this.opposing : this.frontRank;
    const count = side < 0 ? this.redMass : this.mass;
    const level = this.b.surface;
    let opacity = this.density(from) * 0.48,
      last = -1,
      screens = 0;
    let y = 0,
      dy = 0,
      calc = false;
    for (let j = 1; j < steps; j++) {
      const x = from.x + j * dx,
        z = from.z + j * dz;
      const k = this.cell(x, z);
      if (k === last) continue;
      last = k;
      opacity += this.smoke[k] || 0;
      if (count[k] < 2 || code[k] === side || j < 2 || steps - j < 2 || !count[k]) continue;
      if (!calc) {
        y = level.level(from.x, from.z) + 1.43 + (from.lift ?? 0);
        dy = (level.level(to.x, to.z) + 1.01 + (to.lift ?? 0) - y) / steps;
        calc = true;
      }
      const arch = high ? Math.min(6, d * 0.14) * 4 * (j / steps) * (1 - j / steps) : 0;
      if (y + dy * j + arch > level.level(x, z) + (side < 0 ? 1.63 : this.height[k])) continue;
      // Open order has gaps. A solid double file stops the shot.
      screens += count[k] >= 4 ? 1.3 : 0.56;
      if (screens >= 1.6) return -1;
    }
    return clamp(0.135 * opacity + screens * 0.16 + this.fog * 0.3 + this.rain * 0.055, 0, 0.8);
  }
}
