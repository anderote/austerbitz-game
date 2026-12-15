import type { Squad, Man } from './battle';
import { formationPitch, LINE_GAP } from './world';

// Rank is a position in the current order, not a soldier's roster index.
// Cache the layout through marching and wheeling. Rebuild on new destinations,
// casualties and returns, never on every animation or targeting tick.
const layouts = new WeakMap<
  Squad,
  {
    angle: number;
    gap: number;
    rows: Man[][];
    count: number;
    percent?: number;
    cycle?: number;
    eligible?: number;
  }
>();

export function firingRanks(s: Squad, percent: number, cycle: number) {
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
    layout = { angle, gap, rows, count };
    layouts.set(s, layout);
  }
  if (layout.percent === percent && layout.cycle === cycle) return layout.eligible!;
  layout.percent = percent;
  layout.cycle = cycle;
  let eligible = 0;
  for (const row of layout.rows) {
    const share = Math.max(0, Math.min(100, percent)) * row.length;
    // Carry fractional soldiers across cycles, even in a five-file column.
    const n = Math.floor(((cycle + 1) * share + 50) / 100) - Math.floor((cycle * share + 50) / 100);
    eligible += n;
    for (let i = 0; i < row.length; i++) {
      row[i].rearRank = Math.floor(((i + 1) * n) / row.length) === Math.floor((i * n) / row.length);
    }
    percent -= 100;
  }
  layout.eligible = eligible;
  return eligible;
}
