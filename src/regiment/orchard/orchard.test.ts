import { describe, it, expect } from 'vitest';
import { slot } from '../world';
import { STEP } from '../battle';
import { arms } from '../regiment';
import { commitReserves } from '../opposition';
import { FieldExercise, battalions, companies, station, waveSizes } from './trial';
import { Joint, makeFigure, gun, infantryman, mounted } from './figures';
import { figures } from './parade';
import { batteryLead, troopModel } from './field';
import { fallCount, fallFrames } from '../falls';
import { level, reducedFigure } from './levels';
import { at } from './bones';
import { joints, poseTable, period, footfall, fallStart } from './poses';

describe('Orchard study', () => {
  it('stages four battalions with six companies apiece and only overrides reach here', () => {
    const b = new FieldExercise('regiment', 38);
    expect(b.fit).toBe(2000);
    expect(b.mobs.length).toBe(2000);
    expect(b.squads).toHaveLength(companies * battalions);
    expect(b.plan.waveCounts).toEqual([2000, 1300, 1500, 1200]);
    const occupied = new Set<string>();
    for (let i = 0; i < battalions; i++) {
      const companiesHere = b.squads.slice(i * 6, i * 6 + 6);
      expect(companiesHere.map((s) => b.c.companies[s.id].arm)).toEqual([
        'light',
        'line',
        'grenadier',
        'line',
        'line',
        'line',
      ]);
      expect(companiesHere.reduce((n, s) => n + s.men.length, 0)).toBe(500);
      for (const s of companiesHere) {
        for (let k = 0; k < s.men.length; k++) {
          const p = slot(station(s.id, 'regiment'), k, s.men.length);
          occupied.add(Math.round(p.x * 10) + ',' + Math.round(p.z * 10));
        }
      }
    }
    expect(occupied.size).toBe(2000);
    expect(b.squads[1].baseReach).toBe(38);
    expect(arms.line.reach).toBe(19);
    b.orderSection(2, 'hold');
    expect(b.squads.filter((s) => s.fireMode === 'hold').map((s) => s.id)).toEqual([12, 13, 14, 15, 16, 17]);
    b.orderSection(-1, 'free');
    expect(b.squads.every((s) => s.fireMode === 'free')).toBe(true);
    expect(b.mobs.every((m) => Number.isFinite(m.x + m.z))).toBe(true);
  });
  it('uses difficulty and the progress of the fight to call up reserves', () => {
    expect(waveSizes('regiment', true, 'imperial')).toEqual([2960, 1924, 2220, 1776]);
    expect(waveSizes('company', false)).toEqual([120]);
    expect(commitReserves('story', 24, 22, 50, 100)).toBe(false);
    expect(commitReserves('regular', 24, 22, 50, 100)).toBe(true);
    expect(commitReserves('regular', 24, 22, 60, 100)).toBe(false);
    expect(commitReserves('imperial', 24, 22, 60, 100)).toBe(true);
    expect(commitReserves('regular', 24, 22, 5000, 10000)).toBe(true);
  });
  it('runs the real step loop through every wave of the small field', () => {
    const b = new FieldExercise('company', 19);
    const called = new Set<number>();
    for (let i = 0; i < 220 / STEP && b.state === 'fight'; i++) {
      b.advanceTick();
      called.add(b.wave);
    }
    expect(Array.from(called)).toEqual([1, 2, 3, 4]);
    expect(b.first?.distance).toBeGreaterThan(0);
    expect(b.report?.won).toBe(true);
    expect(b.plan.total).toBe(360);
    expect(b.kills + b.escaped + b.routed + b.repeatLosses).toBe(360 + b.risen);
    expect(b.remaining).toBe(0);
    const farther = new FieldExercise('company', 38, false);
    for (let i = 0; i < 25 / STEP && !farther.first; i++) farther.advanceTick();
    expect(farther.first!.time).toBeLessThan(b.first!.time);
    expect(farther.first!.distance).toBeGreaterThan(b.first!.distance);
  });
  it('keeps the current detail on either side of borderline zoom changes', () => {
    expect(level('near', 19)).toBe('near');
    expect(level('middle', 19)).toBe('middle');
    expect(level('far', 10)).toBe('far');
    expect(level('middle', 10)).toBe('middle');
    expect(level('near', 8)).toBe('far');
  });
  it('keeps appointments visible on foot, mounted and with the battery crew', () => {
    expect(troopModel('line', 'sergeant')).toBe('sergeant');
    for (const [job, onFoot, onHorse] of [
      ['drummer', 'drum', 'kettledrum'],
      ['fifer', 'fifer', 'mountedFifer'],
      ['bearer', 'colour', 'mountedColour'],
      ['medic', 'medic', 'mountedMedic'],
      ['sapper', 'sapper', 'mountedSapper'],
    ] as const) {
      expect(troopModel('line', job)).toBe(onFoot);
      expect(troopModel('hussar', job)).toBe(onHorse);
      expect(troopModel('cuirassier', job)).toBe(onHorse);
      expect(troopModel('twelve', job)).toBe('piece');
      expect(batteryLead('twelve', job)).toBe(onFoot);
      expect(troopModel('twelve', job, true)).toBe(onFoot);
      expect(figures.some(([name]) => name === onHorse)).toBe(true);
    }
    for (const instrument of ['drum', 'kettledrum'] as const) {
      const { data } = poseTable(instrument);
      for (const hand of [Joint.LeftHand, Joint.RightHand]) {
        const hits = new Set(
          Array.from({ length: period }, (_, i) => {
            const j = (i * Joint.Count + hand) * 16;
            return data.slice(j, j + 16).join(',');
          }),
        );
        expect(hits.size).toBeGreaterThan(2);
      }
    }
  });
  it('brings alternate sticks down on the skin from moving wrists without passing through it', () => {
    for (const march of [false, true]) {
      const lows = [1, 1], highs = [0, 0];
      for (let i = 0; i < (march ? footfall : period); i++) {
        const pose = joints('drum', i, march);
        const drum = pose[Joint.Prop].clone().invert();
        for (const j of [0, 1]) {
          const tip = at(pose[Joint.LeftHand + j], j ? -.134 : .134, 0, -.28).applyMatrix4(drum);
          const height = tip.y - .016;
          lows[j] = Math.min(height, lows[j]);
          highs[j] = Math.max(height, highs[j]);
          expect(Math.hypot(tip.x, tip.z)).toBeLessThan(.224);
          expect(height).toBeGreaterThanOrEqual(.208);
        }
      }
      expect(Math.max(...lows)).toBeLessThan(march ? .238 : .214);
      expect(Math.min(...highs)).toBeGreaterThan(.5);
    }
  });
  it('keeps music and rank silhouettes in both reduced meshes', () => {
    for (const level of ['middle', 'far'] as const) {
      for (const f of ['drum', 'sergeant'] as const) {
        const g = reducedFigure(f, level);
        const p = g.getAttribute('position'), tags = g.getAttribute('tag');
        let peak = 0;
        for (let i = 0; i < tags.count; i++)
          if (tags.getX(i) === Joint.Hat) peak = Math.max(peak, p.getY(i));
        expect(peak).toBeGreaterThan(.6);
        expect(p.array.every(Number.isFinite)).toBe(true);
        g.dispose();
      }
    }
  });
  it('provides a complete finite 3D mesh and pose texture for each figure', () => {
    for (const [id] of figures) {
      const geo = makeFigure(id);
      const p = geo.getAttribute('position'),
        tag = geo.getAttribute('tag');
      expect(geo.index!.count).toBeGreaterThan(0);
      expect(p.array.every(Number.isFinite)).toBe(true);
      expect(tag.array.every((v) => Number.isInteger(v) && v >= 0 && v < Joint.Count)).toBe(true);
      const poses = poseTable(id);
      expect(poses.count).toBe(
        gun(id)
          ? period + footfall
          : fallStart +
              fallCount * fallFrames +
              footfall +
              (infantryman(id) ? period : mounted(id) ? footfall : id === 'medic' ? 2 * footfall : 0),
      );
      expect(poses.data.length).toBe(poses.count * Joint.Count * 16);
      expect(poses.data.every(Number.isFinite)).toBe(true);
    }
  });
});
