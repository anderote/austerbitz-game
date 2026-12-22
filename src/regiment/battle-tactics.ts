import type { Appearance, Battle } from './battle';
import type { Tactic } from './battlefields';
import type { Detachment } from './columns';
import { country } from './geography';
import { arena, clamp, crossing, fork, river, road, type Point } from './world';

export const fieldIntelligence: Record<Tactic, string> = {
  ambush: 'Watch the side lanes. The enemy will try to catch the column from cover.',
  columns: 'Their columns must file along the roads. Watch for a second echelon.',
  barrage: 'Guns lead the advance. Use the folds of the ground and close before they range you.',
  screen: 'A wide screen comes first. The main body will follow on a narrower front.',
  counter: 'They hold fresh troops back for a counterstroke. Keep a formed reserve.',
  overlap: 'Expect an attack in echelon, beginning on one wing and rolling down the line.',
  envelop: 'Watch both flanks. The outside columns will try to turn your line.',
};
export type Axis = Point & { wait: number; limit: number; wheel: boolean };
type Order = { x: number; goal: number; delay: number; axis?: Axis };

// Fit each body as a unit. Its ranks, specialists, strength, morale, ammunition
// and the commander's pool of real reserves all remain in the original wave.
export function drawUp(b: Battle, entries: Appearance[], heldBack?: ReadonlySet<Appearance>) {
  const map = b.map;
  const home = country(map)?.district;
  if (!home || b.c.route?.custom || b.orders?.march) return;
  const { front, right } = arena(map);
  const width = right - 16;
  const force = b.currentFront - 1;
  const flank = force || (b.wave % 2 === 0 ? -home.hand : home.hand);
  const tactic = home.tactic;
  const approach = (s: number, z: number) => clamp(s === 0 ? road(z, map) : fork(z, map, s), -width, width);
  const firstZ = Math.min(-53, front * 0.56);
  const wing = Math.min(width * 0.77, Math.max(64, b.plan.frontage * 1.12));
  const groups = new Map<Detachment, Order>();
  const rows: number[] = [];
  let foot = 0;
  function posting(u: Detachment, gun: boolean): Order {
    const i = gun || u.cavalry ? 0 : foot++;
    const side = u.cavalry || gun ? Math.sign(u.approach || flank) : i % 2 === 0 ? flank : -flank;
    const n = i % 5;
    let x = u.approach,
      goal = x * 0.81,
      delay = 0,
      axis: Axis | undefined;
    if (gun) {
      if (tactic === 'barrage') x = goal = clamp(x * 0.77 + force * 12, -width, width);
      else if (tactic === 'columns') x = approach(side, front);
    } else if (tactic === 'columns') {
      const lane = u.cavalry ? side : [force, flank !== force ? flank : 0, -flank][i % 3];
      x = approach(lane, front);
      goal = approach(lane, -39);
      axis = { x: approach(lane, firstZ), z: firstZ, wait: 0, limit: 43, wheel: false };
      delay = Math.floor(i / 3) * 2.8;
    } else if (tactic === 'envelop') {
      const turn = u.cavalry || n < 2;
      x = turn ? side * (u.cavalry ? wing + 18 : wing) : [0, 0, 0, 29 * flank, -29 * flank][n];
      goal = turn ? side * wing * 0.68 : x * 0.78;
      if (turn) axis = { x: side * wing, z: Math.max(firstZ, -62), wait: 0, limit: 48, wheel: true };
      else delay = 2.3;
    } else if (tactic === 'ambush') {
      // Approach through side streets, then hold briefly at the last
      // cover on that side. Contact or an order to secure a post overrides it.
      const near = approach(side, firstZ);
      const cover = country(map)
        .features.filter((q) => q.z < -42 && q.z > front + 16 && q.x * side > 6)
        .sort((a, b) => Math.hypot(a.x - near, a.z - firstZ) - Math.hypot(b.x - near, b.z - firstZ))[0];
      x = n < 2 ? approach(side, front) : x;
      goal = near * 0.65;
      if (n < 2 && !u.cavalry)
        axis = {
          x: cover?.x ?? near,
          z: cover ? cover.z - cover.d - 6 : firstZ,
          wait: 6,
          limit: 37,
          wheel: false,
        };
      else delay = 4.3;
    } else if (tactic === 'overlap') {
      x = flank * ([2, 1, 0, -1, -2][n] * Math.min(31, width * 0.39) + 12);
      if (u.cavalry) x = flank * wing;
      goal = x * 0.76;
      delay = n * 1.9;
    } else if (tactic === 'counter') {
      if (n >= 2 || u.cavalry) {
        x = flank * (n === 3 ? 57 : u.cavalry ? wing : 28 - n * 12);
        goal = flank * 23;
        delay = u.guard ? 9.8 : 6.6;
      } else {
        x = side * 32;
        goal = x * 0.81;
      }
    } else if (tactic === 'screen') {
      x = n < 2 ? side * wing * 0.72 : x * 0.69;
      goal = x * 0.73;
      if (n >= 2) delay = 5;
    } else {
      x = x * 0.94 + force * 14;
      goal = x * 0.8;
      delay = i === 0 ? 1.6 : 4.2;
    }
    x = clamp(x, -width, width);
    if (!gun) {
      // Split converging roads into successive echelons. Avoid overlapping
      // files even at the narrow end of a pass.
      let rank = 0;
      for (const lane of rows) if (Math.abs(x - lane) < 24) rank++;
      rows.push(x);
      delay += rank * 2.8;
    }
    return { x, goal: clamp(goal, -width, width), delay, axis };
  }
  let dead = 0;
  for (const a of entries) {
    if (heldBack?.has(a) || a.guard || a.emerge || a.z >= front || a.kind === 'marshal') continue;
    const t = a.troop;
    if (!t) {
      // Leave isolated stragglers, officers and scripted flank attacks
      // alone. The travelling masses follow three distinct approaches.
      if (Math.abs(a.goal) > b.plan.frontage || a.kind === 'captain') continue;
      const i = dead++;
      if (i % 5 === 0) continue;
      const lane = tactic === 'envelop' ? (i % 2 ? flank : -flank) : i % 3 === 0 ? -flank : force;
      const x = tactic === 'columns' || tactic === 'ambush' ? approach(lane, front) : lane * wing * 0.82;
      a.x = clamp(x + ((i % 39) - 19) * 1.14, -right + 2, right - 2);
      a.goal = clamp(a.goal * 0.42 + lane * Math.min(40, b.plan.frontage * 0.41), -width, width);
      if (tactic === 'counter' && lane === -flank) a.time += 6;
      else if (tactic === 'overlap') a.time += 2.8 * (1 - flank * lane);
      continue;
    }
    const u = t.unit;
    if (u.flankGuard || u.post) continue;
    let line = groups.get(u);
    if (!line) {
      line = posting(u, t.role === 'crew');
      groups.set(u, line);
      u.approach = line.x;
      u.axis = line.axis;
      u.center = river(map) ? crossing(line.goal, map) : line.goal;
    }
    const gun = t.role === 'crew';
    a.x = line.x + t.flank;
    a.goal = line.goal + t.flank * 0.9;
    if (gun && tactic === 'barrage') a.time *= 0.22;
    else if (!u.drill?.reserve) a.time += line.delay;
  }
}
