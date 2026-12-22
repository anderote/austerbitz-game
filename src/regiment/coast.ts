import type { Trace } from './battlefields';

// Shore stations use positive distance from the centre line, then z,
// ordered rear to front. At either end the coast bends clear of entry
// lanes. Guns, troops, pathfinding and paper plans share one waterline.
export type Bay = {
  name: string;
  side: -1 | 1;
  shore: Trace;
  ships?: [
    z: number,
    off: number,
    size: number,
    yaw: number,
    colours?: 'navy' | 'ottoman' | 'spanish' | 'russian',
  ][];
  boats?: [z: number, off: number, yaw: number][];
  quay?: boolean;
  jetties?: number[]; // z along a quay, for transports moored bow out
  silt?: boolean;
  beaches?: [number, number]; // centres of the two beaches used by the boats
};

export const seaLevel = -0.55;
export class Shore {
  private line: Float32Array;
  readonly nearest: number;
  readonly from: number;
  readonly to: number;
  readonly side: -1 | 1;
  constructor(
    readonly bay: Bay,
    readonly edge: number,
  ) {
    this.side = bay.side;
    const trace = bay.shore;
    this.from = Math.floor(trace[trace.length - 1][1]);
    this.to = Math.ceil(trace[0][1]);
    const line = (this.line = new Float32Array((this.to - this.from) * 2 + 1));
    let near = edge + 8;
    let i = 1;
    for (let j = line.length - 1; j >= 0; j--) {
      const z = this.from + j * 0.5;
      while (i < trace.length - 1 && z < trace[i][1]) i++;
      const [x0, z0] = trace[i - 1],
        [x1, z1] = trace[i];
      // Leave a dressed stone wharf straight enough to moor against.
      const wash = bay.quay
        ? 0
        : Math.sin(z * 0.52) * 0.47 + Math.sin(z * 0.18) * 0.76 + Math.sin(z * 1.73) * 0.18;
      line[j] = x0 + (x1 - x0) * Math.min(1, Math.max(0, (z - z0) / (z1 - z0))) + wash;
      near = Math.min(near, line[j]);
    }
    this.nearest = near;
  }
  width(z: number) {
    const v = (z - this.from) * 2;
    if (v <= 0) return this.line[0];
    if (v >= this.line.length - 1) return this.line[this.line.length - 1];
    const i = v | 0;
    return this.line[i] + (this.line[i + 1] - this.line[i]) * (v - i);
  }
  at(z: number, offset = 0) {
    return this.side * (this.width(z) + offset);
  }
  // Do not leave a corner of a house overhanging a cove.
  touches(x: number, z: number, w: number, d: number) {
    const landing = this.bay.beaches?.some((at) => Math.abs(at - z) <= 21 + d);
    const edge = this.side * x + w + (landing ? 6 : 1);
    if (this.nearest > edge) return false;
    for (let v = z - d - 1; v <= z + d + 1; v += 0.5) if (edge >= this.width(v)) return true;
    return false;
  }
}
export class Coast {
  readonly shores: Shore[];
  private left?: Shore;
  private right?: Shore;
  readonly nearest: number;
  constructor(bays: Bay[], edge: number) {
    this.shores = bays.map((b) => new Shore(b, edge));
    this.left = this.shores.find((s) => s.side === -1);
    this.right = this.shores.find((s) => s.side === 1);
    this.nearest = Math.min(...this.shores.map((s) => s.nearest));
  }
  side(x: number) {
    return x < 0 ? this.left : this.right;
  }
  // Positive inland, zero at the waterline, negative offshore.
  distance(x: number, z: number) {
    const a = Math.abs(x);
    if (a < this.nearest - 24) return Infinity;
    const s = this.side(x);
    return s ? s.width(z) - a : Infinity;
  }
  height(x: number, z: number, y: number) {
    const d = this.distance(x, z);
    if (d >= 19) return y;
    if (d <= 0) return seaLevel;
    const quay = this.side(x)?.bay.quay;
    const t = Math.min(1, d / 19);
    const beach = seaLevel + Math.min(quay ? 1.04 : 0.94, d * (quay ? 0.95 : 0.117));
    return beach + (y - beach) * t * t * (3 - 2 * t);
  }
}
