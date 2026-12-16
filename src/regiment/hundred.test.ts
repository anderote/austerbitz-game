// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { Battle, STEP } from './battle';
import { waterloo } from './scenarios';
import { guardAction } from './returns';
import { Session, grandName, countryName } from './state';
import {
  arrivalPreview,
  canWithdraw,
  newExpedition,
  newMarch,
  nextDay,
  slots,
  validate,
  withdrawToLoire,
  type Campaign,
} from './regiment';
import { canEnter, campaignLength, stageAt, stageOf } from './road';
import { allFields, paris } from './career';
import { continental, countryRoute, itinerary, outcome, waterlooDay } from './itinerary';
import { volumes } from './war-eras';
import { guardRoll, openingRoll } from './opening-roll';
import { presentOn, rollWithGuard } from './guard';
import { campaignAccount } from './campaign-journal';
import { atlasSurvey } from './survey';
import { standardMarch } from './column';
import { service } from './growth';

function finish(c: Campaign, won = true) {
  const battle = new Battle(c);
  expect(battle.begin()).toBe(true);
  battle['finish'](won);
  return battle;
}
function start() {
  const c = newExpedition(1815, 'regular', true, 'belgium');
  for (let i = 1; i < 6; i++) {
    finish(c);
    expect(nextDay(c)).toBe(true);
  }
  expect(stageOf(c)?.name).toBe('Waterloo');
  return c;
}
describe('Grand Campaign and Hundred Days', () => {
  it('keeps stable map numbers, inserts postings in order and retains the old save calendar', () => {
    const early = newMarch(1815, 'regular', true);
    const c = newMarch(1815, 'regular', true, 'europe');
    expect(campaignLength(early)).toBe(144);
    expect(stageAt(105, early).name).toBe('Borodino');
    expect(stageAt(144, early).name).toContain('Loire');
    expect(waterlooDay(early)).toBe(0);
    expect(campaignLength(c)).toBe(180);
    expect(continental.chapters.length).toBe(24);
    expect(volumes(continental.chapters).map((a) => [a.first, a.last])).toEqual([
      [1, 65],
      [66, 129],
      [130, 173],
      [174, 180],
    ]);
    expect(new Set(continental.fields.map((f) => f.mapId)).size).toBe(180);
    expect(stageAt(141, c).name).toBe('Borodino');
    expect(waterlooDay(c)).toBe(179);
    expect(stageAt(179, c).name).toBe('Waterloo');
    expect(allFields.length).toBe(181);
    expect(atlasSurvey(180, true).stage.field?.id).toBe(paris.id);
    expect(atlasSurvey(180).stage.name).toContain('Loire');
    expect(countryRoute('#country-russia')).toBeUndefined();
    expect(countryRoute('#country-europe')).toBeUndefined();
    expect(countryRoute('#country-constructor')).toBeUndefined();
    for (const ch of continental.chapters.filter((ch) => ch.key !== 'russia')) {
      const key = countryRoute('#country-' + ch.key);
      expect(key).toBe(ch.key);
      const solo = newExpedition(42, 'regular', true, key);
      expect(validate(solo), ch.name).toBe(true);
      expect(campaignLength(solo)).toBe(ch.fields.length);
      expect(stageOf(solo)?.name).toBe(ch.fields[0].name);
      expect(itinerary(solo).fields.at(-1)?.mapId).toBe(ch.fields.at(-1)?.mapId);
    }
  });
  it('returns the same veterans, preserves the credit of their parent companies and excludes them from Russia', () => {
    const c = newExpedition(1792, 'regular', true, 'europe');
    for (const m of c.roster) {
      m.served = 63;
      m.xp = 264;
      m.wounds = 2;
      m.kills = m.id % 5;
    }
    c.night = 65;
    finish(c);
    const source = JSON.stringify(c);
    const preview = arrivalPreview(c, standardMarch())!;
    expect(preview.guard).toBe(-96);
    expect(JSON.stringify(c)).toBe(source);
    const before = service(c, 0);
    expect(nextDay(c)).toBe(true);
    expect(c.history.at(-1)!.column!.next).toEqual(preview);
    const a = c.guard!;
    expect(a.away).toHaveLength(96);
    expect(c.roster.length + 96).toBe(rollWithGuard(c).length);
    expect(service(c, 0)).toBe(before);
    expect(guardRoll(c)?.list).toHaveLength(96);
    const soldiers = structuredClone(a.away);
    const ids = new Set(soldiers.map((m) => m.id));
    expect(presentOn(c, 1).filter((m) => ids.has(m.id))).toHaveLength(96);
    c.night = 173;
    finish(c);
    const previous = JSON.stringify(c);
    const arriving = arrivalPreview(c, standardMarch())!;
    expect(arriving.guard).toBe(96);
    expect(JSON.stringify(c)).toBe(previous);
    expect(nextDay(c)).toBe(true);
    expect(a.away).toHaveLength(0);
    expect(a.returnDay).toBe(174);
    expect(slots(c)).toBe(52);
    expect(a.groups.map((g) => c.companies[g.to!].arm)).toEqual(['grenadier', 'light']);
    expect(c.history.at(-1)!.column!.next).toEqual(arriving);
    expect(presentOn(c, 141).some((m) => ids.has(m.id))).toBe(false);
    expect(service(c, 0)).toBe(before);
    expect(guardRoll(c)?.counts.survived).toBe(96);
    for (const original of soldiers) {
      const rows = c.roster.filter((m) => m.id === original.id);
      expect(rows).toHaveLength(1);
      const [m] = rows;
      expect([m.name, m.xp, m.wounds, m.served, m.kills, m.personal?.medals]).toEqual([
        original.name,
        original.xp,
        original.wounds,
        original.served,
        original.kills,
        original.personal?.medals,
      ]);
      expect(m.company).toBe(a.groups.find((g) => g.from === original.company)?.to);
      expect(m.deeds.at(-1)).toContain('Hundred Days');
    }
  });
  it('opens Paris on a real victory, grants honours once and saves the Paris route', () => {
    const c = start();
    const fight = finish(c);
    expect(fight.report?.glory).toBeGreaterThanOrEqual(12);
    expect(fight.report?.stores).toBeGreaterThanOrEqual(181);
    expect(c.companies.some((co) => co.honours.includes('Waterloo · Empire restored'))).toBe(true);
    expect(outcome(c)).toBe('empire');
    expect(withdrawToLoire(c)).toBe(false);
    expect(validate(c)).toBe(true);
    expect(nextDay(c)).toBe(true);
    expect(stageOf(c)?.field).toBe(paris);
    expect(campaignAccount(c, -1).reports.length).toBe(6);
    expect(openingRoll(c)?.start).toBe('Charleroi');
    const replay = structuredClone(c);
    replay.route!.replay = { day: 6, trial: 'standard' };
    const result = finish(replay);
    expect(result.report?.glory).toBeLessThan(12);
    expect(outcome(c)).toBe('empire');
    finish(c);
    expect(c.status).toBe('victory');
    expect(validate(c)).toBe(true);
    expect(stageOf(JSON.parse(JSON.stringify(c)))?.name).toBe(paris.name);
    expect(nextDay(c)).toBe(false);
  });
  it('allows an explicit withdrawal without turning the defeat into a win or granting replay rewards', () => {
    const c = start();
    const battle = new Battle(c);
    expect(battle.begin()).toBe(true);
    expect(battle.withdraw()).toBe(true);
    expect(canWithdraw(c)).toBe(true);
    expect(c.status).toBe('defeat');
    expect(nextDay(c)).toBe(false);
    expect(withdrawToLoire(c)).toBe(true);
    expect(withdrawToLoire(c)).toBe(false);
    expect(outcome(c)).toBe('loire');
    expect(c.history[5].won).toBe(false);
    expect(c.history[5].glory).toBe(0);
    expect(c.route!.scores['6-regular']).toBeUndefined();
    expect(canEnter(c, 6, 'regular', 'standard')).toBe(false);
    expect(stageOf(c)?.name).toContain('Loire');
    expect(validate(c)).toBe(true);
    finish(c);
    expect(c.status).toBe('victory');
    expect(validate(c)).toBe(true);
    expect(outcome(JSON.parse(JSON.stringify(c)))).toBe('loire');
  });
});

describe('Napoleon’s Imperial Guard order', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('commits at most once, only rallies after marching and saves who reached each sector', () => {
    for (const sector of [0, 1, 2]) {
      const c = waterloo();
      const g = new Session(c);
      const b = g.b,
        guard = b.orders!.imperial!;
      expect(guard.send(sector)).toBeUndefined();
      expect(b.orders!.pick(sector)).toBe(true);
      b.begin();
      expect(guard.send(-1)).toBeUndefined();
      expect(guard.send(3)).toBeUndefined();
      expect(guard.send(sector)).toEqual([24, 25]);
      expect(guard.send(0)).toBeUndefined();
      expect(guard.state).toBe('moving');
      expect(guard.report?.rallied).toBeUndefined();
      for (let i = 0; i < 360 && guard.state === 'moving'; i++) {
        b.step(STEP * 4);
        b.effects.length = 0;
      }
      expect(guard.state).toBe('held');
      expect(guard.report!.arrived).toBeGreaterThanOrEqual(guard.goal);
      expect(guard.report!.rallied).toBeGreaterThan(0);
      expect(b.squads.some((s) => s.surge > 9)).toBe(true);
      expect(guard.send(2)).toBeUndefined();
      b.withdraw();
      expect(validate(c)).toBe(true);
      expect(guardAction(g, c.history.at(-1)!)).toContain('rallied formations');
      const result = c.history.at(-1)!.orders!.imperial!;
      expect(result.sector).toBe(sector);
      expect(c.guard!.groups.some((k) => k.ids.includes(result.leader!))).toBe(true);
      result.sector = 4;
      expect(validate(c)).toBe(false);
    }
  }, 15000);
  it('does not use replacements to count the Guard, or spend the order without a route', () => {
    const c = waterloo(),
      b = new Battle(c),
      guard = b.orders!.imperial!;
    b.begin();
    for (const s of b.squads.slice(-2)) s.routing = 4;
    expect(guard.state).toBe('absent');
    expect(guard.send(1)).toBeUndefined();
    b.squads[24].routing = 0;
    const before = b.moveGroup;
    b.moveGroup = () => 0;
    expect(guard.send(0)).toBeUndefined();
    expect(guard.state).toBe('ready');
    b.moveGroup = before;
    expect(guard.send(0)).toEqual([24]);
    expect(guard.goal).toBe(24);
    for (const p of b.squads[24].men.slice(0, 25)) p.hp = 0;
    const standIn = b.squads[2].men.slice(0, 40);
    for (const p of standIn) Object.assign(p, guard.at);
    b.squads[24].men.push(...standIn);
    guard.update();
    expect(guard.state).toBe('lost');
    expect(guard.report?.rallied).toBeUndefined();
    expect(guard.send(1)).toBeUndefined();
  });
  it('keeps Waterloo practice and the campaign in separate armies', () => {
    const storage = new Map([
      [grandName, 'grand-progress'],
      [countryName('belgium'), 'country-progress'],
    ]);
    const setItem = vi.fn((key: string, value: string) => storage.set(key, value));
    vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null, setItem });
    const g = new Session(waterloo());
    const old = localStorage.getItem(grandName);
    const other = localStorage.getItem(countryName('belgium'));
    g.saveDeployment();
    g.b.begin();
    g.b['finish'](true);
    g.save();
    expect(setItem).not.toHaveBeenCalled();
    expect(localStorage.getItem(grandName)).toBe(old);
    expect(localStorage.getItem(countryName('belgium'))).toBe(other);
    const fresh = waterloo();
    expect(fresh.history.length).toBe(5);
    expect(fresh.guard?.away.length).toBe(0);
    expect(g.c.history.length).toBe(6);
    expect(outcome(fresh)).toBeUndefined();
    expect(new Battle(newExpedition(1, 'regular', true, 'belgium')).orders?.imperial).toBeUndefined();
  });
});
