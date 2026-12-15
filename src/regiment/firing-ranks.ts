import type { Squad, Man } from './battle';
import { formationPitch, LINE_GAP, SPACING, type Point } from './world';

// Rank is a position in the current order, not a soldier's roster index.
// Cache the layout through marching and wheeling. Rebuild on new destinations,
// casualties and returns, never on every animation or targeting tick.
const layouts = new WeakMap<
  Squad,
  {
    angle: number;
    gap: number;
    rows: Man[][];
    sides: Man[][];
    mask?: number;
    count: number;
    percent?: number;
    cycle?: number;
    eligible?: number;
  }
>();

// Local face bits: front, rear, left, right. Choose the edge the target
// lies beyond, accounting for a broad line versus a deep column.
export function edgeOf(s: Squad, m: Point) {
  const dx = m.x - s.at.x,
    dz = m.z - s.at.z;
  const x = dx * s.edgeCos! + dz * s.edgeSin!;
  const z = dz * s.edgeCos! - dx * s.edgeSin!;
  return Math.abs(x) - Math.abs(z) > s.edgeBias! ? (x < 0 ? 4 : 8) : z > 0 ? 2 : 1;
}
export function threatenedEdges(s: Squad, enemies: Iterable<Point & { health: number }>) {
  const angle = s.wheel?.angle ?? s.order.angle;
  s.edgeCos = Math.cos(angle);
  s.edgeSin = Math.sin(angle);
  const pitch = formationPitch(s.order);
  const width = ((Math.min(s.men.length, s.order.files) - 1) * SPACING * pitch) / 2;
  const depth = ((Math.ceil(s.men.length / s.order.files) - 1) * LINE_GAP * pitch) / 2;
  s.edgeBias = width - depth;
  let mask = 0;
  const reach = (s.reach + Math.hypot(width, depth) + 3) ** 2;
  for (const m of enemies) {
    if (m.health <= 0 || (m.x - s.at.x) ** 2 + (m.z - s.at.z) ** 2 > reach) continue;
    mask |= edgeOf(s, m);
    if (mask === 15) break;
  }
  return mask || 1;
}

export function firingRanks(s: Squad, percent: number, cycle: number, mask = 1) {
  const angle = s.order.angle;
  const gap = LINE_GAP * formationPitch(s.order);
  let layout = layouts.get(s);
  let count = 0;
  for (const p of s.men) {
    if (!p.ranged) continue;
    count++;
    if (p.rankGoal !== p.goal) layout = undefined;
  }
  if (!layout || layout.angle !== angle || layout.gap !== gap || layout.count !== count) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    const depth = (p: Man) => p.goal.z * cos - p.goal.x * sin;
    const file = (p: Man) => p.goal.x * cos + p.goal.z * sin;
    const rows: Man[][] = [];
    let front = -Infinity;
    for (const p of s.men.filter((p) => p.ranged).sort((a, b) => depth(a) - depth(b))) {
      p.rankGoal = p.goal;
      if (depth(p) - front > gap * 0.55) {
        rows.push([]);
        front = depth(p);
      }
      rows[rows.length - 1].push(p);
    }
    for (const row of rows) row.sort((a, b) => file(a) - file(b));
    const sides: Man[][] = [];
    for (const row of rows) row.forEach((p, i) => (sides[i] ??= []).push(p));
    layout = { angle, gap, rows, sides, count };
    layouts.set(s, layout);
  }
  if (layout.percent === percent && layout.cycle === cycle && layout.mask === mask) return layout.eligible!;
  layout.percent = percent;
  layout.cycle = cycle;
  layout.mask = mask;
  for (const row of layout.rows) for (const p of row) p.fireEdges = 0;
  let eligible = 0;
  function open(row: Man[], face: number, level: number) {
    const share = Math.min(100, level) * row.length;
    const n = Math.floor(((cycle + 1) * share + 50) / 100) - Math.floor((cycle * share + 50) / 100);
    for (let i = 0; i < row.length; i++) {
      if (Math.floor(((i + 1) * n) / row.length) === Math.floor((i * n) / row.length)) continue;
      const p = row[i];
      if (!p.fireEdges) eligible++;
      p.fireEdges = (p.fireEdges ?? 0) | face;
    }
  }
  for (let i = 0; percent > 0; i++, percent -= 100) {
    const { rows, sides } = layout;
    if (mask & 1 && rows[i]) open(rows[i], 1, percent);
    if (mask & 2 && rows[i]) open(rows[rows.length - 1 - i], 2, percent);
    if (mask & 4 && sides[i]) open(sides[i], 4, percent);
    if (mask & 8 && sides[i])
      open(
        rows.flatMap((row) => (row.length > i ? [row[row.length - 1 - i]] : [])),
        8,
        percent,
      );
  }
  for (const row of layout.rows) for (const p of row) p.rearRank = !p.fireEdges;
  layout.eligible = eligible;
  return eligible;
}
