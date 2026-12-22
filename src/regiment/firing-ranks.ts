import type { Spatial } from './spatial';
import type { Squad, Man, Mob } from './battle';
import { formationPitch, LINE_GAP, SPACING, type Point } from './world';

// Cache each face's layers until soldiers move or the formation turns.
const layouts = new WeakMap<
  Squad,
  {
    angle: number;
    gap: number;
    positions: { p: Man; x: number; z: number }[];
    faces: Man[][][];
    mask?: number;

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
export function threatenedEdges(s: Squad, enemies: Iterable<Point & { health: number }>, nearby?: Spatial<Mob>) {
  const angle = s.wheel?.angle ?? s.order.angle;
  s.edgeCos = Math.cos(angle);
  s.edgeSin = Math.sin(angle);
  const pitch = formationPitch(s.order);
  const width = ((Math.min(s.men.length, s.order.files) - 1) * SPACING * pitch) / 2;
  const depth = ((Math.ceil(s.men.length / s.order.files) - 1) * LINE_GAP * pitch) / 2;
  s.edgeBias = width - depth;
  let mask = 0;
  const radius = s.reach + Math.hypot(width, depth) + 3;
  const reach = radius ** 2;
  for (const m of nearby ? nearby.near(s.at,radius) : enemies) {
    if (m.health <= 0 || (m.x - s.at.x) ** 2 + (m.z - s.at.z) ** 2 > reach) continue;
    mask |= edgeOf(s, m);
    if (mask === 15) break;
  }
  return mask || 1;
}

export function firingRanks(s: Squad, percent: number, cycle: number, mask = 1) {
  const angle = s.wheel?.angle ?? s.order.angle;
  const pitch = formationPitch(s.order);
  const gap = LINE_GAP * pitch;
  let layout = layouts.get(s);
  let count = 0;
  for (const p of s.men) {
    if (!p.ranged || p.hp <= 0) continue;
    const prior = layout?.positions[count++];
    if (!prior || prior.p !== p || Math.abs(p.x - prior.x) > 0.1 || Math.abs(p.z - prior.z) > 0.1)
      layout = undefined;
  }
  if (!layout || layout.angle !== angle || layout.gap !== gap || layout.positions.length !== count) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    const positions = s.men
      .filter((p) => p.ranged && p.hp > 0)
      .map((p) => ({
        p,
        x: p.x,
        z: p.z,
        file: p.x * cos + p.z * sin,
        depth: p.z * cos - p.x * sin,
      }));
    const faces: Man[][][] = [[], [], [], []];
    // Walk each occupied lane from both ends. A gap only exposes the next
    // soldier in that lane. Pool equal depths for fractional rank training.
    function layers(across: 'file' | 'depth', along: 'file' | 'depth', spacing: number, face: number) {
      const sorted = [...positions].sort((a, b) => a[across] - b[across]);
      for (let i = 0; i < sorted.length; ) {
        let end = i + 1;
        while (end < sorted.length && sorted[end][across] - sorted[i][across] <= spacing * 0.55) end++;
        const lane = sorted.slice(i, end).sort((a, b) => a[along] - b[along]);
        lane.forEach(({ p }, k) => {
          (faces[face][k] ??= []).push(p);
          (faces[face + 1][lane.length - 1 - k] ??= []).push(p);
        });
        i = end;
      }
    }
    layers('file', 'depth', SPACING * pitch, 0);
    layers('depth', 'file', gap, 2);
    layout = { angle, gap, positions, faces };
    layouts.set(s, layout);
  }
  if (layout.percent === percent && layout.cycle === cycle && layout.mask === mask) return layout.eligible!;
  layout.percent = percent;
  layout.cycle = cycle;
  layout.mask = mask;
  for (const { p } of layout.positions) p.fireEdges = 0;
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
    for (let face = 0; face < 4; face++) {
      const layer = layout.faces[face][i];
      if (layer && mask & (1 << face)) open(layer, 1 << face, percent);
    }
  }
  for (const { p } of layout.positions) p.rearRank = !p.fireEdges;
  layout.eligible = eligible;
  return eligible;
}
