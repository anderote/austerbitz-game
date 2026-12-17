import type { Man, Mob } from './battle';
import type { Cover } from './cover';
import { dist2 } from './world';

export const piecePower = 0.38;
export const ammunition = {
  round: { name: 'Round shot', reach: 1, hint: 'Full range · can skip twice' },
  explosive: { name: 'Explosive', reach: 0.78, hint: '78% range · bursts on first impact' },
  canister: { name: 'Canister', reach: 0.56, hint: '56% range · wide spread' },
  incendiary: {
    name: 'Incendiary', reach: 0.78,
    hint: '78% range · smaller burst · right-click bodies or buildings to ignite them',
  },
};
export type Shell = keyof typeof ammunition;
export const isShell = (v: unknown): v is Shell => typeof v === 'string' && Object.hasOwn(ammunition, v);
export const bursts = (shell?: Shell) => shell === 'explosive' || shell === 'incendiary';
export const burstScale = (shell?: Shell) => shell === 'incendiary' ? 1.24 * 0.6 : 1.24;
export const shells = Object.keys(ammunition) as Shell[];

// Keep formed companies together. The dead have no shared company, so
// score local clusters instead. Never commit to an empty point between groups.
export function formationTarget(p: Man, crowd: Mob[], cover: Cover) {
  const groups = new Map<object | number, { x: number; z: number; members: Mob[] }>();
  const limit = p.reach ** 2;
  for (const m of crowd) {
    if (m.health <= 0 || m.troop?.unit.retreat || dist2(p, m) > limit) continue;
    const key = m.troop?.unit ?? Math.round(m.x / 12) + 256 * Math.round(m.z / 12);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { x: 0, z: 0, members: [] }));
    g.x += m.x;
    g.z += m.z;
    g.members.push(m);
  }
  let best: Mob | undefined;
  let score = -Infinity;
  for (const g of groups.values()) {
    const n = g.members.length;
    if (n < 2) continue;
    g.x /= n;
    g.z /= n;
    const weight = Math.log2(n) - dist2(p, g) / limit;
    if (weight <= score) continue;
    for (const m of g.members) {
      const value = weight - 0.035 * dist2(g, m) - Math.min(0.24, m.claims * 0.06);
      if (value > score && cover.clear(p, m, true)) {
        score = value;
        best = m;
      }
    }
  }
  return best;
}
