import type { Appearance, Battle, Mob } from './battle';
import type { Sculpt } from './mesh';
import { ground } from './world';
import type { Trooper } from './columns';
import { dist2, type Point } from './world';

export type Watch = {
  berth: number;
  anchor: number;
  reach: number;
  pace: number;
  facing: number;
  rise?: number;
};
export const sight = 15;
export const hearing = 4.5;
export const halfAngle = 0.91;
const vision = Math.cos(halfAngle);

// A pair walks together. The outside man alternately watches the flanks.
// The two stationary men look down the main road from the opening.
const pickets = [
  [-21, -47, 6],
  [21, -47, 6],
  [-3, -66, 2.8],
  [8, -84, 4.3],
  [-4, -46, 0],
  [4, -46, 0],
];
export function billets(rank: Appearance[]) {
  // Keep the colours upright. Those on watch carry their muskets.
  let sentry = 0;
  let blanket = 0;
  const assigned = new Set(rank.filter((a) => a.troop!.role !== 'line').slice(0, 10));
  for (const a of rank) if (assigned.size < 10) assigned.add(a);
  for (const a of rank) {
    const t = a.troop!;
    if (assigned.has(a)) {
      const n = sentry++;
      const [x, z, reach] = pickets[n < 8 ? n >> 1 : n - 4];
      a.x = x + Math.sin((n >> 1) * 2.8) * reach;
      a.z = z - (n < 8 ? (n % 2) * 1.65 : 0);
      t.watch = { berth: -1, anchor: x, reach, pace: (n >> 1) * 2.8, facing: n % 2 };
    } else {
      // Two raised strips of ground between the Desna, the lanes and the mills.
      const n = blanket++;
      const row = Math.floor(n / 24);
      const east = n % 2;
      const place = Math.floor(n / 2) % 12;
      a.x = (east ? 6.1 + row * 0.84 : -22.3 - row * 1.64) + 1.43 * place + 0.19 * Math.sin(7 * n);
      a.z = (east ? -57.7 : -79.2) - row * 2.58 + 0.17 * Math.cos(11 * n);
      if (n >= 120) {
        a.x = 6.1 + 1.43 * ((n - 120) % 7);
        a.z = n < 127 ? -76.6 : -79.2;
      }
      t.watch = { berth: n, anchor: a.x, reach: 0, pace: 0, facing: row % 2 ? 0 : Math.PI };
    }
    a.time = 0;
    a.goal = a.x;
  }
}

export function onWatch(m: Mob, t: Trooper, time: number, dt: number) {
  const w = t.watch!;
  if (w.rise !== undefined) {
    if (time >= w.rise || m.burning || m.health < m.max) {
      t.watch = undefined;
      return false;
    }
    return true;
  }
  if (w.berth >= 0) m.face = w.facing + Math.sin(w.berth * 17) * 0.22;
  else {
    const angle = w.pace + time * 0.28;
    const x = w.anchor + Math.sin(angle) * w.reach;
    const dx = x - m.x;
    m.vx = dx / dt;
    m.step += Math.abs(dx) * 3.72;
    m.x = x;
    m.face = Math.PI + (w.reach ? -(w.facing ? 0.63 : 1.48) * Math.cos(angle) : 0.43 * Math.sin(angle));
  }
  return true;
}

export type Abandoned = { after: number; kits: (Point & { face: number })[] };
export function paintKits(s: Sculpt, kits: Abandoned, b: Battle) {
  for (const { x, z, face } of kits.kits)
    s.local(x, ground(x, z, b.map), z, -face, () => {
      s.box(0, 0.043, 0, 0.818, 0.091, 1.88, 0x644432);
      s.box(-0.012, 0.147, -0.51, 0.729, 0.169, 0.519, 0x81785f, 0, 0.04, 0.051);
      s.box(0.028, 0.185, -0.69, 0.753, 0.117, 0.083, 0x9b805c, 0, 0, 0.064);
      s.box(0, 0.144, 0.68, 0.561, 0.213, 0.48, 0x513837);
    });
}
export function relieve(b: Battle) {
  const remains: Abandoned = { after: b.time + 4.31, kits: [] };
  for (const m of b.mobs) {
    const w = m.troop?.watch;
    if (w && w.berth >= 0) remains.kits.push({ x: m.x, z: m.z, face: m.face });
    if (w) w.rise = b.time + (w.berth < 0 ? 0 : 1.29 + ((w.berth * 37) % 89) * 0.034);
  }
  return remains;
}
export function detects(b: Battle, m: Mob, p: Point) {
  const d = dist2(m, p);
  const sleeping = m.troop!.watch!.berth >= 0;
  if (sleeping ? d >= 2.85 ** 2 : d >= sight ** 2) return false;
  if (
    d > hearing ** 2 &&
    Math.sin(m.face) * (p.x - m.x) - Math.cos(m.face) * (p.z - m.z) < vision * Math.sqrt(d)
  )
    return false;
  return b.cover.clear(m, p, false);
}
export function alarmReason(b: Battle) {
  if (b.squads.some((s) => s.shots > 0)) return 'Gunfire';
  if (b.time >= 119) return 'The watch has changed';
  for (const f of b.pyres.buildings.burning.keys()) {
    if (f.z < -33 && f.z > -127 && Math.abs(f.x) < 54) return 'Fire in the village';
  }
  for (const m of b.mobs) {
    const w = m.troop?.watch;
    if (!w) continue;
    if (m.health < m.max || m.burning) return 'The camp is under attack';
    for (const p of b.friends.near(m, w.berth < 0 ? sight : 2.85)) {
      if (p.hp > 0 && !p.fled && detects(b, m, p))
        return w.berth < 0 ? 'A sentry has sounded the alarm' : 'The guard has woken';
    }
  }
}
