import { arena, ground, water, signalHills, type Point } from './world';
import { country } from './geography';
import { lakeDepth } from './ice';

// Levels are vertical distances. Aim for ~24 pixels between contours on
// a typical open slope. The view angle foreshortens the ground plane.
export function heightInterval(width: number, pixels: number, pitch: number) {
  const scale = width / Math.max(1, pixels) / Math.max(0.46, Math.sin(pitch));
  return scale < 0.057 ? 0.125 : scale < 0.14 ? 0.25 : scale < 0.31 ? 0.5 : scale < 0.62 ? 1 : 2;
}
export type Curve = { level: number; major: boolean; line: Point[] };
type Survey = { x: number; z: number; step: number; cols: number; rows: number; grid: Float32Array };
type Vertex = Point & { next?: Vertex; prev?: Vertex; seen?: boolean };

// Each edge has one key shared by its two cells. Connect the crossings in
// world space once so panning and rotating never move a contour on the land.
export function contours({ x, z, step, cols, rows, grid }: Survey, interval: number) {
  const levels = new Map<number, Map<number, Vertex>>();
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const k = j * cols + i;
      const a = grid[k],
        b = grid[k + 1],
        c = grid[k + cols + 1],
        d = grid[k + cols];
      const low = Math.min(a, b, c, d),
        high = Math.max(a, b, c, d);
      // Water samples are NaN. The adjacent bank is the end of the stroke.
      const first = Math.floor(low / interval) + 1;
      if (!(first * interval <= high)) continue;
      const xx = x + i * step,
        zz = z + j * step;
      for (let n = first; n * interval <= high; n++) {
        const h = n * interval;
        let nodes = levels.get(n);
        if (!nodes) levels.set(n, (nodes = new Map()));
        const edge = (id: number, u: number, v: number) => {
          let point = nodes.get(id);
          if (!point) nodes.set(id, (point = { x: u, z: v }));
          return point;
        };
        const cuts: Vertex[] = [];
        if (a < h !== b < h) cuts.push(edge(2 * k, xx + (step * (h - a)) / (b - a), zz));
        if (b < h !== c < h) cuts.push(edge(2 * k + 3, xx + step, zz + (step * (h - b)) / (c - b)));
        if (c < h !== d < h) cuts.push(edge(2 * (k + cols), xx + (step * (h - d)) / (c - d), zz + step));
        if (d < h !== a < h) cuts.push(edge(2 * k + 1, xx, zz + (step * (h - a)) / (d - a)));
        // Resolve a saddle from the bilinear interpolant.
        if (cuts.length === 4 && (a - h) * (c - h) < (b - h) * (d - h)) cuts.unshift(cuts.pop()!);
        for (let t = 0; t < cuts.length; t += 2) {
          const m = cuts[t],
            p = cuts[t + 1];
          if (m.next) m.prev = p;
          else m.next = p;
          if (p.next) p.prev = m;
          else p.next = m;
        }
      }
    }
  }
  const curves: Curve[] = [];
  for (const [n, nodes] of levels) {
    // Open lines first, then closed rings, including a loop's seam.
    for (const pass of [false, true])
      for (const first of nodes.values()) {
        if (first.seen || (!pass && first.prev)) continue;
        const line: Point[] = [];
        let cur: Vertex | undefined = first,
          prior: Vertex | undefined;
        while (cur && !cur.seen) {
          cur.seen = true;
          line.push({ x: cur.x, z: cur.z });
          const next: Vertex | undefined = cur.next === prior ? cur.prev : cur.next;
          prior = cur;
          cur = next;
        }
        if (cur === first) line.push(line[0]);
        if (line.length >= 2) curves.push({ level: n * interval, major: n % 4 === 0, line });
      }
  }
  return curves;
}
export class SurveyLines {
  private sampled?: Survey;
  private anchor?: (typeof signalHills)[number];
  private curves = new Map<number, Curve[]>();
  get(map: number, interval: number) {
    if (!this.sampled || this.anchor !== signalHills[map]) {
      this.curves.clear();
      this.anchor = signalHills[map];
      const edges = arena(map),
        sheets = country(map)?.lakes;
      const step = Math.max(
        1,
        Math.ceil(Math.sqrt(((edges.right - edges.left) * (edges.rear - edges.front)) / 72000) * 4) / 4,
      );
      const cols = Math.ceil((edges.right - edges.left) / step) + 1,
        rows = Math.ceil((edges.rear - edges.front) / step) + 1;
      const grid = new Float32Array(cols * rows);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = edges.left + i * step,
            z = edges.front + j * step;
          grid[i + j * cols] =
            water(x, z, map) || (sheets && lakeDepth(sheets, x, z) >= 0) ? NaN : ground(x, z, map);
        }
      this.sampled = { x: edges.left, z: edges.front, step, cols, rows, grid };
    }
    let result = this.curves.get(interval);
    if (!result) {
      result = contours(this.sampled, interval);
      this.curves.set(interval, result);
    }
    return result;
  }
}
