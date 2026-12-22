import { it, expect, describe } from 'vitest';
import { newMarch, build, oldForts, enlist, validate, placement, nextDay, recruit } from './regiment';
import { hireTypes, battery, priceEach } from './units';
import { waterloo } from './scenarios';
import { deployLine, lineLimit, offLimits, fitMoves, proposedLine, setDeployment } from './deployment';
import { Battle } from './battle';
import { orders } from './formation';
import { fieldIndex, slot, dist2 } from './world';
describe('Deployment on the march', () => {
  it('counts reserve recruits on the camp roll without deploying them or counting them as wounded', () => {
    const c = newMarch(1796, 'regular', true, 'italy');
    c.detail = { day: c.night, ids: [4, 1, 3, 2] };
    c.stores = 14;
    const b = new Battle(c);
    expect(b.recruitmentRoll(0)).toEqual({ serving: 120, recovering: 0, reserve: true });
    expect(b.squads[0].men).toHaveLength(0);
    expect(b.hire(0, 'reinforce')).toBe(0);
    expect(c.stores).toBe(2);
    expect(b.recruitmentRoll(0).serving).toBe(132);
    c.roster.find(m => m.company === 0)!.returnDay = c.night + 1;
    expect(b.recruitmentRoll(0)).toEqual({ serving: 131, recovering: 1, reserve: true });
    expect(b.fit).toBe(480);
    expect(b.squads[0].men).toHaveLength(0);
    expect(b.begin()).toBe(true);
    expect(b.hire(0, 'reinforce')).toBe(-1);
    expect(c.stores).toBe(2);
  });
  it('previews and commits only the selected detachment, preserving posts for companies in camp', () => {
    const c = newMarch(1796, 'regular', true, 'italy');
    const ids = [4, 1, 3, 2],
      before = structuredClone(c);
    const wide = proposedLine(c, 'wide', ids)!,
      compact = proposedLine(c, 'reserve', ids)!;
    expect(compact).not.toEqual(wide);
    expect(proposedLine(c, 'reserve', [...ids].reverse())).toEqual(compact);
    expect(setDeployment(c, 'wide', [])).toBe(false);
    expect(setDeployment(c, 'wide', [1, 1])).toBe(false);
    expect(setDeployment(c, 'wide', [0, 91])).toBe(false);
    expect(c).toEqual(before);
    expect(setDeployment(c, 'reserve', ids)).toBe(true);
    for (const [i, co] of c.companies.entries()) {
      expect(co.order).toEqual(ids.includes(i) ? compact[i] : before.companies[i].order);
      if (ids.includes(i)) expect(offLimits(fieldIndex(c), false, co.order)).toBe(false);
    }
    c.detail = { day: c.night, ids };
    const b = new Battle(c);
    expect(b.fit).toBe(480);
    expect(b.men.every((p) => ids.includes(p.man.company))).toBe(true);
    expect(b.party?.valid([...ids, 6])).toBe(false);
  });
  it('previews both fronts without changing orders and keeps the reserve at the next field', () => {
    const c = waterloo(),
      initial = JSON.stringify(c);
    const wide = proposedLine(c, 'wide')!,
      reserve = proposedLine(c, 'reserve')!;
    expect(reserve.length).toBe(26);
    expect(Math.abs(reserve[23].x)).toBeLessThan(Math.abs(wide[23].x));
    expect(JSON.stringify(c)).toBe(initial);
    expect(setDeployment(c, 'other')).toBe(false);
    expect(setDeployment(c, 'reserve')).toBe(true);
    expect(c.companies.map((co) => co.order)).toEqual(reserve);
    const copy = JSON.parse(JSON.stringify(c));
    expect(validate(copy)).toBe(true);
    const b = new Battle(copy);
    b.begin();
    b['finish'](true);
    expect(nextDay(copy)).toBe(true);
    expect(copy.deployment).toBe('reserve');
    expect(copy.companies.map((co: { order: unknown }) => co.order)).toEqual(proposedLine(copy, 'reserve'));
    expect(validate(copy)).toBe(true);
    expect(validate({ ...copy, deployment: 'other' })).toBe(false);
  });

  it('fits 24 companies on all twelve battlefields without a single displaced man', () => {
    const c = newMarch(25);
    c.stores = 90000;
    for (let i = 0; i < 8; i++) expect(build(c, { x: -120 + i * 8, z: 37 }, 'barracks')).toBe(true);
    for (let i = 9; i < 24; i++) expect(enlist(c, 'line')).toBe(i);
    const tents = c.works.filter((w) => w.kind === 'barracks');
    const starts = new Set<string>();
    for (let day = 1; day <= 12; day++) {
      c.night = day;
      c.works = [...oldForts(fieldIndex(c)), ...tents];
      expect(deployLine(c)).toBe(true);
      const b = new Battle(c);
      starts.add(JSON.stringify(b.squads.slice(0, 4).map((s) => s.order)));
      let misplaced = 0;
      for (const s of b.squads)
        for (const [i, p] of s.men.entries()) {
          if (offLimits(b.map, false, p) || dist2(p, slot(s.order, i, s.men.length)) > 0.001) misplaced++;
        }
      expect(misplaced, 'battle ' + day).toBe(0);
    }
    expect(starts.size).toBe(12);
    const b = new Battle(c);
    const moves = orders(b.squads, { x: -98, z: 3 }, { x: 101, z: 9 }, b.map);
    fitMoves(b.map, false, moves, b.squads);
    expect(b.moveGroup(moves)).toBe(24);
    const layout = (battle: Battle) => battle.men.map((p) => [p.man.id, p.x, p.z, p.face]);
    expect(layout(new Battle(structuredClone(c)))).toEqual(layout(b));
  });
  it('keeps a player order on reload but resets overlapping survivors on changing maps', () => {
    const c = newMarch(12),
      b = new Battle(c);
    const target = { ...b.squads[1].order, x: 15, z: 25 };
    b.move(1, target);
    expect(new Battle(structuredClone(c)).squads[1].order).toEqual(target);
    for (const co of c.companies) co.order = { ...target };
    c.status = 'dawn';
    nextDay(c);
    expect(new Set(c.companies.map((co) => co.order.x + ',' + co.order.z)).size).toBe(9);
  });
  it('limits deployments, drag previews, live orders and construction on both sides', () => {
    const c = newMarch(24),
      b = new Battle(c);
    const orders = [0, 1].map((id) => ({ id, to: { ...b.squads[id].order, z: -100 + id * 5 } }));
    expect(fitMoves(b.map, false, orders, b.squads)).toBe(true);
    expect(orders[1].to.z - orders[0].to.z).toBeCloseTo(5);
    expect(placement(c, { x: 30, z: -74 }, 'barracks')).toContain('deployment');
    expect(b.move(1, { ...b.squads[1].order, z: -108 })).toBe(true);
    expect(b.squads[1].men.every((p) => !offLimits(b.map, false, p))).toBe(true);
    b.begin();
    expect(b.move(1, { ...b.squads[1].order, z: -108 })).toBe(true);
    expect(b.squads[1].order.z).toBeLessThan(-70);
    expect(b.squads[1].men.every((p) => p.goal.z >= lineLimit(b.map, true))).toBe(true);
    expect(b.build([{ kind: 'barricade', x: 40, z: lineLimit(b.map, true) - 2 }])).toContain('arrival');
  });
  for (const arm of hireTypes.filter(battery))
    it('buys exactly eight guns and crews for ' + arm, () => {
      const c = newMarch(32);
      c.stores = 3000;
      const i = enlist(c, arm),
        b = new Battle(c);
      const start = b.squads[i].men.length,
        money = c.stores;
      for (let n = start; n < 8; n++) expect(b.hire(i, 'reinforce')).toBe(i);
      expect(b.squads[i].men.length).toBe(8);
      expect(b.hire(i, 'reinforce')).toBe(-1);
      expect(recruit(c, i, 1)).toBe(0);
      expect(c.stores).toBe(money - (8 - start) * priceEach(arm, c));
      expect(validate(c)).toBe(true);
    });
});
