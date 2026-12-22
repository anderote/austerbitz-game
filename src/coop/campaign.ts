import { validate, type Campaign } from '../regiment/regiment';
import { trainOf } from '../regiment/field-prizes';
import { fieldParty } from '../regiment/field-party';
import { countryRoute } from '../regiment/itinerary';
import { fieldIndex } from '../regiment/world';
import { mobiliseTrain, settleTrain } from '../regiment/baggage';
import { openReturn, closeReturn } from '../regiment/column';
import { keptColours } from '../regiment/spoils';
import { recordHonours } from '../regiment/road';
import type { Battle } from '../regiment/battle';

export const campaignLink = (key: string) =>
  ['#classic', '#grand', '#russia'].includes(key) || !!countryRoute(key);
export function matches(key: string, c: Campaign) {
  return (
    !c.coop &&
    !c.route?.custom &&
    !c.route?.replay &&
    validate(c) &&
    key ===
      (!c.route
        ? '#classic'
        : !c.route.grand
          ? '#russia'
          : c.route.itinerary === 'europe'
            ? '#grand'
            : '#country-' + c.route.itinerary)
  );
}
export function companies(c: Campaign, seat: number) {
  const offset = c.wing?.split ?? 9;
  return c.companies.flatMap((_, i) =>
    Number(i >= offset) === seat && (!c.wing || c.wing.active.includes(i)) ? [i] : [],
  );
}
// Only the field copy shares a company index and soldier ID space. The
// commanders' original books remain intact until their individual returns.
export function combine([a, b]: Campaign[]) {
  if (
    a.status !== 'camp' ||
    b.status !== 'camp' ||
    a.night !== b.night ||
    fieldIndex(a) !== fieldIndex(b) ||
    a.route?.alternate !== b.route?.alternate
  )
    throw Error('Choose the same posting and day');
  const c = structuredClone(a),
    other = structuredClone(b),
    split = a.companies.length,
    offset = a.nextId;
  const line = (x: Campaign) => fieldParty(x)?.ids ?? x.companies.map((_, i) => i);
  const active = [...line(a), ...line(b).map((i) => i + split)];
  c.coop = true;
  const { tech, standardRank, baggage, hospital, livery } = other;
  const kept = other.companies.map((_, id) => keptColours(other, id));
  c.wing = { split, active, kept, partner: { tech, standardRank, baggage, hospital, livery } };
  c.wing.train=[...trainOf(a),...trainOf(b).map(q=>({...q,company:q.company+split,man:q.man+offset}))];
  c.companies.push(...other.companies);
  for (const m of other.roster) {
    m.id += offset;
    m.company += split;
    if (m.personal?.peer !== undefined) m.personal.peer += offset;
    if (m.personal?.predecessor !== undefined) m.personal.predecessor += offset;
    c.roster.push(m);
  }
  c.nextId += other.nextId;
  c.roster = c.roster.filter((m) => active.includes(m.company));
  delete c.detail;
  return c;
}
export function returns(originals: Campaign[], battle: Battle) {
  const combined = battle.c,
    result = battle.report;
  if (!result || !combined.wing) throw Error('No joint result');
  const men = new Map(combined.roster.map((m) => [m.id, m]));
  return originals.map((original, seat) => {
    const c = structuredClone(original),
      r = structuredClone(result);
    const offset = seat ? originals[0].nextId : 0,
      start = seat ? originals[0].companies.length : 0;
    const local = new Set(c.roster.map((m) => m.id));
    const ids = (list: number[]) => list.map((i) => i - offset).filter((i) => local.has(i));
    const company = (i: number) => i >= start && i < start + c.companies.length;
    const party = fieldParty(c);
    const issue = mobiliseTrain(c, party?.cost);
    r.column = openReturn(c, issue.ration);
    c.roster = c.roster.map((m) => {
      const updated = men.get(m.id + offset);
      if (!updated) return m;
      const copy = structuredClone(updated);
      copy.id = m.id;
      copy.company = m.company;
      if(copy.personal?.peer!==undefined) copy.personal.peer-=offset;
      if (copy.personal?.predecessor !== undefined) copy.personal.predecessor -= offset;
      return copy;
    });
    c.companies = c.companies.map((co, i) => ({
      ...structuredClone(combined.companies[start + i]),
      order: co.order,
    }));
    r.companies = r.companies?.slice(start, start + c.companies.length);
    r.lost = ids(r.lost);
    r.hurt = ids(r.hurt);
    if(r.prizes)r.prizes=r.prizes.filter(q=>company(q.company)).map(q=>({...q,company:q.company-start,man:q.man-offset}));
    if (!local.has(r.star - offset)) {
      r.star = 0;
      r.starKills = 0;
    } else r.star -= offset;
    r.detachment = r.detachment !== undefined && company(r.detachment) ? r.detachment - start : -1;
    if (r.citations) {
      const x = r.citations;
      x.captains = ids(x.captains);
      x.heroes = ids(x.heroes);
      if (x.mentions) x.mentions=x.mentions.filter(t=>company(t.company)&&local.has(t.who-offset))
        .map(t=>({...t,who:t.who-offset,company:t.company-start,other:t.other===undefined?undefined:t.other-offset}));
      if (x.ribbons)
        x.ribbons = Object.fromEntries(x.heroes.map((i) => [i, x.ribbons![i + offset]]).filter(([, v]) => v));
      x.colours = x.colours
        .filter((f) => company(f.company))
        .map((f) => ({ ...f, company: f.company - start, man: f.man - offset }));
    }
    if (r.curse) {
      r.curse.named = ids(r.curse.named);
      r.curse.quieted = ids(r.curse.quieted);
    }
    delete r.care;
    if (party)
      r.posting = {
        fielded: party.ids.length,
        reserved: party.rest.length,
        cost: party.cost,
        trainees: 0,
        xp: 0,
      };
    c.difficulty = combined.difficulty;
    r.seals = recordHonours(
      c,
      r.won,
      r.breach,
      r.detachment >= 0,
      r.hurt.length + r.lost.length,
      r.companies?.reduce((n, v) => n + v.fielded, 0) ?? 0,
    );
    r.supply = settleTrain(c, r.won, r.detachment >= 0, issue.issued, 0, 0, !!r.orders?.met);
    r.stores = Math.max(
      0,
      r.stores +
        (r.seals?.bonus ?? 0) -
        (result.seals?.bonus ?? 0) +
        (r.won
          ? 25 * (c.tech.train - originals[0].tech.train) +
            35 * ((c.tech.treasury ?? 0) - (originals[0].tech.treasury ?? 0))
          : 0),
    );
    c.stores += r.stores;
    c.glory += r.glory;
    c.refugees = combined.refugees;
    c.history.push(r);
    closeReturn(c, r);
    c.status = combined.status;
    return c;
  });
}
