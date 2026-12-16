import type { Cover } from './cover';
import { type Station, activeRank, stations, rebuildPercent } from './baggage';
import { medicalTent } from './camp';
import type { Campaign } from './regiment';
import { arena, dist2, type Point } from './world';
import { countershot } from './flight';
import type { Battle, Mob } from './battle';

export type CampSite = Point & {
  id: Station;
  rank: number;
  max: number;
  life: number;
  w: number;
  depth: number;
  fire: number;
  shot: number;
  last: number;
};
export function pitch(c: Campaign, map: number) {
  const t = c.baggage;
  const sites: CampSite[] = [];
  if (!t) return sites;
  const rear = arena(map).rear,
    side = Math.sign(medicalTent(map).x);
  const add = (id: Station, x: number, z: number, w: number, depth: number, rank: number, max: number) => {
    const life = Math.ceil((max * t.condition[id]) / 100);
    sites.push({ id, x, z: rear + z, w, depth, max, life, rank, fire: 0, shot: 0, last: -10 });
  };
  const r = t.rank;
  const timber = 90 * (r.palisade ?? 0),
    shelter = 60 * (r.shelter ?? 0);
  // The player may build right up to the rear line. The permanent works
  // stand beyond it, with a clear central road and access to the hospital.
  if (r.walls)
    for (const flank of [-1, 1])
      add(flank < 0 ? 'west' : 'east', flank * 15, 0.64, 12, 0.39, r.walls, 200 + r.walls * 130);
  if (r.guard) add('guard', 0, 1.92, 2.3, 1.54, r.guard, timber + 220 + r.guard * 70);
  add('ward', 8 * side, 3.75, 2.48, 2.13, c.hospital, shelter + 195 + c.hospital * 65 + r.beds * 12);
  add('wagons', -8 * side, 3.83, 3.2, 1.73, r.wagons, shelter + 220 + 65 * r.wagons);
  add('billets', -16.5 * side, 3.83, 3.4, 2.13, r.billets, timber + 215 + 35 * r.billets + 18 * r.reserve);
  if (r.forge) add('forge', -24 * side, 3.78, 2.71, 1.85, r.forge, 195 + r.forge * 70);
  return sites;
}
export const siteAt = (sites: CampSite[], p: Point, margin = 0.35) =>
  sites.find(
    (s) => s.life > 0 && Math.abs(s.x - p.x) <= s.w + margin && Math.abs(s.z - p.z) <= s.depth + margin,
  );
export function raid(sites: CampSite[], p: Point) {
  let best: CampSite | undefined,
    d2 = 13 * 13;
  for (const s of sites) {
    if (s.life <= 0 || s.z < p.z - 0.5) continue;
    const d = dist2(s, p);
    if (d < d2) {
      d2 = d;
      best = s;
    }
  }
  return best;
}
export function strike(b: Battle, z: Mob, damage: number) {
  const site = siteAt(b.base, z, 0.62);
  if (!site) return false;
  z.face = Math.atan2(Math.max(-1, Math.min(1, site.x - z.x)), z.z - site.z);
  z.contact = true;
  const danger = site.last < 0 || b.time - site.last > 6;
  site.last = b.time;
  if (site.id === 'west' || site.id === 'east') damage *= 1 - 0.08 * activeRank(b.c, 'gabions');
  site.life = Math.max(0, site.life - damage);
  const t = b.c.baggage!;
  t.condition[site.id] = Math.ceil((site.life * 100) / site.max);
  if (site.life === 0) {
    if (site.id === 'billets') b.reserves = 0;
    b.effects.push({ kind: 'break', x: site.x, z: site.z });
    b.message(stations[site.id] + ' destroyed!', true);
  } else if (danger) b.message(stations[site.id] + ' under attack!', true);
  return true;
}
export function repairCamp(b: Battle, dt: number) {
  const rate = rebuildPercent(activeRank(b.c, 'wrights')) / 100;
  if (!rate) return;
  for (const site of b.base) {
    if (site.life <= 0 || site.life >= site.max || b.time - site.last < 10) continue;
    site.life = Math.min(site.max, site.life + site.max * rate * dt);
    b.c.baggage!.condition[site.id] = Math.ceil((100 * site.life) / site.max);
  }
}
export function defend(b: Battle, site: CampSite, near: Mob[], cover: Cover) {
  if (!site.life || b.time < site.fire) return;
  const level = activeRank(b.c, 'guard');
  const muzzle = {
    x: site.x + ((site.shot % level) - (level - 1) / 2) * 0.78,
    z: site.z - 0.92,
    lift: 2.85,
    face: 0,
  };
  let best: Mob | undefined,
    d2 = (24 + 3 * level) ** 2;
  for (const m of near) {
    if (m.health <= 0 || m.troop?.unit.retreat) continue;
    const d = dist2(muzzle, m);
    if (d < d2 && cover.clear(muzzle, m)) {
      d2 = d;
      best = m;
    }
  }
  if (!best) {
    site.fire = b.time + 0.35;
    return;
  }
  muzzle.face = Math.atan2(best.x - muzzle.x, muzzle.z - best.z);
  const round = countershot(b.map, muzzle, best, 3.4, 0.83, b.rng);
  round.picket = true;
  b.incoming.push(round);
  b.effects.push({ kind: 'shot', ...muzzle, angle: muzzle.face, to: { x: best.x, z: best.z } });
  site.fire = b.time + 2.1 / level;
  site.shot++;
}
