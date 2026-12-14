import { atCamp } from './baggage';
import { canMove, postSoldier } from './distinctions';
import { align, type Campaign, type Soldier } from './regiment';
import { battery, capacity, cardOrder, corps, initialSize } from './units';

export type Detail = 'even' | 'fill';
export type Posting = { man: Soldier; from: number; to: number };
export type Returns = {
  id: number;
  before: number;
  after: number;
  care: number;
  limit: number;
};

// Dispatch fit privates, never an officer, a patient, a gun or its crew.
// Existing staff keep their posts. Wounded still occupy their old billets.
// Soldiers on a teaching assignment remain with their pupils for four days.
export function apportion(c: Campaign, target: number, mode: Detail) {
  const selected = c.companies[target];
  if (!selected || !c.route || !atCamp(c) || battery(selected.arm) || (mode !== 'even' && mode !== 'fill'))
    return;
  const arm = corps(selected.arm);
  const rows = cardOrder(c.companies)
    .filter((i) => corps(c.companies[i].arm) === arm)
    .map((id) => ({
      id,
      before: 0,
      after: 0,
      care: 0,
      limit: capacity(c.companies[id].arm, c),
    }));
  const index = new Map(rows.map((row) => [row.id, row]));
  const detach = new Map<number, Soldier[]>(rows.map((row) => [row.id, []]));
  for (const m of c.roster) {
    const row = index.get(m.company);
    if (!row || m.fallen) continue;
    if (m.returnDay > c.night) {
      row.care++;
      row.limit--;
      continue;
    }
    row.before++;
    row.after++;
    if (canMove(c, m) && (m.personal?.mentor ?? -4) + 4 <= c.night) detach.get(m.company)!.push(m);
  }
  for (const pool of detach.values()) pool.sort((a, b) => b.xp - a.xp || a.id - b.id);
  const moves: Posting[] = [];
  const focus = index.get(target)!;
  const goal = Math.min(focus.limit, initialSize(selected.arm, c));
  // Take at most one man at a time from the biggest eligible donor. Ties
  // retain their original distribution, so a balanced corps won't churn.
  while (true) {
    let low: Returns | undefined = mode === 'fill' ? focus : undefined;
    let high: Returns | undefined;
    if (mode === 'fill' && focus.after >= goal) break;
    for (const r of rows) {
      if (mode === 'even' && r.after < r.limit && (!low || r.after < low.after)) low = r;
      if (mode === 'fill' && r === focus) continue;
      if (r.after > 6 && detach.get(r.id)!.length && (!high || r.after > high.after)) high = r;
    }
    if (!high || !low || high === low || (mode === 'even' && high.after - low.after < 2)) break;
    const man = detach.get(high.id)!.pop()!;
    high.after--;
    low.after++;
    moves.push({ man, from: high.id, to: low.id });
  }
  return { rows, moves, focus, goal, arm };
}
export function signPostings(c: Campaign, target: number, mode: Detail) {
  const plan = apportion(c, target, mode);
  if (!plan?.moves.length) return 0;
  for (const m of plan.moves) postSoldier(c, m.man, m.to);
  for (const r of plan.rows) if (r.after > r.before) align(c, r.id);
  return plan.moves.length;
}
