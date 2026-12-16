import {
  addMan,
  appointment,
  torchEligible,
  commission,
  fit,
  freePlaces,
  nominee,
  type Campaign,
  type Soldier,
} from './regiment';
import { commandTeam, positions, staffPrice, type Post } from './quartermaster';
import { battery, capacity } from './units';
import { allowance } from './column';

export type Staffing = 'promote' | 'hire';
export type Vacancy = {
  id: number;
  current: Soldier[];
  active: number;
  candidate?: Soldier;
  reason: string;
  cost: number;
};
// One snapshot per view. Full companies can still promote from the ranks.
// A wounded incumbent keeps their post. Permanently replacing a wounded
// captain is always an explicit decision on the existing service sheet.
export function reviewStaff(c: Campaign, mode: Staffing) {
  const rolls = c.companies.map(() => [] as Soldier[]);
  for (const m of c.roster) if (!m.fallen) rolls[m.company].push(m);
  const room = freePlaces(c);
  function column(job: Post) {
    const post = positions[job];
    const cost = mode === 'hire' ? staffPrice[job] : post.cost;
    const rows = rolls.map((roll, id): Vacancy => {
      const current = roll.filter((m) => m.role === job);
      const active = current.filter((m) => fit(c, m)).length;
      const co = c.companies[id];
      const slot = battery(co.arm)
        ? roll.filter((m) => m.aide).length < 12
        : roll.length < capacity(co.arm, c);
      const vacant = current.length < post.limit;
      const candidate = vacant && mode === 'promote' ? nominee(c, id, job, roll) : undefined;
      let reason = '';
      if (c.status !== 'camp') reason = 'Closed';
      else if (job === 'torch' && !torchEligible(c, id)) reason = 'Infantry only';
      else if (!vacant) reason = active === post.limit ? 'Full' : 'In care';
      else if (mode === 'promote') {
        if (!candidate) reason = post.xp ? post.xp + ' XP' : 'No private';
        else reason = appointment(c, candidate, job, roll);
      } else if (!slot) reason = 'Full roll';
      else if (!allowance(c)) reason = 'No draft';
      else if (!room) reason = 'No room';
      else if (cost > c.stores) reason = cost + ' crowns';
      return { id, current, active, candidate, cost, reason };
    });
    const limit = Math.min(mode === 'hire' ? room : Infinity, cost ? Math.floor(c.stores / cost) : Infinity);
    // Give empty posts priority over seconds. One appointment per company
    // per press keeps the preview and actual purchases identical.
    const batch = rows
      .filter((t) => !t.reason)
      .sort((a, b) => a.active - b.active || a.id - b.id)
      .slice(0, limit);
    return { job, rows, batch, cost };
  }
  return commandTeam.map(column);
}

export function fillPosts(c: Campaign, mode: Staffing, job: Post, id: number | 'all') {
  const result: Soldier[] = [];
  if (c.status !== 'camp' || !Object.hasOwn(positions, job) || (mode !== 'promote' && mode !== 'hire'))
    return result;
  const column = reviewStaff(c, mode).find((p) => p.job === job)!;
  const entries = id === 'all' ? column.batch : column.rows.filter((t) => t.id === id && !t.reason);
  for (const t of entries) {
    if (mode === 'promote') {
      if (t.candidate && commission(c, t.candidate, job)) result.push(t.candidate);
    } else {
      const soldier = addMan(c, t.id, job);
      if (battery(c.companies[t.id].arm)) soldier.aide = true;
      c.stores -= t.cost;
      result.push(soldier);
    }
  }
  return result;
}
