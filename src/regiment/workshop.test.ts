// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Battle } from './battle';
import { Session, customName, grandName, marchName, load } from './state';
import {
  workshopExample,
  readAlbum,
  validAlbum,
  writeSheet,
  readSheet,
  trialField,
  trialFieldKey,
  designKey,
  proofKey,
  manualKey,
  signature,
  makeCompany,
  sceneSheet,
  maxDesignBytes,
  MAX_FIELDS,
  MAX_BRUSH,
  type Album,
} from './workshop-data';
import { customArmy, checkBook, compileAlbum, compileField, lineUp } from './workshop-field';
import { initialCursor, place, update, act } from './workshop-edit';
import { ground, water, brook, arena, battlePlan, fieldIndex, wingPosts } from './world';
import { obstruction, wooded, country } from './geography';
import { charters, rule, closing, conscript, rolls } from './column';
import { grandBook, roadBook, stageOf, phase, customOffset, campaignLength } from './road';
import { nextDay, validate, enlist } from './regiment';

beforeEach(() => {
  for (const name of ['localStorage', 'sessionStorage']) {
    const entries = new Map<string, string>();
    vi.stubGlobal(name, {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
    });
  }
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('The campaign editor', () => {
  it('round trips the starting points and leaves the draft separate from the active run', () => {
    const a = workshopExample();
    for (const name of ['frost', 'desert', 'blank'] as const) {
      const book = workshopExample(name);
      expect(readAlbum(JSON.stringify(book))).toEqual(book);
      expect(checkBook(book)).toBeUndefined();
    }
    expect(writeSheet(manualKey, a)).toBe(true);
    a.fields[0].name = 'A new idea';
    expect(writeSheet(designKey, a)).toBe(true);
    expect(readSheet(designKey)).toEqual(a);
    expect(readSheet(manualKey)).toEqual(workshopExample());
  });
  it('rejects malformed imports and unsupported fields before use', () => {
    const mutations: ((a: Album) => void)[] = [
      (a) => a.units.pop(),
      (a) => (a.fields[0].name = '<i>town</i>'),
      (a) => (a.fields[0].marks[0].z = NaN),
      (a) => (a.units[0].kit.muskets = -1),
      (a) => (a.units[6].count = 300),
      (a) => (a.fields[0].waves[0].guns = 17),
      (a) => (a.fields[0].orders[0].wave = 99),
      (a) => (a.fields[0].river = 4),
      (a) => (a.fields[0].law = 'constructor'),
      (a) => Object.assign(a.fields[0], { irrelevant: [1, 2] }),
      (a) => Object.assign(a.units[0], { arm: '__proto__' }),
      (a) => (a.fields[0].positions[0].x = -1000),
      (a) => (a.fields[0].orders = []),
      (a) => (a.fields[0].marks = Array(129).fill(a.fields[0].marks[0])),
    ];
    for (const change of mutations) {
      const a = workshopExample();
      change(a);
      expect(readAlbum(JSON.stringify(a)), String(change)).toBeUndefined();
    }
    expect(readAlbum('{')).toBeUndefined();
    expect(readAlbum(' '.repeat(maxDesignBytes + 1))).toBeUndefined();
  });
  it('accepts a full 24-sheet export and deploys a 2,688-strong army', () => {
    const a = workshopExample();
    a.units = Array.from({ length: 24 }, (_, i) => ({ ...makeCompany('line', i), count: 112 }));
    a.supplies = 345;
    a.fields = Array.from({ length: MAX_FIELDS }, (_, i) => {
      const field = sceneSheet(24, i);
      field.w = 560;
      field.h = 318;
      field.marks = Array.from({ length: MAX_BRUSH }, (_, j) => ({
        kind: 'grove',
        x: (j % 16) * 24 - 181,
        z: -45 - Math.floor(j / 16) * 24,
        size: j % 3,
      }));
      return field;
    });
    const file = JSON.stringify(a, null, 2);
    expect(new TextEncoder().encode(file).length).toBeLessThan(maxDesignBytes);
    expect(signature(readAlbum(file)!)).toBe(signature(a));
    compileAlbum(a);
    const c = customArmy();
    expect(validate(c)).toBe(true);
    expect(rolls(c).ready).toBe(2688);
    expect(c.baggage?.rank.billets).toBe(14);
    expect(c.baggage?.rank.wagons).toBe(11);
    expect(campaignLength(c)).toBe(24);
    expect(new Set(c.companies.map((x) => x.order.x + ',' + x.order.z)).size).toBe(24);
  });
  it('edits terrain, party sites, positions and the order of march', () => {
    const a = workshopExample('blank'),
      t = initialCursor(),
      f = a.fields[0];
    update(a, t, 'river', '3');
    update(a, t, 'bridge-1', '6');
    const map = compileField(a, 0);
    expect(water(6, brook(6, map), map)).toBe(false);
    expect(water(14, brook(14, map), map)).toBe(true);
    const y = ground(71, -65, map);
    t.brush = 'hill';
    place(a, t, { x: 71, z: -65 }, -1, false);
    t.brush = 'lake';
    place(a, t, { x: 21, z: -55 }, -1, false);
    t.brush = 'grove';
    place(a, t, { x: -50, z: -35 }, -1, false);
    t.brush = 'wall';
    place(a, t, { x: 0, z: -42 }, -1, false);
    t.brush = 'village';
    place(a, t, { x: 66, z: -110 }, -1, false);
    compileField(a, 0);
    expect(ground(71, -65, map)).toBeGreaterThan(y);
    expect(country(map).lakes).toHaveLength(1);
    expect(country(map).features.filter((v) => v.kind === 'house')).toHaveLength(5);
    expect(wooded(-50, -35, map)).toBe(true);
    expect(obstruction(0, -42, map)?.kind).toBe('wall');
    t.tab = 'orders';
    place(a, t, { x: 0, z: -42 }, -1, false);
    expect(checkBook(a)?.message).toContain('Order 1');
    t.tab = 'ground';
    place(a, t, { x: 0, z: -42 }, -1, true);
    expect(checkBook(a)).toBeUndefined();
    t.tab = 'army';
    t.unit = 1;
    place(a, t, { ...f.positions[0] }, -1, false);
    expect(lineUp(a, 0)).toBeGreaterThan(0);
    expect(f.positions[1]).not.toEqual(f.positions[0]);
    act(a, t, 'clone-field');
    act(a, t, 'new-unit');
    expect(a.fields.every((p) => p.positions.length === 10)).toBe(true);
    act(a, t, 'up-field');
    act(a, t, 'remove-unit');
    expect(a.fields[1]).toBe(f);
    expect(a.units).toHaveLength(9);
    expect(validAlbum(a)).toBe(true);
  });
  it('uses the selected sheet in a trial and never commits the borrowed soldiers', () => {
    const a = workshopExample();
    const c = structuredClone(a);
    writeSheet(proofKey, c);
    sessionStorage.setItem(trialFieldKey, '2');
    expect(localStorage.getItem(proofKey)).toBeNull();
    const book = readSheet(proofKey)!;
    compileAlbum(book);
    const s = new Session(customArmy('regular', trialField(book)), true, true, true);
    expect(s.practice).toBe(true);
    expect(s.b.map).toBe(customOffset + 2);
    expect(wingPosts(s.b.map)).toEqual([-101, 101]);
    expect(arena(s.b.map).front).toBe(52 - c.fields[2].h);
    expect(phase(s.c)).toBe(5);
    expect(closing(s.c)).toBe(true);
    expect(s.c.works).toHaveLength(2);
    expect(s.b.plan.weather).toBe('Snowfall');
    s.saveDeployment();
    s.save();
    expect(localStorage.getItem(customName)).toBeNull();
    sessionStorage.setItem(trialFieldKey, '-1');
    expect(trialField(book)).toBe(0);
  });
  it('keeps the literal wave sizes, enemy side, flanks and chosen undead stage', () => {
    for (const terror of [0, 1, 3, 4]) {
      const a = workshopExample('blank'),
        f = a.fields[0];
      f.allies = 2;
      f.terror = terror;
      f.waves = [
        { men: 370, dead: 340, side: 2, delay: 13, guns: 5 },
        { men: 28, dead: 0, side: 0, delay: 10, guns: 1 },
      ];
      compileAlbum(a);
      const b = new Battle(customArmy());
      expect(b.plan.total).toBe(738);
      expect(b.plan.wings).toHaveLength(4);
      expect(b.plan.fronts).toEqual([2, 0]);
      expect(b.plan.guns).toEqual([5, 1]);
      expect(b.plan.hollow[0] > 0).toBe(terror >= 3);
      expect(b.begin()).toBe(true);
      expect(b['spawns']).toHaveLength(710);
      expect(b['spawns'].filter((v) => v.kind === 'marshal')).toHaveLength(terror === 4 ? 1 : 0);
      expect(b['spawns'].every((m) => m.z < arena(b.map).front)).toBe(true);
      b['sendWave']();
      expect(b['spawns']).toHaveLength(28);
      expect(b['spawns'].some((v) => v.kind === 'marshal')).toBe(false);
    }
  });
  it('carries a campaign through three missions, keeping uniforms, wounded and the correct law', () => {
    const a = workshopExample();
    a.livery = 'royal';
    a.units[0].kit.muskets = 3;
    a.units[0].veteran = 2;
    localStorage.setItem(grandName, 'unrelated-grand');
    localStorage.setItem(marchName, 'unrelated-russia');
    compileAlbum(a);
    const g = new Session(undefined, true, true, true);
    const c = g.c;
    expect(c.livery).toBe('royal');
    expect(c.companies[0].gear.muskets).toBe(3);
    expect(c.roster[0].xp).toBe(80);
    expect(rule(c)).toBe(charters.rhine);
    for (const [i, f] of a.fields.entries()) {
      expect(c.night).toBe(i + 1);
      expect(fieldIndex(c)).toBe(customOffset + i);
      expect(stageOf(c)?.name).toBe(f.name);
      expect(battlePlan(c).total).toBe(f.waves.reduce((n, w) => n + w.dead + w.men, 0));
      g.refresh();
      expect(g.b.orders?.marks[0]).toMatchObject({ x: f.orders[0].x, z: f.orders[0].z });
      if (i === 2) {
        expect(phase(c)).toBe(5);
        expect(conscript(c)).toBe(false);
        expect(enlist(c, 'line')).toBe(-1);
      }
      expect(g.b.begin()).toBe(true);
      g.b['finish'](true);
      if (i === 0) {
        c.roster[8].returnDay = 4;
        c.baggage!.condition.ward = 0;
      }
      g.save();
      expect(validate(c)).toBe(true);
      expect(load(customName)?.night).toBe(i + 1);
      expect(localStorage.getItem(customName)?.startsWith('roll1:')).toBe(true);
      if (i < 2) expect(nextDay(c)).toBe(true);
      expect(c.roster[8].returnDay).toBe(4);
    }
    expect(c.status).toBe('victory');
    expect(nextDay(c)).toBe(false);
    expect(roadBook).toHaveLength(12);
    // The last day can lead to either the Loire or Paris.
    expect(grandBook).toHaveLength(181);
    expect([grandBook[143].name, grandBook[180].name]).toEqual([
      'Last muster at the Loire',
      'Paris · The Tuileries',
    ]);
    expect(localStorage.getItem(grandName)).toBe('unrelated-grand');
    expect(localStorage.getItem(marchName)).toBe('unrelated-russia');
    compileAlbum(workshopExample('desert'));
    expect(load(customName)).toBeUndefined();
    compileAlbum(a);
    expect(load(customName)?.status).toBe('victory');
  });
});
