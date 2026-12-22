import type { Battle } from './battle';
import type { Contact, EnemyLine } from './enemy-drill';
import { arena, clamp, dist2, type Point } from './world';

export type Position = Point & {
  task:
    | 'Reserve'
    | 'Camp guard'
    | 'Screen'
    | 'Battery'
    | 'Second line'
    | 'Form line'
    | 'Rear guard'
    | 'Recover guns'
    | 'Change sector'
    | 'Await bombardment'
    | 'Scouting'
    | 'Outflanking'
    | 'Feigned retreat';
};

const distance = (a: Point, b: Point) => Math.sqrt(dist2(a, b));
const pressed = (f: EnemyLine) => f.contacts > 0 || f.unit.lost > f.unit.size * 0.2;
const inAction = (f: EnemyLine) => f.contacts > 0 || f.discharged > 0 || f.motion === 'volley';

// Reviewed at the commander's cadence. All positions go through the same
// turning, river crossing, obstacle and individual fire checks as an order.
export function coordinate(b: Battle, lines: EnemyLine[], contacts: Contact[]) {
  const camp = b.rivalCamp;
  const flag = camp?.site.flag;
  const foot = lines.filter((f) => !f.battery && !f.unit.cavalry && !f.unit.post && !f.unit.flankGuard);
  const vanguard = foot.filter((f) => !f.reserve || f.committed);
  const engaged = vanguard.filter(inAction);
  const threat =
    flag &&
    !camp?.overrun &&
    contacts
      .filter((t) => !t.routing && dist2(t, flag) < 56 ** 2)
      .sort((a, b) => dist2(a, flag) - dist2(b, flag))[0];
  const free = lines.filter((f) => !f.mark && !f.party && !f.unit.post && !f.unit.flankGuard);
  const defenders = !flag
    ? []
    : free
        .filter((f) => !f.battery && !f.contacts)
        .sort(
          (a, b) =>
            distance(a.at, flag) / (a.unit.cavalry ? 2 : 1) - distance(b.at, flag) / (b.unit.cavalry ? 2 : 1),
        );
  const guard =
    threat &&
    (defenders.find((f) => f.reserve && !f.committed && dist2(f.at, flag) < 48 ** 2) ?? defenders[0]);
  const front = [...vanguard].sort((a, b) => b.at.z - a.at.z);
  // The second foremost company sets the pace. An isolated objective
  // party far ahead cannot pull the entire army out of formation.
  // A marching column with a fixed destination also needs a screen. Leave
  // deployed garrisons in place and under their own local orders.
  const lead = front[1] ?? front[0] ?? lines.find(f => f.unit.post && !f.reserve &&
    !f.unit.cavalry && !f.battery && !f.unit.flankGuard && dist2(f.at, f.unit.post) > 12 ** 2);
  const { right, front: edge } = arena(b.map);
  for (const f of free) {
    f.position = undefined;
    const u = f.unit,
      age = b.time - f.joined;
    const target = contacts.find((t) => t.id === f.target);
    const side = Math.sign(u.approach || f.at.x || 1);
    if (f === guard && threat && flag) {
      f.target = threat.id;
      f.position = {
        task: 'Camp guard',
        x: flag.x + (threat.x - flag.x) * 0.2,
        z: flag.z + (threat.z - flag.z) * 0.2,
      };
      continue;
    }
    if (f.battery) {
      if (!target) {
        // Follow the screen until it finds the line again.
        f.position = {
          task: 'Battery',
          x: u.approach,
          z: Math.max(edge + 8, lead ? lead.at.z - 22 : Math.min(-24, f.at.z + 16)),
        };
        continue;
      }
      // Travel behind the infantry. Once posted, move up in short bounds
      // if sight is blocked, or withdraw if the screen is overrun.
      const d = distance(f.at, target);
      if ((!target.estimate && d < 20) || f.contacts) {
        b.command?.manoeuvres.cover(b, f, lines);
        u.retreat = true;
        continue;
      }
      const reach = 68 + b.enemyDrill * 9;
      if (d <= reach && !f.deployed) f.deployed = b.time;
      if (d > reach + 8) f.deployed = 0;
      const advance =
        f.deployed && !f.discharged ? Math.min(40, Math.floor((b.time - f.deployed) / 8) * 10) : 0;
      const range = reach - advance;
      const x = clamp(u.approach, target.x - 0.5 * range, target.x + 0.5 * range);
      const cover = lead && age < 75 ? Math.max(edge + 6, lead.at.z - 16) : Infinity;
      const z = Math.min(cover, target.z - Math.sqrt(range ** 2 - (target.x - x) ** 2));
      f.position =
        d <= range + 2 && f.at.z <= cover + 6
          ? { task: 'Battery', ...f.at }
          : { task: 'Battery', x, z: Math.max(edge + 6, z) };
      continue;
    }
    if (!flag || !camp) continue;
    if (f.reserve && !f.committed) {
      const need = engaged.filter(pressed).sort((a, b) => b.unit.lost - a.unit.lost)[0];
      if (!lead || camp.overrun || age >= 46 || f.contacts || need || (engaged.length >= 2 && age >= 24)) {
        f.committed = true;
        if (need) f.relieve = need;
      } else {
        f.position = { task: 'Reserve', x: flag.x, z: flag.z + 4 };
        continue;
      }
    }
    if (f.relieve && !f.relieve.unit.retreat && f.relieve.alive && f.relieve.target !== undefined) {
      f.target = f.relieve.target;
      f.objective = 'Relief';
    }
    if (u.cavalry) {
      // Wait wide of the foot until a company breaks, a battery is
      // exposed, or infantry on that wing is already tied down.
      const opportunity = contacts
        .filter(
          (t) =>
            dist2(t, f.at) <= 102 ** 2 &&
            (t.routing ||
              (t.guns && !contacts.some((p) => !p.guns && !p.routing && dist2(t, p) < 27 ** 2)) ||
              engaged.some((p) => p.target === t.id && (pressed(p) || p.discharged >= 5))),
        )
        .sort((a, b) => distance(a, f.at) - distance(b, f.at))[0];
      if (opportunity || f.contacts || !lead || age > 72) f.committed = true;
      if (!f.committed) {
        const x = side * Math.min(right - 16, Math.max(45, Math.abs(u.approach), Math.abs(lead.at.x) + 22));
        f.position = { task: 'Screen', x, z: Math.max(edge + 7, lead.at.z - 10) };
      } else if (opportunity) {
        f.target = opportunity.id;
        f.objective = opportunity.routing ? 'Pursuit' : 'Flank attack';
      }
      continue;
    }
    if (!target || f.contacts || f.engaged || f.passage || age > 70 || distance(f.at, target) < 52) continue;
    // Keep a second echelon off the backs of the first and move by
    // contiguous fronts. Release it into the gap as the first line engages.
    const next = vanguard.find(
      (p) => p !== f && Math.abs(p.at.x - f.at.x) < 15 && p.at.z > f.at.z + 7 && p.at.z < f.at.z + 28,
    );
    if (next && !inAction(next) && age < 36) {
      f.position = { task: 'Second line', x: next.at.x, z: next.at.z - 16 };
    } else if (lead && age < 48 && !engaged.length && f.order === 'line') {
      const x = u.approach + clamp(target.x - u.approach, -10, 10);
      f.position = { task: 'Form line', x, z: Math.min(target.z, lead.at.z + 16) };
    }
  }
}
