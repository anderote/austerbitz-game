import { visualRank } from './baggage';
import { campHint, projectHint } from './camp-hints';
import { describe, expect, it } from 'vitest';
import { newGrand } from './regiment';
import { Battle } from './battle';
import { purchase, improvements, type Project } from './baggage';
import {
  paradeGround,
  campScale,
  expansionSites,
  campPieces,
  campsKey,
  posts,
  campPosts,
} from './camp-model';
import { alongLoop, cartLap, mess, seatAt } from './camp-life';
import { footway } from './bivouac-view';

describe('The moving camp', () => {
  it('explains every camp post, the next upgrade and actual repair costs', () => {
    const c = newGrand(9);
    for (const post of posts) expect(campHint(c, post)).toContain(campPosts[post][5]);
    for (const k of Object.keys(improvements) as Project[]) {
      expect(projectHint(c, k)).toContain(improvements[k].name);
      expect(projectHint(c, k)).not.toContain('undefined');
    }
    expect(campHint(c, 'ward')).toContain('beds');
    expect(campHint(c, 'forge')).toContain('supplies');
    c.baggage!.condition.ward = 0;
    expect(campHint(c, 'ward')).toMatch(/Repair for \d+ supplies/);
  });
  it('keeps each wagon on a continuous loop, including the four corners and the seam', () => {
    for (let i = -1; i < 502; i++) {
      const a = alongLoop(i * 0.17),
        b = alongLoop((i + 1) * 0.17);
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeCloseTo(0.17, 3);
    }
    expect(alongLoop(cartLap)).toEqual(alongLoop(0));
  });
  it('brings a different company to each seat and leaves the wounded in care', () => {
    const c = newGrand(91);
    c.roster[6].xp = 100;
    c.roster[8].xp = 120;
    c.roster[8].returnDay = 3;
    const seats = mess(c);
    expect(seats[0].id).toBe(c.roster[6].id);
    expect(new Set(seats.map((m) => m.company)).size).toBe(8);
    for (const i of seats.keys()) {
      const { x, z } = seatAt(i);
      expect(footway(x, z)).toBe(false);
    }
    expect(footway(0, 0)).toBe(true);
    for (const k of posts) {
      const [x, z] = campPosts[k];
      expect(footway(x, z)).toBe(false);
    }
  });
  it('expands the streets as the roster grows and blocks the new yards on foot', () => {
    const c = newGrand(2683),
      first = campScale(c),
      before = expansionSites(c);
    const projects = Object.keys(improvements) as Project[];
    for (const key of projects) c.baggage!.rank[key] = improvements[key].cost.length;
    const park = expansionSites(c);
    expect(park.tents.slice(0, before.tents.length)).toEqual(before.tents);
    expect(park.tents.length).toBeGreaterThan(first.tentCount);
    expect(campScale(c).size).toBeGreaterThan(first.size);
    expect(park.buildings.length).toBe(projects.reduce((n, k) => n + visualRank(c, k), 0));
    const sites = [...park.tents.map(([x, z]) => ({ x, z })), ...park.buildings];
    for (const p of sites) {
      expect(footway(p.x, p.z, park)).toBe(false);
      expect(sites.some((h) => p !== h && Math.hypot(p.x - h.x, p.z - h.z) < 3.2)).toBe(false);
    }
    expect(footway(0, 0, park)).toBe(true);
    // Leave both parade entrances open and the rails solid, even at full size.
    for (const sign of [-1, 1]) {
      const entrance = paradeGround.x + sign * 7;
      expect(footway(entrance, paradeGround.z, park)).toBe(true);
      expect(footway(entrance, paradeGround.z - 4, park)).toBe(false);
    }
    for (let x = 22; x <= 39; x += 0.5) expect(footway(x, paradeGround.z, park)).toBe(true);
  });
  it('keeps the geometry through purchases when the buildings are unchanged',()=>{
    const b=new Battle(newGrand(8));
    const ranks=b.c.baggage!.rank;
    ranks.wagons=26;
    const before=campsKey(b);
    ranks.wagons=32;
    expect(campsKey(b)).toBe(before);
    ranks.wagons=1;
    expect(campsKey(b)).not.toBe(before);
  });
  it('builds on the terrace using the condition and rank of the actual field facility', () => {
    const b = new Battle(newGrand(13)),
      c = b.c;
    const pieces = () => {
      const p = campPieces(b);
      const n = p.index!.count;
      p.dispose();
      return n;
    };
    const old = campsKey(b),
      n = pieces();
    expect(purchase(c, 'ward')).toBe(true);
    expect(campsKey(b)).not.toBe(old);
    expect(pieces()).toBeGreaterThan(n);
    c.baggage!.condition.ward = 0;
    expect(pieces()).toBeLessThan(n);
  });
});
