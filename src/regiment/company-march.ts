import type { Campaign } from './regiment';
import { firstRussian, russianNames } from './column';
import { ranks } from './world';

type Post = { ready: number; ended?: number; fallen: number; hurt: number };
export type CompanyMarch = {
  id: number;
  label: string;
  posts: Post[];
  field: number;
  hurt: number;
  road: number;
  missing: number;
  first: number;
  fit: number;
};

// A survivor can change companies or fall in a later campaign. The signed
// battle reports, not today's posting, tell us who stood at each halt.
export function companyMarches(c: Campaign): CompanyMarch[] {
  const start = firstRussian(c);
  if (!c.route || c.route.custom || c.night < start) return [];
  const count = Math.min(russianNames.length, c.night - start + 1);
  const reports = c.history.slice(start - 1, start - 1 + count);
  const companies = reports[0]?.companies?.length ?? c.companies.length;
  // A pre-ledger save can still display the army's own original receipts.
  if (
    reports.length < count - 1 ||
    reports.some(
      (r) =>
        !r.companies ||
        r.companies.length !== companies ||
        r.companies.some((p) => p.fallen + p.hurt > p.fielded),
    )
  )
    return [];
  const rolls = c.companies.slice(0, companies).map((co, id) => {
    const row: CompanyMarch = {
      id,
      label: ranks[id] + ' · ' + co.name.replace(/[\x00-\x1f]/g, ''),
      posts: [],
      field: 0,
      hurt: 0,
      road: 0,
      missing: 0,
      first: 0,
      fit: 0,
    };
    for (const report of reports) {
      const { fielded, inCamp = 0, fallen, hurt } = report.companies![id];
      const ready = fielded + inCamp;
      row.posts.push({ ready, ended: ready - fallen - hurt, fallen, hurt });
      row.field += fallen;
      row.hurt += hurt;
    }
    if (reports.length < count) row.posts.push({ ready: 0, fallen: 0, hurt: 0 });
    return row;
  });
  for (const m of c.roster) {
    const row = rolls[m.company];
    if (!row) continue;
    // Losses are filed against the day of arrival. Exclude both border marches.
    if (m.struck && m.fallen > start && m.fallen < start + count) {
      if (m.struck === 'desertion') row.missing++;
      else row.road++;
    }
    if (reports.length < count && !m.fallen && m.returnDay <= c.night) row.posts[count - 1].ready++;
  }
  for (const row of rolls) {
    row.first = row.posts[0].ready;
    const last = row.posts[count - 1];
    row.fit = last.ended ?? last.ready;
  }
  return rolls;
}
