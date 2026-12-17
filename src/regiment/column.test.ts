import { describe, it, expect } from 'vitest';
import { openingRoll, rollSearch, searchKey, outcome } from './opening-roll';
import { companyMarches } from './company-march';
import { signPostings } from './ranks';
import { archiveIndex, campaignAccount } from './campaign-journal';
import { Battle } from './battle';
import { issuePlan, reservesAtCamp, purchase } from './baggage';
import { chapters, russianStart } from './career';
import {
  arrivalPreview,
  addMan,
  newExpedition,
  newMarch,
  newGrand, openBillets, companyOffer,
  type Campaign,
  nextDay,
  validate,
  recruit,
  enlist,
  expedition,
  freePlaces,
  treat,
} from './regiment';
import {
  accompany,
  allowance,
  charters,
  closing,
  conscript,
  degrees,
  fieldMorale,
  fieldPace,
  lastLeg,
  ordered,
  prediction,
  rolls,
  rule,
  standardMarch,
  treatmentLeft,
  winterIssue,
  type Itinerary,
} from './column';
import { russianReturn } from './russian-return';
import { campaignPrint, strengthAccount } from './russian-print';
import { russianChart, strengthLog } from './russian-chart';
const win = (c: Campaign) => {
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  b['finish'](true);
  expect(c.history.at(-1)?.won).toBe(true);
  return c;
};
const russia = () => newExpedition(1812);
const west = () => newExpedition(42, 'regular', true);
const choice = (pace: Itinerary['pace'], load: Itinerary['load'], coats = false): Itinerary => ({
  pace,
  load,
  coats,
});
describe('Army strength and the Russian expedition', () => {
  it('forms a full invasion force with no reinforcements through any channel', () => {
    const c = russia();
    expect(validate(c)).toBe(true);
    expect(c.companies).toHaveLength(24);
    expect(rolls(c)).toEqual({ ready: 2150, survivors: 2150 });
    expect(c.companies.filter((co) => ['line', 'grenadier', 'light'].includes(co.arm))).toHaveLength(17);
    const m = c.roster[27];
    m.fallen = 1;
    expect(allowance(c)).toBe(0);
    expect(reservesAtCamp(c)).toBe(0);
    expect(freePlaces(c)).toBe(0);
    const b = new Battle(c),
      id = c.nextId;
    expect(expedition(c, 1)).toBe(false);
    expect(conscript(c)).toBe(false);
    expect(enlist(c, 'line')).toBe(-1);
    expect(recruit(c, 0)).toBe(0);
    expect(() => addMan(c, 0)).toThrow();
    expect(c.nextId).toBe(id);
    expect(b.addStaff([0, 1], 'sergeant')).toEqual([]);
    expect(b.begin()).toBe(true);
    expect(b.hire(0, 'reinforce')).toBe(-1);
    expect(b.hire(0, 'line')).toBe(-1);
    expect(b.addStaff([8], 'sergeant')).toEqual([]);
    expect(c.roster.length).toBe(2150);
    expect(winterIssue(c)).toBe(false);
  });
  it('keeps veterans and wounds in legacy saves and lets patients return to their own company', () => {
    const c = newMarch(50);
    c.roster[0].xp = 215;
    const n = c.roster.length;
    c.roster[1].returnDay = 2;
    accompany(c);
    accompany(c);
    expect(c.roster).toHaveLength(n);
    expect(allowance(c)).toBe(0);
    expect(treat(c, c.roster[1])).toBe(true);
    expect(c.roster[0].xp).toBe(215);
    expect(rolls(c).ready).toBe(n);
    expect(validate(c)).toBe(true);
  });
  it('shows actual company strengths before and after a change of posting', () => {
    const c = russia();
    c.companies[0].name = 'A&B <red>';
    const b = new Battle(c);
    expect(b.begin()).toBe(true);
    const men = b.men.filter((p) => p.man.company === 0);
    for (const p of men.slice(30, 76)) b.lost.push(p.man.id);
    for (const p of men.slice(76, 87)) b.hurt.push(p.man.id);
    b['finish'](true);
    const first = companyMarches(c)[0];
    expect(first).toMatchObject({ first: 120, fit: 63, field: 46, hurt: 11, road: 0, missing: 0 });
    expect(nextDay(c)).toBe(true);
    const entry = companyMarches(c)[0];
    const before = rolls(c);
    const moved = signPostings(c, 0, 'fill');
    expect(moved).toBeGreaterThan(0);
    const after = companyMarches(c)[0];
    expect(after.posts[0]).toEqual(first.posts[0]);
    expect(after.fit).toBe(entry.fit + moved);
    expect(rolls(c)).toEqual(before);
    const rows = strengthLog(c, undefined, after);
    expect(rows[0].ready).toBe(120);
    expect(rows[0].ended).toBe(63);
    expect(rows[1].ready).toBe(after.fit);
    expect(rows[2].known).toBe(false);
    const plate = campaignPrint(c, after);
    expect(plate).toContain('I · A&amp;B &lt;red&gt;');
    expect(plate).toContain('46 fallen in battle');
    expect(plate).not.toContain('data-action=');
    const view = russianChart(c, 1, true, undefined, after);
    expect(view).toContain('data-action="halt-roll:2"');
    expect(view).not.toContain('data-action="halt-roll:3"');
    expect(view).not.toContain('data-action="road-stage:');
    delete c.history[0].companies;
    expect(companyMarches(c)).toEqual([]);
  });
  it('caps emergency treatments, gives the depot a new role and honours destroyed facilities', () => {
    const c = russia(),
      max = treatmentLeft(c);
    const cases = c.roster.slice(4, max + 6);
    for (const m of cases) {
      m.ailing = true;
      m.returnDay = 3;
    }
    for (const m of cases.slice(0, max)) expect(treat(c, m)).toBe(true);
    expect(treatmentLeft(c)).toBe(0);
    expect(treat(c, cases[max])).toBe(false);
    expect(purchase(c, 'reserve')).toBe(true);
    expect(treatmentLeft(c)).toBe(5);
    expect(treat(c, cases[max])).toBe(true);
    expect(cases[max].ailing).toBeUndefined();
    c.baggage!.condition.ward = 0;
    expect(treatmentLeft(c)).toBe(0);
    expect(treat(c, cases[max + 1])).toBe(false);
  });
  it('draws actual opening musters, hatched future legs and a final return with no invented figures', () => {
    const c = russia();
    expect(strengthLog(c).filter((s) => s.known)).toHaveLength(1);
    expect(russianChart(c, 1)).toContain('2,150 at entry');
    expect(russianChart(c, 1)).toContain('fill="url(#guess)"');
    expect(russianChart(c, 1)).not.toContain('2,010 fit');
    let previous = 2150;
    for (let i = 1; i <= 12; i++) {
      c.baggage!.supplies = 115;
      win(c);
      expect(c.history.at(-1)!.column!.ready).toBe(rolls(c).ready);
      expect(validate(c)).toBe(true);
      if (i === 12) break;
      expect(ordered(c)).toBe(true);
      expect(nextDay(c, choice('forced', 'stores'))).toBe(true);
      const current = rolls(c);
      expect(c.roster.length).toBe(2150);
      expect(current.survivors).toBeLessThan(previous);
      previous = current.survivors;
      const log = strengthLog(c);
      expect(log[i].width / log[0].width).toBeCloseTo(current.ready / 2150);
      expect(log[i].ready).toBe(current.ready);
      expect(lastLeg(c)?.temperature).toBe(degrees[i]);
      expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    }
    expect(c.status).toBe('victory');
    expect(ordered(c)).toBe(false);
    expect(strengthLog(c).every((x) => x.known)).toBe(true);
    const art = russianChart(c, 12, false);
    expect(art).toContain('After crossing');
    expect(art).not.toContain('data-action=');
    const record = strengthAccount(c);
    expect(record.complete).toBe(true);
    expect(record.fit).toBe(rolls(c).ready);
    expect(record.field + record.road + record.missing + record.living!).toBe(2150);
    expect(record.missing).toBe(c.roster.filter((m) => m.struck === 'desertion').length);
    const print = campaignPrint(c);
    expect(print).toContain('After crossing');
    expect(print).not.toContain('data-action=');
    expect(print).not.toContain('url(#guess)');
    expect(russianReturn(c, 9)).toContain('Road to Krasny');
    const m = issuePlan(c);
    expect(m.dead + m.wounded + m.personnel + c.roster.filter((s) => s.struck === 'desertion').length).toBe(
      2150,
    );
    expect(nextDay(c)).toBe(true);
    expect(closing(c)).toBe(false);
    expect(validate(c)).toBe(true);
  }, 30000);
});
describe('Orders for the next halt', () => {
  it('charges only confirmed orders and keeps the after-action prediction exact', () => {
    const c = russia();
    for (const m of c.roster.slice(4, 104)) m.returnDay = 3;
    win(c);
    const o = choice('rest', 'patients', true);
    const before = JSON.stringify(c);
    const p = prediction(c, o),
      cash = c.baggage!.supplies;
    expect(JSON.stringify(c)).toBe(before);
    expect(p.abandoned).toBe(0);
    expect(prediction(c, choice('forced', 'stores')).abandoned).toBeGreaterThan(0);
    expect(nextDay(c, o)).toBe(true);
    expect(nextDay(c, o)).toBe(false);
    const r = lastLeg(c)!;
    expect(c.baggage!.supplies).toBe(cash + p.supplies);
    expect(c.column!.winter).toBe(1);
    expect(r.died).toBe(p.lost + p.abandoned);
    expect(r.left).toBe(p.left);
    expect(r.sick).toBe(p.ill);
    expect(r.ready).toBe(p.ready - p.left - p.lost - p.ill + r.recovered);
    expect(r.survivors).toBe(p.survivors - r.died - r.left);
    expect(r.recovered).toBeGreaterThan(30);
    expect(fieldPace(c)).toBeGreaterThan(1);
    expect(fieldMorale(c)).toBeGreaterThan(0);
    expect(validate(c)).toBe(true);
  });
  it('offers an emergency march even with no supplies left', () => {
    const c = win(russia());
    c.baggage!.supplies = 0;
    const saved = structuredClone(c);
    expect(nextDay(c, choice('rest', 'relief'))).toBe(false);
    expect(nextDay(c, choice('steady', 'patients'))).toBe(false);
    expect(nextDay(c, choice('steady', 'balanced', true))).toBe(false);
    expect(c).toEqual(saved);
    expect(prediction(c).shortage).toBeGreaterThan(0);
    expect(arrivalPreview(c, choice('rest', 'relief'))).toBeUndefined();
    const forced = choice('forced', 'stores');
    expect(nextDay(c, forced)).toBe(true);
    expect(fieldMorale(c)).toBeLessThan(0);
    expect(fieldPace(c)).toBeLessThan(1);
    expect(c.baggage!.supplies).toBeGreaterThan(0);
    expect(validate(c)).toBe(true);
  });
  it('protects against frost, makes rest meaningful and recognises relief', () => {
    const c = russia();
    c.night = 11;
    const old = prediction(c);
    expect(old.temp).toBe(-27);
    for (const i of [1, 2, 3]) {
      expect(winterIssue(c)).toBe(true);
      expect(c.column!.winter).toBe(i);
    }
    expect(winterIssue(c)).toBe(false);
    const warm = prediction(c);
    expect(warm.lost).toBeLessThan(old.lost * 0.31);
    expect(warm.ill).toBeLessThan(old.ill);
    expect(prediction(c, choice('rest', 'relief')).goodwill).toBe(warm.goodwill + 6);
    expect(prediction(c, choice('rest', 'relief')).left).toBeLessThan(warm.left);
    expect(prediction(c, choice('forced', 'stores')).ill).toBeGreaterThan(warm.ill);
  });
  it('uses the current camp roll, only actual recruits, and leaves gaps for old records', () => {
    const c = west();
    const entered = rolls(c).survivors;
    expect(campaignAccount(c, 0)).toMatchObject({ entry: entered, joined: 0, fit: entered });
    win(c);
    expect(nextDay(c)).toBe(true);
    const n = c.roster.length;
    expect(c.history[0].column!.next!.added).toBeGreaterThan(0);
    expect(campaignAccount(c, 0).joined).toBe(0);
    c.stores = 300;
    expect(recruit(c, 0, 4)).toBe(4);
    expect(c.roster).toHaveLength(n + 4);
    expect(campaignAccount(c, 0)).toMatchObject({ entry: entered, joined: 4, fit: rolls(c).ready });
    expect(campaignAccount(c, 0, false).joined).toBe(0);
    expect(campaignAccount(c, 1).complete).toBe(false);
    expect(archiveIndex(c, -1, true)).not.toContain('data-action="plate"');
    delete c.history[0].column;
    expect(campaignAccount(c, 0)).toMatchObject({ complete: false, joined: undefined });
    expect(archiveIndex(c, 0, true)).not.toContain('archive-tally');
  });
  it('keeps the journal and chart in agreement during the march and freezes both at the Berezina', () => {
    const c = west(),
      index = chapters.findIndex((ch) => ch.key === 'russia');
    c.night = russianStart + 1;
    c.history.length = russianStart;
    const verify = () => {
      const a = campaignAccount(c, index);
      const q = strengthAccount(c);
      expect(a).toMatchObject({
        complete: true,
        entry: q.first.survivors,
        joined: 0,
        killed: q.field,
        died: q.road,
        missing: q.missing,
        fit: q.fit,
        exit: q.living,
      });
      expect(a.killed + a.died + a.missing + a.exit!).toBe(a.entry);
      const names = openingRoll(c, index)!;
      expect(names.entry).toBe(a.entry);
      expect(names.counts).toEqual({ survived: a.exit, battle: a.killed, road: a.died, missing: a.missing });
      const companies = companyMarches(c);
      for (const key of ['field', 'road', 'missing', 'fit'] as const)
        expect(companies.reduce((total, row) => total + row[key], 0)).toBe(q[key]);
      expect(companies[0].posts.length).toBe(q.last!.i + 1);
    };
    for (let day = 1; day <= 12; day++) {
      verify();
      win(c);
      verify();
      expect(nextDay(c)).toBe(true);
    }
    const byCompany = companyMarches(c);
    const closing = campaignAccount(c, index);
    verify();
    expect(closing.live).toBeUndefined();
    expect(closing.reports).toHaveLength(12);
    expect(closing.missing).toBeGreaterThan(0);
    expect(archiveIndex(c, index, true)).toContain('data-action="plate"');
    c.stores = 1000;
    expect(recruit(c, 0, 4)).toBeGreaterThan(0);
    expect(campaignAccount(c, index)).toEqual(closing);
    expect(companyMarches(c)).toEqual(byCompany);
    const saxony = openingRoll(c, index + 1)!;
    expect(saxony.entry).toBe(c.history.at(-1)!.column!.next!.survivors);
    expect(saxony.list.every(({ man }) => man.joined < c.night)).toBe(true);
    const battle = new Battle(c);
    expect(battle.begin()).toBe(true);
    const veteran = saxony.list.find(({ man }) => man.returnDay <= c.night)!.man;
    battle.lost.push(veteran.id);
    battle['finish'](true);
    expect(outcome(veteran, c.night)).toBe('battle');
    expect(openingRoll(c, index)?.counts.survived).toBe(closing.exit);
    expect(openingRoll(c, index + 1)?.counts.battle).toBe(1);
    expect(campaignAccount(c, index + 1)).toMatchObject({
      entry: saxony.entry,
      killed: 1,
      joined: 4,
    });
  });
  it('keeps the first army distinct from field recruits and finds soldiers by name, number or home', () => {
    const c = west();
    expect(openingRoll(c, 13)).toBeUndefined();
    const size = rolls(c).survivors;
    win(c);
    const m = c.roster[0];
    const later = addMan(c, 1);
    c.roster.reverse();
    const book = openingRoll(c)!;
    expect(book.entry).toBe(size);
    expect(book.list.some((row) => row.man === later)).toBe(false);
    expect(book.list.find((row) => row.man === m)?.fate).toBe('survived');
    m.name = 'Jean-François Lœuf';
    m.home = 'Évreux';
    for (const q of ['Jeanfrancois', 'Loeuf', String(m.id), 'EVREUX'])
      expect(rollSearch(m, searchKey(q))).toBe(true);
    expect(rollSearch(m, searchKey('zéro'))).toBe(false);
    delete c.history[0].column;
    expect(openingRoll(c)).toBeUndefined();
  });
  it('opens a distinct law for every theatre, closes drafts in Russia and reopens in Saxony', () => {
    const c = west();
    expect(rolls(c).ready).toBe(783);
    expect(chapters).toHaveLength(18);
    for (const chapter of chapters) expect(rule(c, chapter.fields[0].id + 1)).toBe(charters[chapter.key]);
    expect(new Set(chapters.map((f) => charters[f.key].name)).size).toBe(18);
    c.night = russianStart;
    expect(allowance(c)).toBeGreaterThan(0);
    expect(prediction(c).levy).toBe(0);
    for (let i = 1; i <= 12; i++) {
      c.night = russianStart + i;
      expect(closing(c)).toBe(true);
      expect(allowance(c)).toBe(0);
      expect(conscript(c)).toBe(false);
      expect(prediction(c).levy > 0).toBe(i === 12);
    }
    c.night++;
    expect(rule(c)).toEqual(charters.saxony);
    expect(closing(c)).toBe(false);
  });
  it('draws regulars first, then lower-morale conscripts, once per halt', () => {
    const c = west();
    c.column!.replacements = 2;
    for (const m of c.roster.slice(20, 30)) m.fallen = 1;
    expect(conscript(c)).toBe(true);
    expect(conscript(c)).toBe(false);
    expect(allowance(c)).toBe(98);
    expect(recruit(c, 0, 5)).toBe(5);
    expect(c.roster.slice(-5).map((m) => m.morale <= 45)).toEqual([false, false, true, true, true]);
    expect(validate(c)).toBe(true);
    const b = new Battle(c);
    b.begin();
    expect(winterIssue(c)).toBe(false);
    b['finish'](true);
    expect(nextDay(c, standardMarch())).toBe(true);
    expect(c.column!.draftees).toBeUndefined();
    expect(validate(c)).toBe(true);
  });
  it('rejects inconsistent leg records, tainted rolls and invalid winter grades', () => {
    const c = win(russia());
    expect(nextDay(c)).toBe(true);
    expect(validate(c)).toBe(true);
    const l = lastLeg(c)!;
    l.ready = l.survivors + 1;
    expect(validate(c)).toBe(false);
    l.ready = rolls(c).ready;
    c.column!.winter = 4;
    expect(validate(c)).toBe(false);
    c.column!.winter = 0;
    const m = c.roster.find((x) => !x.fallen)!;
    m.struck = 'desertion';
    expect(validate(c)).toBe(false);
  });
});

describe('Russian strength returns', () => {
  it('forecasts the actual roll for each load and pace, including black fever and a damaged hospital', () => {
    const base = russia();
    base.baggage!.isolation = 2;
    for (const [i, m] of base.roster.slice(42, 204).entries()) {
      m.returnDay = (i % 3) + 2;
      if (i % 6 === 2) m.curse = true;
    }
    win(base);
    for (const load of ['patients', 'balanced', 'stores', 'relief'] as const)
      for (const pace of ['steady', 'forced', 'rest'] as const) {
        const c = structuredClone(base);
        if (load === 'stores') c.baggage!.condition.ward = 0;
        const orders = choice(pace, load, true),
          before = JSON.stringify(c);
        const forecast = arrivalPreview(c, orders);
        expect(forecast).toBeDefined();
        const next = strengthLog(c, forecast!.ready)[1];
        expect(next).toMatchObject({ known: false, ready: undefined, forecast: forecast!.ready });
        const mark = '≈' + forecast!.ready.toLocaleString('en-US') + ' fit';
        expect(russianChart(c, 2, false, forecast!.ready)).toContain(mark);
        expect(russianChart(c, 2)).not.toContain(mark);
        expect(JSON.stringify(c)).toBe(before);
        expect(nextDay(c, orders)).toBe(true);
        expect(lastLeg(c)).toEqual(forecast);
        expect(strengthLog(c)[1]).toMatchObject({ known: true, width: next.width, ready: next.forecast });
        expect(strengthAccount(c).last?.ready).toBe(forecast!.ready);
        expect(validate(c)).toBe(true);
      }
  });
  it('uses a single scale for a small first muster followed by a large recovery', () => {
    const c = russia();
    for (const m of c.roster.slice(130)) m.returnDay = 2;
    win(c);
    expect(nextDay(c)).toBe(true);
    const rows = strengthLog(c);
    expect(rows[1].ready).toBeGreaterThan(1800);
    expect(rows[1].width).toBeCloseTo(84);
    expect(rows[0].width / rows[1].width).toBeCloseTo(130 / rows[1].ready!);
    expect(rows.every((r) => r.width <= 84)).toBe(true);
  });
  it('escapes custom names in the print and leaves old numbers unknown', () => {
    const c = win(russia());
    c.name = 'A&B <text>Test</text>';
    expect(nextDay(c)).toBe(true);
    delete c.history[0].column;
    expect(strengthAccount(c).complete).toBe(false);
    const plate = campaignPrint(c);
    expect(plate).toContain('A&amp;B &lt;text&gt;Test&lt;/text&gt;');
    expect(plate).not.toContain('<text>Test');
    expect(plate).not.toContain('died on the march');
    expect(russianReturn(c, 1)).toContain('Travel details were not recorded');
  });
});

it('can raise whole companies in spare billets even with an empty replacement pool', () => {
  const c = west();
  c.stores = 5000;
  c.column!.replacements = 0;
  c.baggage!.rank.billets = 30;
  const b = new Battle(c);
  const before = c.companies.length;
  expect(freePlaces(c)).toBe(0);
  for (let i = before; i < 20; i++) expect(b.hire(0, 'six')).toBe(i);
  expect(b.hire(0, 'reinforce')).toBe(-1);
  expect(c.column!.replacements).toBe(0);
  expect(validate(structuredClone(c))).toBe(true);
});

it('prices a smaller company to fit the remaining spaces and retains its roster', () => {
  const c = newGrand(42);
  c.stores = 5000;
  const b = new Battle(c);
  const first = companyOffer(c, 'line');
  expect(b.hire(0, 'line')).toBe(9);
  expect(openBillets(c)).toBe(57);
  const before = c.stores;
  expect(b.hire(0, 'line')).toBe(10);
  expect(before - c.stores).toBe(Math.ceil(first.cost * 57 / 120));
  expect(b.squads[10].men).toHaveLength(57);
  expect(openBillets(c)).toBe(0);
  expect(b.hire(0, 'line')).toBe(-1);
  const saved = JSON.parse(JSON.stringify(c));
  expect(validate(saved)).toBe(true);
  expect(new Battle(saved).squads[10].men).toHaveLength(57);
});
