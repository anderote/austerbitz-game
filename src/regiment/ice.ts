import type { Point } from './world';

// Sheets are the union of overlapping ellipses. Positive values are on
// the ice, with a narrow blending band outside the frozen shoreline.
export type Sheet = Point & { w: number; d: number };
export function lakeDepth(sheets: Sheet[], x: number, z: number) {
  let best = -1;
  for (const l of sheets) {
    const dx = x - l.x,
      dz = z - l.z;
    if (Math.abs(dx) > l.w * 1.31 || Math.abs(dz) > l.d * 1.31) continue;
    const u = dx / l.w,
      v = dz / l.d;
    best = Math.max(best, 1 - u * u - v * v);
  }
  return best;
}
export const lakeLevel = -0.23;
export const breakLimit = 144;
export type IceCut = Point & { radius: number };
export type IceHole = IceCut & { joins?: IceCut[] };
// Bucket centres on an eight-metre grid, including a margin for pathing.
// Battle state only. Two simulations can use the same lake independently.
export class Ice {
  readonly holes: IceHole[] = [];
  // Secondary breaks share the primary impact's budget and lifetime.
  readonly cuts: IceCut[] = [];
  private cells = new Map<number, IceCut[]>();
  constructor(readonly sheets: Sheet[]) {}
  open(x: number, z: number, margin = 0) {
    if (!this.holes.length) return false;
    const near = this.cells.get(Math.floor(z / 8) * 256 + Math.floor(x / 8));
    if (near)
      for (const p of near) if ((x - p.x) ** 2 + (z - p.z) ** 2 < (p.radius + margin) ** 2) return true;
    return false;
  }
  intact(x: number, z: number) {
    return lakeDepth(this.sheets, x, z) > 0 && !this.open(x, z);
  }
  fracture(x: number, z: number, force: number, protectedCut?: (cut: IceCut) => boolean) {
    if (force < 1.35 || this.holes.length >= breakLimit || this.open(x, z, 0.18)) return;
    // Clip the opening to solid ice. A glancing blow near shore chips
    // only a small hole and cannot carve into the surrounding fields.
    let r = Math.min(4.3, force * 0.88);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        dx = Math.cos(a),
        dz = Math.sin(a);
      while (r > 1 && lakeDepth(this.sheets, x + dx * r, z + dz * r) < 0.045) r -= 0.35;
    }
    if (r <= 1 || lakeDepth(this.sheets, x, z) <= 0.05) return;
    const p: IceHole = { x, z, radius: r };
    // A narrow ligament of ice cannot support itself between two craters.
    // Break it along the line between their nearest edges. Check the lake
    // boundary again so two bays cannot cut through a tongue of dry land.
    for (const other of this.holes) {
      const dx = other.x - x, dz = other.z - z;
      const distance = Math.hypot(dx, dz);
      const gap = distance - r - other.radius;
      const small = Math.min(r, other.radius);
      if (gap < -small * 0.65 || gap > Math.min(2.6, small * 0.9)) continue;
      const t = (r + gap / 2) / distance;
      const u = x + dx * t, v = z + dz * t;
      const radius = Math.max(0.78 * small, gap / 2 + 0.6);
      if (this.open(u, v) || lakeDepth(this.sheets, u, v) <= 0.05) continue;
      let safe = true;
      for (let i = 0; i < 12; i++) {
        const angle = Math.PI * i / 6;
        if (lakeDepth(this.sheets, u + radius * Math.cos(angle), v + radius * Math.sin(angle)) <= 0.045)
          safe = false;
      }
      if (safe) (p.joins ??= []).push({ x: u, z: v, radius });
    }
    // Do not commit even a secondary crack through the firing army.
    if (protectedCut && (protectedCut(p) || p.joins?.some(protectedCut))) return;
    this.holes.push(p);
    this.index(p);
    for (const link of p.joins ?? []) this.index(link);
    return p;
  }
  private index(p: IceCut) {
    this.cuts.push(p);
    const { x, z, radius } = p;
    const pad = radius + 2;
    for (let i = Math.floor((x - pad) / 8); i <= Math.floor((x + pad) / 8); i++)
      for (let j = Math.floor((z - pad) / 8); j <= Math.floor((z + pad) / 8); j++) {
        const key = j * 256 + i;
        const bucket = this.cells.get(key);
        if (bucket) bucket.push(p);
        else this.cells.set(key, [p]);
      }
  }
}
