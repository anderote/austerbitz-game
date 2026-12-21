import type { IceCut } from './ice';

type Rect = { left: number; right: number; front: number; rear: number };
const Hz = 8;
const maxActive = 24576;
const film = 0.0024;
// Keep the 8 Hz clock for smooth edges. A cell lets only a small fraction of
// its free liquid seep out each step, even on the steepest hillside.
const mobility = 0.018;
const outflowLimit = 0.094;
const release = 0.021;

// A shallow layer on the actual relief. Only wet cells and their immediate
// neighbours do work. Dry pigment lives in the texture until the battle ends.
// This is a renderer effect and never consumes battle randomness or game ticks.
export class BloodFlow {
  readonly cell: number;
  readonly width: number;
  readonly depth: number;
  readonly pixels: Uint8Array;
  readonly left: number;
  readonly front: number;
  private relief: Float32Array;
  private wet: Float32Array;
  private source: Float32Array;
  private delta: Float32Array;
  private awake: Uint8Array;
  private active: number[] = [];
  private steps: number[];
  private slopes = new Float32Array(8);
  private tick: number;
  private dirty = false;
  constructor(bounds: Rect, private height: (x: number, z: number) => number, now = 0) {
    const w = bounds.right - bounds.left, d = bounds.rear - bounds.front;
    this.cell = Math.max(0.5, Math.max(w, d) / 1280);
    this.width = Math.ceil(w / this.cell) + 3;
    this.depth = Math.ceil(d / this.cell) + 3;
    // Leave a dry texel around the edge for the linear sampler and stencil.
    this.left = bounds.left - 1.5 * this.cell;
    this.front = bounds.front - 1.5 * this.cell;
    this.tick = Math.floor(now * Hz);
    const count = this.width * this.depth;
    this.pixels = new Uint8Array(count * 4);
    this.relief = new Float32Array(count).fill(NaN);
    this.wet = new Float32Array(count);
    this.delta = new Float32Array(count);
    this.source = new Float32Array(count);
    this.awake = new Uint8Array(count);
    const n = this.width;
    this.steps = [1, n, -1, -n, n + 1, n - 1, -n - 1, 1 - n];
  }
  private index(x: number, z: number) {
    const u = Math.floor((x - this.left) / this.cell), v = Math.floor((z - this.front) / this.cell);
    return u < 1 || u >= this.width - 1 || v < 1 || v >= this.depth - 1 ? -1 : u + v * this.width;
  }
  private level(i: number) {
    if (!Number.isNaN(this.relief[i])) return this.relief[i];
    const x = i % this.width, z = Math.floor(i / this.width);
    if (x === 0 || x === this.width - 1 || z === 0 || z === this.depth - 1)
      return (this.relief[i] = Infinity);
    // Small ruts split and rejoin streams on otherwise perfectly flat ground.
    const grain = (Math.imul(i ^ (i >>> 6), 0x9e3779b1) >>> 20) / 4096;
    return (this.relief[i] = this.height(this.left + (x + 0.5) * this.cell, this.front + (z + 0.5) * this.cell) + grain * 0.003);
  }
  private wake(i: number) {
    if (this.awake[i]) return true;
    if (this.active.length >= maxActive) return false;
    this.awake[i] = 1;
    this.active.push(i);
    return true;
  }
  spill(x: number, z: number, volume: number) {
    const i = this.index(x, z);
    if (i < 0 || !Number.isFinite(this.level(i)) || volume <= 0 || !this.wake(i)) return;
    this.source[i] += volume;
  }
  // A new hole in the ice also takes previously dried stains with it.
  cut({ x, z, radius }: IceCut) {
    const r = radius + this.cell;
    for (let a = x - r; a <= x + r; a += this.cell)
      for (let b = z - r; b <= z + r; b += this.cell) {
        const i = this.index(a, b);
        if (i < 0) continue;
        const dx = this.left + (i % this.width + 0.5) * this.cell - x;
        const dz = this.front + (Math.floor(i / this.width) + 0.5) * this.cell - z;
        if (dx * dx + dz * dz > radius * radius) continue;
        this.relief[i] = Infinity;
        this.wet[i] = this.source[i] = 0;
        this.pixels.fill(0, i * 4, i * 4 + 4);
        this.dirty = true;
      }
  }
  private step() {
    const { active, wet, delta, steps, slopes, source, pixels } = this;
    const n = active.length;
    // Read all heads before committing transfers. This keeps flow symmetric
    // and limits the leading edge to one cell per step, even on a cliff.
    for (let k = 0; k < n; k++) {
      const i = active[k], depth = wet[i];
      if (depth <= film) continue;
      const head = this.relief[i] + depth;
      let sum = 0;
      for (let d = 0; d < 8; d++) {
        const j = i + steps[d];
        let drop = head - this.level(j) - wet[j] - 0.0006;
        if (d >= 4 && drop > 0) {
          // Diagonals cannot sneak across a wall or the edge of a bridge.
          drop = this.relief[i + steps[d - 4]] === Infinity || this.relief[i + steps[(d - 3) % 4]] === Infinity
            ? 0 : drop * 0.46;
        }
        slopes[d] = Math.max(0, drop);
        sum += slopes[d];
      }
      if (!sum) continue;
      const ratio = Math.min(mobility, (depth - film) * outflowLimit / sum);
      for (let d = 0; d < 8; d++) {
        if (slopes[d] === 0) continue;
        const j = i + steps[d];
        if (!this.wake(j)) continue;
        const flow = ratio * slopes[d];
        delta[i] -= flow;
        delta[j] += flow;
      }
    }
    let kept = 0;
    for (const i of active) {
      const bleed = source[i] < 0.0005 ? source[i] : source[i] * release;
      source[i] -= bleed;
      const total = wet[i] + delta[i] + bleed;
      delta[i] = 0;
      const depth = Math.max(0, total * 0.99945 - 0.000013);
      const p = i * 4;
      pixels[p] = Math.min(255, depth * 5450);
      pixels[p + 1] = Math.max(pixels[p + 1], Math.min(255, total * 8400));
      pixels[p + 2] = Math.min(255, Math.abs(depth - wet[i]) * 39000);
      wet[i] = depth;
      if (depth || source[i]) active[kept++] = i;
      else this.awake[i] = 0;
    }
    active.length = kept;
  }
  advance(now: number) {
    const to = Math.floor(now * Hz);
    // Skip long pauses in rendering without blocking the next frame.
    for (let i = Math.max(this.tick, to - 16); i < to && this.active.length; i++) {
      this.step();
      this.dirty = true;
    }
    this.tick = to;
    const changed = this.dirty;
    this.dirty = false;
    return changed;
  }
}
