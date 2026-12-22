import { campRanks, guardFiles, guardFloors, towerCount, towerRange } from './baggage';
import type { Cover } from './cover';
import { type Station, activeRank, stations, rebuildPercent } from './baggage';
import { campDepth, medicalTent } from './camp';
import type { Campaign } from './regiment';
import { arena, dist2, type Point } from './world';
import { countershot } from './flight';
import type { Battle, Mob } from './battle';

export type CampSite = Point & {
  id: Station;
  temporary?: boolean;
  // Sections on a flank share its condition, repairs and breach state.
  walls?: (Point & { w: number; depth: number })[];
  floors?: number;
  sentries?: number;
  lastShot?: number;
  facing?: number;
  rank: number;
  max: number;
  life: number;
  w: number;
  depth: number;
  fire: number;
  shot: number;
  last: number;
};
export function pitch(c: Campaign, map: number, defence = false) {
  const t = c.baggage;
  const sites: CampSite[] = [];
  if (!t) return sites;
  const rear = arena(map).rear,
    side = Math.sign(medicalTent(map).x);
  const add = (id: Station, x: number, z: number, w: number, depth: number, rank: number, max: number) => {
    max = Math.round(max);
    const life = Math.ceil((max * t.condition[id]) / 100);
    sites.push({ id, x, z: rear + z, w, depth, max, life, rank, fire: 0, shot: 0, last: -10 });
  };
  const r = campRanks(c);
  const timber = 90 * (r.palisade ?? 0),
    shelter = 60 * (r.shelter ?? 0);
  // The player may build right up to the rear line. The permanent works
  // stand beyond it, with a clear central road and access to the hospital.
  if (defence || r.walls)
    for (const flank of [-1, 1]) {
      add(flank < 0 ? 'west' : 'east', flank * 15, 0.64, 12, 0.39, r.walls || 1, 200 + r.walls * 130);
      const end = t.rank.walls >= 7 ? 50 : 27;
      const wing = sites.at(-1)!;
      if (!r.walls) {
        wing.temporary = true;
        wing.life = wing.max;
      }
      // Open the same doors for traffic in the model and the hit test.
      wing.walls = [
        { x: flank * 4.75, z: wing.z, w: 1.75, depth: 0.39 },
        { x: (flank * (end + 9.5)) / 2, z: wing.z, w: (end - 9.5) / 2, depth: 0.39 },
      ];
      if (t.rank.walls >= 7) {
        const length = (t.rank.walls >= 15 ? campDepth : 14) - 0.64;
        wing.walls.push({ x: flank * end, z: wing.z + length / 2, w: 0.39, depth: length / 2 });
      }
      if (t.rank.walls >= 15) wing.walls.push({ x: flank * 26.5, z: rear + campDepth, w: 23.5, depth: 0.39 });
    }
  const guard = t.rank.guard || (defence ? 1 : 0);
  const n = towerCount(guard);
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? -1 : 1;
    const x = i === 0 ? 0 : side * (i < 3 ? 46 : Math.min(75, arena(map).right - 5));
    add('guard', x, 1.92, 2.3, 1.54, r.guard || 1, timber + 220 + r.guard * 70);
    const post = sites.at(-1)!;
    post.floors = guardFloors(guard);
    post.sentries = post.floors * guardFiles(guard);
    if (!r.guard) {
      post.temporary = true;
      post.life = post.max;
    } else if (t.towers && t.condition.guard > 0) post.life = Math.ceil((post.max * (t.towers[i] ?? 100)) / 100);
  }
  add('ward', 8 * side, 3.75, 2.48, 2.13, r.ward, shelter + 195 + r.ward * 65 + r.beds * 12);
  if(c.route?.survival) return sites;
  add('wagons', -8 * side, 3.83, 3.2, 1.73, r.wagons, shelter + 220 + 65 * r.wagons);
  add('billets', -16.5 * side, 3.83, 3.4, 2.13, r.billets, timber + 215 + 35 * r.billets + 18 * r.reserve);
  if (r.forge) add('forge', -24 * side, 3.78, 2.71, 1.85, r.forge, 195 + r.forge * 70);
  return sites;
}
export const siteAt = (sites: CampSite[], p: Point, margin = 0.35) =>
  sites.find(
    (s) =>
      s.life > 0 &&
      (s.walls
        ? s.walls.some((w) => Math.abs(w.x - p.x) <= w.w + margin && Math.abs(w.z - p.z) <= w.depth + margin)
        : Math.abs(s.x - p.x) <= s.w + margin && Math.abs(s.z - p.z) <= s.depth + margin),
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
function damageRecord(b: Battle, site: CampSite) {
  if (site.temporary) return;
  const train = b.c.baggage!;
  if (site.id !== 'guard') {
    train.condition[site.id] = Math.ceil((100 * site.life) / site.max);
    return;
  }
  const hp = b.towers.map((s) => Math.ceil((100 * s.life) / s.max));
  train.towers = hp;
  const total = hp.reduce((sum, n) => sum + n, 0);
  train.condition.guard = total === 0 ? 0 : Math.max(1, Math.floor(total / hp.length));
}
export function strike(b: Battle, z: Mob, damage: number) {
  const site = siteAt(b.base, z, 0.62);
  if (!site) return false;
  z.face = Math.atan2(Math.max(-1, Math.min(1, site.x - z.x)), z.z - site.z);
  z.contact = true;
  damageCamp(b, site, damage);
  return true;
}
export function damageCamp(b: Battle, site: CampSite, damage: number) {
  const danger = site.last < 0 || b.time - site.last > 6;
  site.last = b.time;
  if (site.id === 'west' || site.id === 'east') damage *= 1 - 0.08 * activeRank(b.c, 'gabions');
  site.life = Math.max(0, site.life - damage);
  damageRecord(b, site);
  if (site.life === 0) {
    if (site.id === 'billets') b.reserves = 0;
    b.effects.push({ kind: 'break', x: site.x, z: site.z });
    b.message(
      (site.id === 'guard' && b.c.baggage!.condition.guard ? 'Watchtower' : stations[site.id]) +
        ' destroyed!',
      true,
    );
  } else if (danger) b.message(stations[site.id] + ' under attack!', true);
}
export function repairCamp(b: Battle, dt: number) {
  const rate = rebuildPercent(activeRank(b.c, 'wrights')) / 100;
  if (!rate) return;
  for (const site of b.base) {
    if (site.life <= 0 || site.life >= site.max || b.time - site.last < 10) continue;
    site.life = Math.min(site.max, site.life + site.max * rate * dt);
    damageRecord(b, site);
  }
}
export const deckSpacing = 2.65;
export function sentryPosition(site: CampSite, index: number) {
  const floors = site.floors ?? 1;
  const width = (site.sentries ?? 1) / floors;
  // Alternate floors, then fill a staggered rear rank behind six front files.
  const file = Math.floor(index / floors);
  const rear = file >= 6;
  const count = rear ? width - 6 : Math.min(6, width);
  return {
    x: site.x + (file % 6 - (count - 1) / 2) * 0.68 + (rear ? 0.16 : -0.08),
    z: site.z + (rear ? 0.55 : -0.92),
    lift: 2.89 + (index % floors) * deckSpacing + (rear ? 0.38 : 0),
  };
}
export function defend(b: Battle, site: CampSite, near: Mob[], cover: Cover) {
  if (!site.life || b.time < site.fire || b.pyres.buildings.progress(site, b.time) >= .68) return;
  const level = site.rank,
    men = site.sentries ?? 1;
  const muzzle = { ...sentryPosition(site, site.shot % men), face: 0 };
  let best: Mob | undefined,
    d2 = towerRange(level) ** 2;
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
  site.lastShot = b.time;
  site.facing = muzzle.face;
  site.fire = Math.max(site.fire, b.time - 1 / 24) + 2.1 / men;
  site.shot++;
}
