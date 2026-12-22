import { afterEach, describe, expect, it, vi } from 'vitest';
import { Music, pieces, programmeFor, Repertoire, venue, type Venue } from './music';
import { defaults } from './state';
import { continental } from './itinerary';
import { newGrand } from './regiment';
import { Battle } from './battle';

const venues: Venue[] = [
  'Title',
  'Campaign map',
  'Camp',
  'Deployment',
  'Battle',
  'Army of the Orient',
  'Dead March',
  'After action',
  'Retreat',
];
describe('Regimental score', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('picks the set by phase and keeps the camp score when visiting its stores', () => {
    const c = newGrand(137),
      b = new Battle(c);
    const g = { c, b, fromCamp: false, campReview: false, panel: null };
    expect(venue({ ...g, panel: 'base' })).toBe('Camp');
    expect(venue({ ...g, panel: 'settings', fromCamp: true })).toBe('Camp');
    expect(venue({ ...g, panel: 'road' })).toBe('Campaign map');
    expect(venue({ ...g, panel: 'journal', journalFrom: 'road' })).toBe('Campaign map');
    expect(venue({ ...g, panel: 'deployment' })).toBe('Deployment');
    b.begin();
    expect(venue(g)).toBe('Battle');
    expect(
      venue(
        g,
        continental.fields.find((f) => f.chapter === 'egypt'),
      ),
    ).toBe('Army of the Orient');
    b.plan.regiments.fill(0);
    expect(venue(g)).toBe('Dead March');
    b.state = 'over';
    expect(venue(g)).toBe('After action');
    c.status = 'defeat';
    expect(venue(g)).toBe('Retreat');
  });
  it('uses every master across distinct rotating sets, preserving historical battle openings', () => {
    const covered = new Set<number>();
    for (const where of venues) {
      const score = programmeFor(where);
      const order = new Repertoire();
      const heard = new Set<number>();
      expect(score.tracks.length).toBeGreaterThanOrEqual(4);
      expect(score.tracks.length).toBeLessThan(11);
      let last = -1;
      for (let i = 0; i < score.tracks.length; i++) {
        const next = order.select(score, last, i ? 1 : undefined);
        expect(next).not.toBe(last);
        expect(score.tracks).toContain(next);
        expect(pieces[next]).toBeDefined();
        heard.add(next);
        covered.add(next);
        last = next;
      }
      expect(heard.size).toBe(score.tracks.length);
      expect(order.select(score, last, 1)).toBe(score.tracks[0]);
    }
    expect(covered.size).toBe(25);
    for (const field of continental.fields.filter((f) => f.chapter === 'russia')) {
      for (const scene of venues) {
        const score = programmeFor(scene, field.index + 1, field);
        expect(new Set(score.tracks).size).toBe(score.tracks.length);
        expect(score.tracks.length).toBeGreaterThanOrEqual(4);
        expect(score.tracks).toEqual(programmeFor(scene, field.id + 1, field).tracks);
        for (const index of score.tracks) covered.add(index);
      }
    }
    expect(covered.size).toBe(pieces.length);
    const marengo = continental.fields.find((f) => f.name === 'Marengo');
    expect(pieces[programmeFor('Battle', 83, marengo).tracks[0]].title).toBe('Marche de Marengo');
    const pyramids = continental.fields.find((f) => f.name === 'The Pyramids');
    expect(pieces[programmeFor('Army of the Orient', 38, pyramids).tracks[0]].title).toBe(
      'Les sables de Rosette',
    );
  });
  it('reserves the eastern movements for the approach, the pursuit and the winter crossing', () => {
    const first = (name: string, scene: Venue = 'Battle') => {
      const f = continental.fields.find((f) => f.name === name)!;
      return pieces[programmeFor(scene, f.id + 1, f).tracks[0]].title;
    };
    expect(first('Smolensk', 'Camp')).toBe('Au bord du Dniepr');
    expect(first('Smolensk', 'Deployment')).toBe('La route de Smolensk');
    expect(first('Moscow')).toBe('Sous les clochers');
    expect(first('Medyn')).toBe('Les chasseurs de Medyn');
    expect(first('Berezina')).toBe('Les ponts de la Bérézina');
    expect(first('Borodino')).toBe('Veillée de Borodino');
  });
  it('advances only within the scene and crossfades once after a settled change', async () => {
    vi.useFakeTimers();
    const gain = () => ({
      gain: { value: 0, setTargetAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
    });
    const voice = () => ({
      start: vi.fn(),
      stop: vi.fn(),
      connect: vi.fn(),
      disconnect: vi.fn(),
      loop: false,
      onended: null as null | (() => void),
    });
    const sources: ReturnType<typeof voice>[] = [];
    const ctx = {
      currentTime: 4,
      createGain: gain,
      createBufferSource: () => {
        const v = voice();
        sources.push(v);
        return v;
      },
      decodeAudioData: vi.fn(async () => ({})),
    };
    const fetch = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(32) }));
    vi.stubGlobal('fetch', fetch);
    const prefs = { ...defaults, music: true, sound: true, piece: -1 };
    const music = new Music(ctx as unknown as AudioContext, gain() as unknown as AudioNode, prefs);
    const camp = programmeFor('Camp'),
      field = programmeFor('Deployment'),
      combat = programmeFor('Battle');
    music.update(camp, false);
    await vi.advanceTimersByTimeAsync(1);
    expect(music.index).toBe(camp.tracks[0]);
    sources[0].onended!();
    await vi.advanceTimersByTimeAsync(1);
    expect(music.index).toBe(camp.tracks[1]);
    expect(sources[0].disconnect).toHaveBeenCalledOnce();
    music.update(field, false);
    await vi.advanceTimersByTimeAsync(125);
    music.update(camp, true);
    await vi.advanceTimersByTimeAsync(700);
    expect(fetch).toHaveBeenCalledTimes(2);
    music.update(field, false);
    await vi.advanceTimersByTimeAsync(600);
    expect(music.index).toBe(field.tracks[0]);
    expect(sources[1].stop).toHaveBeenCalledOnce();
    expect(sources[1].stop.mock.calls[0][0]).toBeGreaterThan(ctx.currentTime);
    music.update(camp, false);
    await vi.advanceTimersByTimeAsync(600);
    expect(music.index).toBe(camp.tracks[2]);
    music.update(combat, false);
    prefs.piece = 10;
    music.update(combat, false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(music.index).toBe(10);
    expect(sources.at(-1)?.loop).toBe(true);
    music.update(camp, false);
    music.update(field, true);
    await vi.advanceTimersByTimeAsync(600);
    expect(fetch).toHaveBeenCalledTimes(5);
    music.update(field, false, true);
    expect(music.index).toBe(-1);
    expect(sources.at(-1)?.stop).toHaveBeenCalledOnce();
    prefs.music = false;
    music.update(field, false);
    expect(fetch).toHaveBeenCalledTimes(5);
  });
});
