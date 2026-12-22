import { rank } from './growth';
import type { Wing } from './wings';
import type { Battle, Man, Squad } from './battle';
import { battery } from './units';
import { dist2, ranks, type Point } from './world';

// A field appointment belongs to the battle. A wounded regular bearer keeps
// his place on the roll but cannot bring a second flag back from hospital.
export const fieldRole = (p: Man) => p.fieldRole ?? p.man.role;
// Only recovery of your own dropped colours gets the faster response.
export const colourTiming = {
  touch: 0.55,
  dispatch: 0.225,
  retry: 0.16,
  raise: 0.3,
  guardDelay: 1,
  reclaim: 2,
  capture: 4,
} as const;

// These stack within the capturing company, separate from standard auras.
export const trophyDamage = 3;
export const carrier = { damage: 2.5, protection: 0.5, reload: 1.5, aim: 0.25 };
export const carrierDescription = 'Elite bearer · ×2.5 damage · half combat damage taken · +25 points aim · 50% faster reload';
export const trophyCount = (s: Squad) => s.heldColours + s.keptColours;
export const trophySpirit = .25;
export const trophyBonus = (count: number) =>
  count + ' captured · +' + count * trophyDamage + '% damage · +' + (count * trophySpirit).toFixed(2) + ' morale/s';

export type Escort = { man: Man; post: Point };
type Party = { runner?: Man; escorts?: Escort[] };

export function escortPost(party: Party | undefined, p: Man) {
  return party?.escorts?.find(e => e.man === p)?.post;
}

// Keep most of a depleted company in line. Escorts share the runner budget.
export function freeRunners(s: Squad) {
  const limit = s.men.length >= 100 ? 5 : s.men.length >= 50 ? 4 : Math.min(3, Math.max(1, Math.floor(s.men.length / 3)));
  let free = limit;
  for (const party of s.parties ?? []) free -= 1 + party.escorts.length;
  return free;
}

export function assignment(s: Squad, p: Man) {
  return s.parties?.find(party => party.runner === p || escortPost(party, p));
}

// Let the party size follow the risk, without consuming combat randomness.
// The escorts cover opposite shoulders and never occupy the pole itself.
export function colourEscorts(b: Battle, s: Squad, runner: Man, flag: Point, range: number, supply = false) {
  const escorts: Escort[] = [];
  const distance = Math.sqrt(dist2(runner, flag));
  const danger = (b.c.route ? b.hostiles.near(flag, 9) : b.mobs).some(m =>
    m.health > 0 && !m.troop?.unit.retreat && dist2(m, flag) <= 81);
  const desired = danger ? (distance >= 12 ? 4 : 2) : supply ? 0 : distance >= 19 ? 2 : distance >= 12 ? 1 : 0;
  const count = Math.min(desired, freeRunners(s) - (s.fallenColours ? 1 : 0));
  if (count <= 0 || s.men.length < 4) return escorts;
  const angle = Math.atan2(flag.x - runner.x, runner.z - flag.z);
  for (const side of [-1, 1, -2, 2]) {
    if (escorts.length >= count) break;
    const post = { x: flag.x + side * 1.18 * Math.cos(angle), z: flag.z + side * 1.18 * Math.sin(angle) };
    if (!b.roads.clear(flag, post)) continue;
    let man: Man | undefined, best = Infinity;
    for (const q of s.men) {
      if (q.gun || q.gunPost || q === runner || assignment(s, q) || q.hp <= 0 || q.fled || q.shot || q.thrust || q.torchPost || q.pursuit ||
          (q.tossUntil ?? 0) > b.time || fieldRole(q) !== 'private' || b.duty?.carryingPrize(q) ||
          escorts.some(e => e.man === q) || dist2(q, flag) > range ** 2) continue;
      const score = dist2(q, post);
      if (score >= best || !b.roads.clear(q, post) || !b.roads.clear(post, q.path[0] ?? q.goal)) continue;
      man = q;
      best = score;
    }
    if (man) escorts.push({ man, post });
  }
  return escorts;
}

export function relieveRunner(b: Battle, party: Party, target: Point) {
  const escorts = party.escorts;
  if (!escorts) return false;
  const index = escorts.findIndex(({ man }) => man.hp > 0 && !man.fled &&
    b.roads.clear(man, target) && b.roads.clear(target, man.path[0] ?? man.goal));
  if (index < 0) return false;
  party.runner = escorts.splice(index, 1)[0].man;
  return true;
}

export function checkEscorts(b: Battle, party: Party) {
  const escorts = party.escorts;
  if (!escorts) return;
  for (let i = escorts.length - 1; i >= 0; i--) {
    const { man, post } = escorts[i];
    if (man.hp <= 0 || man.fled || man.pursuit || man.torchPost || b.duty?.carryingPrize(man) ||
        !b.roads.clear(man, post) || !b.roads.clear(post, man.path[0] ?? man.goal))
      escorts.splice(i, 1);
  }
}

export type FallenColours = Point & Party & {
  lift: number;
  face: number;
  searchAt: number;
  held: number;
};

export function lowerColours(b: Battle, s: Squad | Wing, p: Man) {
  s.fallenColours = {
    x: p.x,
    z: p.z,
    lift: p.lift ?? 0,
    face: p.face,
    searchAt: b.time + colourTiming.dispatch,
    held: 0,
  };
  p.fieldRole = p.man.role === 'bearer' ? 'private' : undefined;
  if ('routing' in s) b.message(ranks[s.id] + ' · Colours down!', true);
}

export function abandonRun(flag: FallenColours) {
  flag.runner = undefined;
  flag.escorts = undefined;
  flag.held = 0;
}

// Early promotions count most. A long-serving company approaches 42 m.
export function colourRange(b: Battle, s: Squad | Wing) {
  if (!('routing' in s)) return 16;
  const earned = rank(s.merit, b.c.companies[s.id]);
  return 22 + (20 * earned) / (earned + 40);
}
const reach = colourTiming.touch;
function reachable(b: Battle, s: Squad | Wing, p: Man, flag: FallenColours, range: number) {
  const committed = flag.runner === p;
  if (p.gun || p.gunPost || p.hp <= 0 || p.fled || p.torchPost || p.pursuit ||
      (!committed && p.combat && p.shot > 0) || b.duty?.carryingPrize(p) || ('routing' in s && assignment(s, p)))
    return false;
  if (!committed && (Math.abs((p.lift ?? 0) - flag.lift) > 1.2 || dist2(p, flag) > range * range)) return false;
  // Never send a whole artillery piece, the captain, or another flag.
  if ('routing' in s && !p.man.aide && battery(b.c.companies[s.id].arm)) return false;
  const role = fieldRole(p);
  if (role === 'officer' || role === 'bearer') return false;
  // A short excursion may leave a slot, but never cut a corner on the way
  // back to the formation's next waypoint, or walk through a new wall.
  return (committed || !b.rescueRoutes.exposed(p, flag)) &&
    b.roads.clear(p, flag) && b.roads.clear(flag, p.path[0] ?? p.goal);
}

// Keep one acting bearer and preserve every volunteer’s formation slot.
export function recoverColours(b: Battle, s: Squad | Wing, dt: number) {
  const flag = s.fallenColours;
  if (!flag) return false;
  const unavailable = 'routing' in s ? s.routing || s.fleeing : s.routingOut;
  if (unavailable || b.ice?.open(flag.x, flag.z)) {
    abandonRun(flag);
    return false;
  }
  const range = colourRange(b, s);
  checkEscorts(b, flag);
  if (flag.runner && !reachable(b, s, flag.runner, flag, range)) abandonRun(flag);
  if (!flag.runner) {
    if (b.time < flag.searchAt) return false;
    flag.searchAt = b.time + colourTiming.retry;
    // A crowd can prevent dispatch. It never recalls the men already sent.
    if (b.rescueRoutes.swarmed(flag)) return false;
    let best = Infinity;
    for (const p of s.men) {
      const score = dist2(p, flag) + (fieldRole(p) === 'private' ? 0 : range * range);
      if (score >= best || !reachable(b, s, p, flag, range)) continue;
      best = score;
      flag.runner = p;
    }
    if (flag.runner && 'routing' in s && !battery(b.c.companies[s.id].arm))
      flag.escorts = colourEscorts(b, s, flag.runner, flag, range);
    return false;
  }
  const p = flag.runner;
  if (dist2(p, flag) > reach * reach) {
    flag.held = 0;
    return false;
  }
  flag.held += dt;
  if (flag.held < colourTiming.raise) return false;
  p.fieldRole = 'bearer';
  p.ranged = false;
  s.fallenColours = undefined;
  if ('routing' in s) {
    b.effects.push({ kind: 'rally', x: p.x, z: p.z, ci: s.id });
    b.message(ranks[s.id] + ' · ' + p.man.name + ' raised the colours');
  }
  return true;
}
