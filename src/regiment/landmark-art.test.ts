import { describe, it, expect } from 'vitest';
import { drawSite, siteFeature } from './field-sites';
import { country, obstruction } from './geography';
import { grandOffset } from './road';
import { fieldPlot, pace } from './world';
import { Sculpt } from './mesh';
import { citadel, curtainWall, pyramid, desertHouse, townhouse } from './landmark-art';

describe('Campaign scenery', () => {
  it('fits solid scenery to its movement and cover bounds without adding scene objects', () => {
    for (const [day, kind] of [
      [28, 'pyramid'],
      [15, 'fort'],
      [31, 'fort'],
      [38, 'fort'],
      [15, 'wall'],
      [31, 'wall'],
      [31, 'house'],
      [71, 'house'],
    ] as const) {
      const map = grandOffset + day - 1;
      const land = country(map),
        f = land.features.find((t) => t.kind === kind && !t.design)!;
      expect(obstruction(f.x, f.z, map)).toBe(f);
      const a = new Sculpt();
      if (kind === 'pyramid') pyramid(a, f);
      else if (kind === 'fort') citadel(a, f, land.season);
      else if (kind === 'wall') curtainWall(a, f, land.season);
      else if (land.season === 'desert') desertHouse(a, f.w, f.d, f.height, 0);
      else townhouse(a, f, land.season, 3);
      const geo = a.geometry();
      geo.computeBoundingBox();
      const box = geo.boundingBox!;
      expect(box.min.x).toBeCloseTo(-f.w, 0);
      expect(box.max.x).toBeCloseTo(f.w, 0);
      expect(box.min.z).toBeCloseTo(-f.d, 0);
      expect(box.max.z).toBeCloseTo(f.d, 0);
      // Allow for chimneys and finials above the solid part of the roof.
      expect(Math.abs(box.max.y - f.height)).toBeLessThan(1);
      expect(geo.index!.count / 3).toBeLessThan(3000);
      for (const key of ['normal', 'position'])
        expect(geo.getAttribute(key).array.every(Number.isFinite)).toBe(true);
      geo.dispose();
    }
  });
  it('uses the actual footprints of the named field sites, with a tether below the observation balloon', () => {
    for (const name of [
      'manor',
      'chapel',
      'house',
      'brick',
      'grave',
      'ward',
      'obelisk',
      'barn',
      'balloon',
    ] as const) {
      const a = new Sculpt(),
        site = siteFeature(name, 0, 0);
      drawSite(a, site, true);
      const g = a.geometry();
      g.computeBoundingBox();
      const bb = g.boundingBox!;
      if (name === 'balloon') expect(bb.max.y).toBeGreaterThan(20);
      else {
        expect(bb.max.x).toBeCloseTo(site.w, 0);
        expect(bb.min.z).toBeCloseTo(-site.d, 0);
        expect(Math.abs(bb.max.y - site.height)).toBeLessThan(0.6);
      }
      expect(g.index!.count / 3).toBeLessThan(1600);
      g.dispose();
    }
  });
  it('keeps city streets free of field rows and their slow movement cost', () => {
    const madrid = grandOffset + 70,
      city = country(madrid);
    const streets = city.features
      .filter((f) => f.kind === 'house')
      .map((f) => ({ x: f.x, z: f.z + f.d + 1 }))
      .filter((p) => p.z < -35 && !obstruction(p.x, p.z, madrid));
    expect(streets.length).toBeGreaterThan(20);
    for (const { x, z } of streets) {
      expect(city.paving?.(x, z)).toBeGreaterThan(0);
      expect(fieldPlot(x, z, madrid)).toBe(0);
      expect(pace(x, z, madrid)).toBeGreaterThanOrEqual(1);
    }
    expect(city.paving?.(0, 40)).toBe(0);
    expect(country(grandOffset).paving).toBeUndefined();
  });
});
