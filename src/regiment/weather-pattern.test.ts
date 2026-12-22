import { describe, it, expect } from 'vitest';
import { WeatherPattern } from './weather-pattern';
import { Battle } from './battle';
import { newMarch, newGrand, validate } from './regiment';
import { conductResearch } from './baggage';
import { supply } from './quartermaster';
import { branches, researchBook, torchKit } from './studies';
import { PyreFire } from './pyre-fire';
import { landmarks } from './geography';

describe('Weather over the battlefield', () => {
  it('pauses the showers, keeps the mud and agrees after a jump in the simulation clock', () => {
    const patterns = new Set<number>();
    for (let seed = 0; seed < 25; seed++) {
      const sky = new WeatherPattern(seed);
      let last = 1,
        pauses = 0,
        dry = 0;
      for (let i = 0; i < 1200; i++) {
        const { rain, wet } = sky.at(i / 4, 'Rain');
        expect(Math.abs(last - rain)).toBeLessThan(0.09);
        if (rain === 0) {
          expect(wet).toBeGreaterThan(0.84);
          if (!pauses) patterns.add(i);
          dry++;
        } else if (dry) {
          expect(dry).toBeGreaterThan(38);
          dry = 0;
          pauses++;
        }
        last = rain;
      }
      expect(pauses).toBeGreaterThanOrEqual(2);
      expect(sky.at(84, 'Rain').rain).toBe(new WeatherPattern(seed).at(84, 'Rain').rain);
    }
    expect(patterns.size).toBeGreaterThan(4);
  });
  it('opens sight lines on the Pratzen heights, brings late rain to Ligny and leaves Waterloo muddy', () => {
    const a = new WeatherPattern(12, 'Austerlitz');
    expect(a.at(0, 'Freezing fog').mist).toBeGreaterThan(0.6);
    expect(a.at(112, 'Freezing fog').mist).toBeLessThan(0.2);
    const l = new WeatherPattern(12, 'Ligny');
    expect(l.at(89, 'Clear skies').rain).toBe(0);
    expect(l.at(120, 'Clear skies').rain).toBeGreaterThan(0.6);
    expect(new WeatherPattern(3, 'Waterloo').at(100, 'Morning mist').wet).toBeGreaterThan(0.9);
  });
  it('synchronizes rainfall with visibility, smoke, mud, ignition and heat spread', () => {
    const b = new Battle(newMarch(79));
    b.plan.weather = 'Rain';
    b.begin();
    const air = b.duty!.air;
    const fire = new PyreFire(b, { x: 0, z: 0 });
    air.pulse(0.25);
    expect(b.pyres.ignitionRadius(4)).toBeCloseTo(2.2);
    expect(air.rain).toBe(1);
    expect(fire.touches({ x: 1.3, z: 0 }, 0)).toBe(false);
    while (b.weather.rain && b.time < 140) b.time++;
    air.pulse(0.25);
    expect(b.weather.precipitation).toBe(0);
    expect(air.rain).toBe(0);
    expect(b.pyres.ignitionRadius(4)).toBe(4);
    expect(new PyreFire(b, { x: 0, z: 0 }).touches({ x: 1.3, z: 0 }, b.time)).toBe(true);
  });
});
describe('Torch research', () => {
  function equipped() {
    const c = newGrand(41);
    c.stores = 1000;
    researchBook(c).points = 90;
    supply(c, 0, 'torches');
    return c;
  }
  it('enforces prerequisites, saves the studies and extends a real throw without an approach march', () => {
    const c = equipped();
    expect(torchKit(c).reach).toBe(12);
    expect(conductResearch(c, 'balancedTorch')).toBe(false);
    expect(conductResearch(c, 'wrappedWick')).toBe(true);
    expect(conductResearch(c, 'longThrow')).toBe(true);
    expect(torchKit(c).reach).toBe(16);
    expect(conductResearch(c, 'firePots')).toBe(false);
    expect(conductResearch(c, 'balancedTorch')).toBe(true);
    expect(torchKit(c).reach).toBe(20);
    expect(validate(JSON.parse(JSON.stringify(c)))).toBe(true);
    const b = new Battle(c);
    b.begin();
    const s = b.squads[0],
      p = s.men.find((q) => q.ranged)!;
    Object.assign(p, { x: 0, z: 0 });
    expect(b.pyres.orderAt({ x: 0, z: -19 }, [s])).toBe('');
    const site = b.pyres.sites.at(-1)!;
    expect(site.bearer).toBe(p);
    expect(p.torchPost).toMatchObject({ x: 0, z: 0 });
    for (let j = 0; j < 7; j++) {
      b.time += 0.1;
      b.pyres.update();
    }
    expect(site.toss?.to.z).toBe(-19);
  });
  it('burns hot on wet ground without buffing incidental fires or artillery', () => {
    const c = equipped(),
      tree = branches.find((b) => b.title === 'Torches')!;
    for (const n of tree.nodes) expect(conductResearch(c, n.key)).toBe(true);
    expect(researchBook(c).points).toBe(0);
    const b = new Battle(c);
    b.plan.weather = 'Rain';
    b.begin();
    const at = { x: 0, z: 0 },
      kit = torchKit(c);
    const normal = new PyreFire(b, at),
      hot = new PyreFire(b, at, undefined, kit);
    expect(hot.touches({ x: 1.8, z: 0 }, 3)).toBe(true);
    expect(normal.touches(at, 1)).toBe(false);
    const owner = b.squads[0].men[0];
    const target = b.revenant(at, 'brute', 0);
    b.scorch((p) => p === target && { owner, power: kit.power, wet: kit.wet });
    expect(target.burning?.power).toBe(1.5);
    expect(target.burning?.until).toBeGreaterThan(3);
    const mill = landmarks(b.map).find((f) => f.kind === 'mill')!;
    b.pyres.buildings.light(mill, 0, owner, kit);
    expect(b.pyres.buildings.progress(mill, 4)).toBeCloseTo(0.6);
    b.time = 7;
    b.pyres.buildings.update(b, 0.2);
    expect(b.ruins.has(mill)).toBe(true);
  });
});
