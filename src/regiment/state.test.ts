import { inflateSync } from 'node:zlib';
import { openingCue, pieces, programme } from './music';
import { dispatches } from './career';
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Battle } from './battle';
import { lastCrossing } from './scenarios';
import { newGrand, newMarch, newCampaign, nextDay, validate, addMan } from './regiment';
import {
  grandCheckpoint,
  grandName,
  marchName,
  Session,
  checkpointName,
  defaults,
  load,
  prefsName,
  saveName,
  settings,
  store,
} from './state';

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  document.body.innerHTML = '<div id="notice"></div>';
});
afterEach(() => {
  vi.unstubAllGlobals();
});
describe('Quick siege', () => {
  it('starts with service records from six nights and fresh fortifications every time', () => {
    const g = new Session(lastCrossing());
    expect(g.b.fit).toBe(192);
    expect(g.b.plan.total).toBe(1187);
    expect(g.c.history).toHaveLength(6);
    expect(g.c.history.every((n) => n.won)).toBe(true);
    expect(g.c.roster.some((m) => m.xp >= 60)).toBe(true);
    expect(g.c.works.filter((w) => w.kind === 'redoubt')).toHaveLength(2);
    const gate = g.c.works.find((w) => w.kind === 'gate')!;
    gate.life = 0;
    expect(lastCrossing().works.find((w) => w.kind === 'gate')!.life).toBe(gate.max);
  });
  it('does not even try to repair an unreadable campaign when launched from a direct link', () => {
    localStorage.setItem(saveName, 'broken');
    localStorage.setItem(checkpointName, 'prior dusk');
    const g = new Session(lastCrossing());
    g.saveDeployment();
    g.prefs.music = false;
    g.savePreferences();
    expect(g.checkpoint).toEqual(g.c);
    expect(g.checkpoint).not.toBe(g.c);
    expect(localStorage.getItem(saveName)).toBe('broken');
    expect(localStorage.getItem(checkpointName)).toBe('prior dusk');
    expect(localStorage.getItem(prefsName)).toBeNull();
  });
  it('can suspend and resume the current camp and hotkeys without local storage', () => {
    vi.stubGlobal('localStorage', undefined);
    const g = new Session();
    const camp = g.c,
      battle = g.b;
    g.groups.set(7, [3, 4]);
    g.selected = [2, 3, 4];
    g.prefs.speed = 3;
    expect(g.enterSiege(lastCrossing())).toBe(true);
    expect(g.b).not.toBe(battle);
    expect(g.groups.size).toBe(0);
    g.saveDeployment();
    g.b.begin();
    g.b.step(10);
    expect(g.leaveSiege()).toBe(true);
    expect(g.b).toBe(battle);
    expect(g.c).toBe(camp);
    expect(g.fighting).toBe(false);
    expect(g.prefs.speed).toBe(3);
    expect(g.groups.get(7)).toEqual([3, 4]);
    expect(g.selected).toEqual([2, 3, 4]);
    expect(g.checkpoint).toBeUndefined();
    g.b.begin();
    expect(g.enterSiege(lastCrossing())).toBe(false);
  });
});
describe('Campaign continuity', () => {
  it('leaves other modes untouched and keeps the last deployment while a battle is in progress', () => {
    const legacy = 'other.campaign';
    localStorage.setItem(legacy, 'preserve');
    const g = new Session();
    g.save();
    const initial = load();
    expect(initial).toBeDefined();
    expect(g.b.begin()).toBe(true);
    g.b.soundRally();
    g.b.step(12);
    g.save();
    expect(load()).toEqual(initial);
    expect(new Session().b.state).toBe('deploy');
    expect(localStorage.getItem(legacy)).toBe('preserve');
  });
  it('only offers the matching campaign checkpoint on reloading a defeat', () => {
    const c = newCampaign(415, 'guard');
    c.roster = c.roster.slice(0, 4);
    const dusk = structuredClone(c);
    const b = new Battle(c);
    b.begin();
    b.step(100);
    expect(c.status).toBe('defeat');
    expect(validate(c)).toBe(true);
    store(saveName, c);
    store(checkpointName, newCampaign(89));
    expect(new Session().checkpoint).toBeUndefined();
    store(checkpointName, dusk);
    const resumed = new Session();
    expect(resumed.checkpoint).toEqual(dusk);
    expect(resumed.panel).toBe('report');
  });
  it('starts over without archiving a broken save and validates preferences', () => {
    localStorage.setItem(saveName, '{"version":1,"roster":');
    localStorage.setItem(prefsName, '{"speed":0,"quality":"bad","sound":false,"music":21}');
    const g = new Session();
    g.save();
    expect(localStorage.getItem('austerblitz.regiment.1.unreadable')).toBeNull();
    expect(load()?.roster).toHaveLength(240);
    expect(settings()).toEqual({ ...defaults, sound: false });
  });
});

describe('Campaign orchestra', () => {
  it('restores the last piece in the programme, rejects out-of-range selections and keeps the full runtime', () => {
    store(prefsName, { piece: pieces.length - 1 });
    expect(settings().piece).toBe(pieces.length - 1);
    store(prefsName, { piece: pieces.length });
    expect(settings().piece).toBe(-1);
    expect(programme.time).toBe('41:08');
    expect(pieces).toHaveLength(30);
    expect(pieces[10].title).toBe('Au bivouac');
    expect(new Set(pieces.map((p) => p.source)).size).toBe(pieces.length);
  });
  it('changes the opening at camp and on the relevant fields', () => {
    const name = (title: string, camp = false) => {
      const field = dispatches.find((f) => f.name === title)!;
      return pieces[openingCue(field.id + 1, field, camp)].title;
    };
    expect(name('Valmy')).toBe('La Marseillaise');
    expect(name('Marengo')).toBe('Marche de Marengo');
    expect(name('The Pyramids')).toBe('Les sables de Rosette');
    expect(name('Borodino')).toBe('Veillée de Borodino');
    expect(name('Borodino', true)).toBe('Au bivouac');
    expect(name('Jemappes')).toBe('Veillons au salut de l’Empire');
    expect(name('Acre')).toBe('Partant pour la Syrie');
    expect(new Set(dispatches.map((f) => name(f.name, true))).size).toBeGreaterThanOrEqual(5);
  });
});

describe('Long service', () => {
  it('keeps a single active save per campaign and retries from the current deployment', () => {
    const old = newCampaign(24),
      march = newMarch(73),
      army = newGrand(5);
    expect(store(saveName, old) && store(marchName, march) && store(grandName, army)).toBe(true);
    const s = new Session(undefined, true, true);
    expect(s.c.seed).toBe(5);
    s.c.companies[0].name = 'Les héros du Rhin';
    s.saveDeployment();
    s.b['finish'](false);
    s.save();
    const g = new Session(undefined, true, true);
    expect(s.c.status).toBe('defeat');
    expect(s.checkpoint?.companies[0].name).toBe('Les héros du Rhin');
    expect(g.c.status).toBe('camp');
    expect(g.c.companies[0].name).toBe('Les héros du Rhin');
    expect(g.checkpoint).toBeUndefined();
    g.saveDeployment();
    g.b['finish'](true);
    g.save();
    expect(new Session(undefined, true, true).c.status).toBe('dawn');
    expect(load(marchName)?.seed).toBe(73);
    expect(load(saveName)?.seed).toBe(24);
    expect(localStorage.getItem(grandCheckpoint)).toBeNull();
    expect(localStorage.getItem(grandName)?.startsWith('roll1:')).toBe(true);
  });
  it('allows revisiting a completed field without re-enlisting, double pay or replay damage', () => {
    const s = new Session(undefined, true, true),
      c = s.c;
    s.b['finish'](true);
    nextDay(c);
    s.refresh();
    s.pointTo(1);
    const gold = c.stores,
      veteran = c.roster[3];
    expect(s.deployStage()).toBe(true);
    expect(s.replay?.day).toBe(1);
    s.c.roster[3].fallen = 1;
    s.b['finish'](true);
    s.creditTrial();
    s.leaveSiege();
    expect(s.c).toBe(c);
    expect(s.c.stores).toBe(gold);
    expect(s.c.night).toBe(2);
    expect(s.c.roster[3]).toBe(veteran);
    expect(s.c.roster[3].fallen).toBe(0);
    expect(validate(c)).toBe(true);
  });
  it('keeps orders, recruits and amended service records in a single standard zlib stream', () => {
    const c = newGrand(93);
    const check = () => {
      expect(store(grandName, c)).toBe(true);
      const stream = localStorage.getItem(grandName)!;
      expect(stream.startsWith('roll1:')).toBe(true);
      // An independent decoder also checks the Adler-32 trailer.
      const decoded = JSON.parse(inflateSync(Buffer.from(stream.slice(6), 'base64')).toString());
      expect(decoded).toEqual(JSON.parse(JSON.stringify(c)));
      expect(load(grandName)?.companies[1].name).toBe(c.companies[1].name);
    };
    check();
    c.companies[1].name = 'Les Éclairs du Rhône';
    c.companies[1].order.x += 7.25;
    check();
    c.roster[5].deeds.push('Cité à l’ordre de l’armée');
    addMan(c, 1);
    check();
    const b = new Battle(c);
    b['finish'](true);
    check();
    c.history[0].record.push('Le pont est sauf');
    check();
  });
  it('preserves long rolls of fallen men alongside the living and their service records', () => {
    const c = newGrand(17);
    for (let i = 0; i < 17000; i++) {
      const m = addMan(c, i % 6);
      m.fallen = 1;
      m.kills = i % 23;
      m.deeds.push('Mentioned in dispatches · La Garde');
    }
    expect(validate(c)).toBe(true);
    expect(store(grandName, c)).toBe(true);
    expect(localStorage.getItem(grandName)!.length).toBeLessThan(1900000);
    const saved = load(grandName)!;
    expect(saved.roster.length).toBe(c.roster.length);
    expect(saved.roster.at(-1)).toEqual(c.roster.at(-1));
  }, 12000);
});

describe('Defeat and refit', () => {
  it('banks each attempt once, restores casualties and lets the player refit before a win', () => {
    const g = new Session();
    const original = structuredClone(g.c);
    const id = g.b.squads[1].men[0].man.id;
    const prior = original.roster.find(m => m.id === id)!;
    for (let attempt = 1; attempt <= 2; attempt++) {
      g.saveDeployment();
      const b = g.b;
      expect(b.begin()).toBe(true);
      const p = b.squads[1].men.find(q => q.man.id === id)!;
      for (let i = 0; i < 41; i++) {
        b['spawn']({ x: 0, z: -13, time: 0, goal: 0, kind: 'lost' });
        b['damageMob'](b.mobs.at(-1)!, 100, p);
      }
      if (attempt === 1) expect(b.trainCompany(1, 'rank')).toBe(true);
      b.lost.push(id);
      b['finish'](false);
      g.save();
      g.save();
      const loaded = load()!;
      expect(loaded.status).toBe('camp');
      expect(loaded.night).toBe(original.night);
      expect(loaded.history).toHaveLength(0);
      expect(loaded.stores).toBe(original.stores + 8 * attempt);
      expect(loaded.marks).toBe(attempt);
      expect(loaded.roster.find(m => m.id === id)).toMatchObject({
        xp: prior.xp + 82 * attempt, kills: prior.kills + 41 * attempt, fallen: 0, served: prior.served,
      });
      expect(loaded.companies[1].training?.points.rank).toBe(1);
      expect(loaded.works).toEqual(original.works);
      expect(g.retry()).toBe(true);
      g.refresh();
      expect(g.b.squads[1].merit).toBe(41 * attempt);
      expect(g.retry()).toBe(false);
    }
    expect(g.b.trainCompany(1, 'tempo')).toBe(true);
    g.saveDeployment();
    expect(g.b.begin()).toBe(true);
    g.b['finish'](true);
    g.save();
    const won = load()!;
    expect(won.history).toHaveLength(1);
    expect(won.stores).toBe(original.stores + 16 + g.b.report!.stores);
    expect(won.companies[1].training?.points.tempo).toBe(1);
  });

  it('banks recovered supplies and bounty marks in a compressed campaign save', () => {
    const g = new Session(undefined, true, true);
    g.c.baggage!.supplies = 40;
    g.saveDeployment();
    g.b.begin();
    g.b.duty!.supplies = 9;
    g.c.marks = 7;
    g.b['finish'](false);
    g.save();
    const loaded = load(grandName)!;
    expect(loaded.baggage!.supplies).toBe(49);
    expect(loaded.marks).toBe(7);
    expect(loaded.status).toBe('camp');
    expect(loaded.history).toHaveLength(0);
  });
});
