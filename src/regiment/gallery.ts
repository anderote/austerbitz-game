import { assigned, isPost, tier, type Post } from './defences';
import { fortSize, pointAt } from './engineering';
import { battery, mounted } from './units';
import type { Arm, Campaign, Soldier } from './regiment';
import type { Formation, Point } from './world';
import { ground } from './world';
import type { Sculpt } from './mesh';

export type Place = Point & { look?: number; deck?: number };
type Board = Place & { ring?: number; u: number; v: number; rank: number; width: number; depth: number };
const cached = new WeakMap<Post, { level: number; boards: Board[] }>();
const infantry = (post: Post) => post.kind !== 'remount' && post.kind !== 'bastion';
const forward = (n: number) => (n === 0 ? 0 : n % 2 === 0 ? n * 0.5 : -0.5 * (n + 1));
// One grid for both the timber and the men. Taking the nearest wall
// assigns each corner once, even where three ranks meet at a right angle.
const tread = .9, run = .95, rise = .71;
function redoubtGrid(w: Post, level: number) {
  const boards: Board[] = [];
  const { gap } = fortSize(w);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 22; col++) {
      const u = (col - 10.5) * tread, v = (row - 5.5) * run;
      const flank = Math.min(col, 21 - col);
      const ring = Math.min(row, 11 - row, flank);
      const front = row === ring, rear = 11 - row === ring;
      // Keep the entire mouth of the rear gate and a central aisle clear.
      if ((rear && Math.abs(u) < gap) || (row >= 5 && Math.abs(u) < 1)) continue;
      const side = !front && !rear;
      const unlock = ring * 4 + (front ? Math.abs(u) < 3.6 ? 1 : 2 : side ? 3 : 4);
      const rank = ring >= 3 ? 99 : ring < (w.steps ?? 0) ? 1 : unlock;
      const look = (w.angle ?? 0) + (front ? 0 : rear ? Math.PI : Math.sign(u) * Math.PI / 2);
      const deck = rank <= level ? 1.38 + ring * rise : 0;
      boards.push({ ...pointAt(w, u, v), u, v, rank, deck, look: deck ? look : w.angle ?? 0,
        width: tread, depth: run, ring });
    }
  }
  // Spread a partial rank over all four faces before filling the gaps.
  const order = (b: Board) => {
    const i = b.ring!;
    if (i >= 3) return b.v;
    if (Math.abs(b.v) === (5.5-i)*run)
      return b.v < 0 ? Math.abs(b.u)/((11-i)*tread) : (Math.abs(b.u)-5*tread)/((6-i)*tread);
    return Math.abs(b.v)/((5-i)*run);
  };
  return boards.sort((a,b) => a.rank-b.rank || a.ring!-b.ring! ||
    order(a)-order(b) || a.v-b.v || a.u-b.u);
}
function grid(w: Post, level: number): Board[] {
  if (w.compact || w.kind === 'remount') return [];
  if (w.kind === 'redoubt') return redoubtGrid(w, level);
  const cols = 16, rows = 9;
  const width = 1.045, depth = 1.09;
  const out: Board[] = [];
  const base =
    w.kind === 'riflePit' ? 0.82 : w.kind === 'stockade' ? 1.13 : w.kind === 'bastion' ? 0.94 : 1.38;
  for (let row = 0; row < rows; row++)
    for (let j = 0; j < cols; j++) {
      const col = forward(j) + cols / 2;
      const u = (col - (cols - 1) / 2) * width,
        v = (row - (rows - 1) / 2) * depth;
      const side = Math.min(col, cols - 1 - col);
      // Man the central firing step first, then the ends of the parapet.
      // Rank III and IV open the flanks. Additional inward steps stand above
      // the first file, leaving an unobstructed approach from the rear gate.
      const unlock =
        w.kind === 'bastion' && row === 0 && j >= 12
          ? 4
          : w.kind === 'bastion' && row === 2 && j < 8
            ? 6
            : row === 0
              ? j < 8
                ? 1
                : 2
              : side === 0
                ? row <= 3
                  ? 3
                  : 4
                : row === 1
                  ? j < 8
                    ? 5
                    : 6
                  : side === 1 && row < rows - 1
                    ? 7
                    : row === 2 && j < 10
                      ? 8
                      : row === 2
                        ? 9
                        : side === 2 && row < rows - 1
                          ? 10
                          : row === 3
                            ? 11
                            : row === 4 && side >= 3
                              ? 12
                              : 99;
      const stairs = row < (w.steps ?? 0);
      const rank = stairs ? 1 : unlock;
      const face =
        (w.angle ?? 0) + (!stairs && side < 2 && row > 0 && rank <= level ? Math.sign(u) * Math.PI * 0.5 : 0);
      const deck = rank > level ? 0 : base + (stairs ? row : Math.min(row, side, 2)) * 0.71;
      out.push({ ...pointAt(w, u, v), u, v, rank, deck, look: face, width, depth });
    }
  return out.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.v - b.v ||
      (a.rank === 99 && a.v > 3 ? Math.abs(b.u) - Math.abs(a.u) : Math.abs(a.u) - Math.abs(b.u)),
  );
}
export function boards(w: Post) {
  const old = cached.get(w);
  if (old && old.level === tier(w) * 4 + (w.steps ?? 0)) return old.boards;
  const tiles = grid(w, tier(w));
  cached.set(w, { level: tier(w) * 4 + (w.steps ?? 0), boards: tiles });
  return tiles;
}
export function platforms(w: Post, n = tier(w), arm?: Arm) {
  if (w.compact || w.kind === 'remount') return 0;
  if (arm && mounted(arm)) return 0;
  if (w.kind === 'bastion' || (arm && battery(arm))) return platformsForGuns(w, n);
  return boards(w).filter((slot) => slot.rank <= n).length;
}
export function postAt(c: Campaign, f: Formation) {
  return f.station ? c.works.find((w): w is Post => w.life > 0 && isPost(w) && assigned(f, w)) : undefined;
}
// A man's slot is a physical place, not his index in the surviving roster.
// Keep the full set available for new arrivals and individual reliefs.
export function dutyPlaces(w: Post | undefined, arm: Arm, strength = 144) {
  if (!w || w.compact || mounted(arm)) return;
  if (battery(arm)) {
    const large = w.kind === 'redoubt';
    const support: Place[] = Array.from({ length: 12 }, (_, j) => ({
      ...pointAt(w, ((j % 6) - 2.5) * 1.36, 2.15 + Math.floor(j / 6) * 1.45),
      look: w.angle,
    }));
    const line: Place[] = Array.from({ length: 8 }, (_, j) => {
      const stairs = w.steps ?? 0;
      const r = j < 6 ? 0 : large || stairs >= 3 ? 2 : 1;
      const u = (forward(j % 6) + 0.5) * (large ? 3.15 : 2.87);
      const v = large ? (r - 5.5) * run : r ? -2.18 : -4.36;
      const raised = j < platformsForGuns(w);
      return {
        ...pointAt(w, u, v),
        look: w.angle,
        deck: raised ? (large ? 1.38 + r * rise : .94 + (stairs ? Math.min(r, stairs - 1) * .71 : r * 1.42)) : 0,
      };
    });
    return { line, support };
  }
  if (!infantry(w)) return;
  // Expanded companies keep the original raised positions and form a
  // reserve behind the work. Leave the centre aisle open for reliefs.
  const line: Place[] = [...boards(w)];
  const rows = Math.ceil((strength - line.length) / 16);
  for (let row = 0; row < rows; row++) {
    for (let file = 0; file < 16; file++) {
      const side = file % 2 === 0 ? 1 : -1;
      line.push({
        ...pointAt(w, side * (1.65 + Math.floor(file / 2) * 1.05), 7.35 + row * 1.16),
        look: w.angle,
      });
    }
  }
  return { line, support: [...line].reverse() };
}
export function places(w: Post | undefined, arm: Arm, group: Soldier[]): Place[] | undefined {
  const layout = dutyPlaces(w, arm, group.length);
  if (!layout) return;
  let front = 0,
    rear = 0;
  return group.map((m) =>
    (battery(arm) ? !m.aide : m.role === 'private' || m.role === 'sergeant' || m.role === 'sapper')
      ? layout.line[front++]
      : layout.support[rear++],
  );
}
const platformsForGuns = (w: Post, n = tier(w)) =>
  (w.steps ?? 0) >= 3
    ? 8
    : w.steps
      ? 6
      : n < 2
        ? 2
        : n < 4 && w.kind !== 'redoubt'
          ? 4
          : n < (w.kind === 'redoubt' ? 8 : 6)
            ? 6
            : 8;

export function drawGalleries(a: Sculpt, w: Post, map: number, stage: number) {
  if (stage === 3 || w.compact || w.kind === 'remount') return;
  const angle = -(w.angle ?? 0);
  for (const tile of boards(w)) {
    const { x, z, width, depth, deck, u, v } = tile;
    if (!deck) continue;
    if (tile.ring !== undefined) {
      const yaw = tile.look ?? 0;
      const flank = Math.abs(Math.sin(yaw + angle)) > .5;
      const wide = flank ? depth : width, deep = flank ? width : depth;
      a.local(x, ground(x, z, map), z, -yaw, () => {
        a.box(0, deck / 2 - .16, 0, wide, deck + .14, deep, 0x63412d);
        for (const dir of [-1, 1])
          a.box(0, deck - .065, dir * deep * .25, wide, .13, deep * .485,
            dir > 0 ? 0xa07650 : 0x936641);
        a.box(0, deck - .14, -deep * .49, wide, .16, .07, 0x503320);
      });
      continue;
    }
    const edge = tile.rank <= 4,
      tint = Math.round(u * 5 + v * 3) & 1 ? 0x9b693e : 0xa87b51;
    a.local(x, ground(x, z, map), z, angle, () => {
      a.box(0, deck / 2 - 0.18, 0, width, deck + 0.13, depth, edge ? 0x67432e : 0x72513b);
      a.box(0, deck - 0.075, 0, width + 0.014, 0.15, depth + 0.022, tint);
      if (tile.rank < 3) {
        a.box(0, deck - 0.1, -depth * 0.61, width + 0.02, 0.17, depth * 0.42, 0x744529);
        a.box(0, deck * 0.5 - 0.02, depth * 0.39, 0.14, deck, 0.16, 0x4a3024);
      } else if (edge)
        a.box(Math.sign(u) * width * 0.77, deck - 0.12, 0, width * 0.68, 0.22, depth + 0.02, 0x875933);
      if (!edge) {
        a.box(0, deck * 0.57, depth * 0.48, width, 0.13, 0.11, 0x41291c);
        a.box(0, deck * 0.27, depth * 0.58, width, 0.14, 0.36, tint);
      }
    });
  }
}
// An infantryman reaches full height on the centre of the firing step.
// Looking up the assigned place keeps movement work independent of fort size.
export function stepHeight(p: Point, goal: Place) {
  if (!goal.deck) return 0;
  const d = Math.hypot(p.x - goal.x, p.z - goal.z);
  return goal.deck * Math.min(1, Math.max(0, 1.14 - d * 0.7));
}
